import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { saveFileBuffer } from '../../../../../lib/storage';
import { renderLaporanAuditSop } from '../../../../../lib/pdf/templates/laporanAuditSop.jsx';
import { validateSafeText } from '../../../../../lib/inputSanitizer';

const SOP_META = {
  'SOP-01': {
    title: 'SOP-01 Registrasi Buku Induk',
    description: 'Verifikasi identitas pemohon, dokumen kelayakan Pro Bono (SKTM), dan penomoran Buku Induk Registrasi.',
  },
  'SOP-02': {
    title: 'SOP-02 Gelar Perkara & Konflik',
    description: 'Pemeriksaan bebas benturan kepentingan (Conflict of Interest) & penerbitan Berita Acara Gelar Kasus (BAGK).',
  },
  'SOP-04': {
    title: 'SOP-04 & Lampiran F Keuangan',
    description: 'Kepatuhan asas Pro Bono (zero fee) dan kelengkapan bukti pengeluaran operasional perkara.',
  },
  'SOP-06': {
    title: 'SOP-06 Pengarsipan & LPPM',
    description: 'Penomoran lemari arsip dossier permanen untuk perkara yang telah selesai & sinkronisasi LPPM.',
  },
};

function evaluateNonCompliant(sopKey, cases) {
  if (sopKey === 'SOP-01') {
    return cases
      .filter((c) => !c.registrationNumber)
      .map((c) => ({
        id: c.id,
        code: c.code,
        title: c.title,
        status: c.status,
        clientName: c.client?.name || '-',
        consultantName: c.consultant?.user?.name || 'Belum ditugaskan',
        issue: 'Belum tercatat Nomor Registrasi Buku Induk oleh Sekretaris.',
      }));
  }
  if (sopKey === 'SOP-02') {
    return cases
      .filter((c) => !c.bagkNumber || !c.conflictOfInterestCheck)
      .map((c) => {
        const missing = [];
        if (!c.bagkNumber) missing.push('Nomor BAGK belum terbit');
        if (!c.conflictOfInterestCheck) missing.push('Belum lolos uji benturan kepentingan');
        return {
          id: c.id,
          code: c.code,
          title: c.title,
          status: c.status,
          clientName: c.client?.name || '-',
          consultantName: c.consultant?.user?.name || 'Belum ditugaskan',
          issue: missing.join('; ') + '.',
        };
      });
  }
  if (sopKey === 'SOP-04') {
    return cases
      .filter((c) => !c.isProBono || (c.expenses || []).some((e) => !e.receiptUrl))
      .map((c) => {
        const issues = [];
        if (!c.isProBono) issues.push('Tidak berstatus Pro Bono (Zero Fee)');
        const missingReceipts = (c.expenses || []).filter((e) => !e.receiptUrl).length;
        if (missingReceipts > 0) issues.push(`${missingReceipts} pengeluaran belum melampirkan bukti kuitansi`);
        return {
          id: c.id,
          code: c.code,
          title: c.title,
          status: c.status,
          clientName: c.client?.name || '-',
          consultantName: c.consultant?.user?.name || 'Belum ditugaskan',
          issue: issues.join('; ') + '.',
        };
      });
  }
  if (sopKey === 'SOP-06') {
    return cases
      .filter((c) => c.status === 'SELESAI' && !c.isArchived)
      .map((c) => ({
        id: c.id,
        code: c.code,
        title: c.title,
        status: c.status,
        clientName: c.client?.name || '-',
        consultantName: c.consultant?.user?.name || 'Belum ditugaskan',
        issue: 'Perkara berstatus SELESAI namun belum diarsipkan ke Dossier Permanen (SOP-06).',
      }));
  }
  return [];
}

/**
 * POST /api/audit/reports/generate
 * Otomatis generate PDF ringkasan temuan ketidaksesuaian Matriks SOP
 * lalu mengirimkannya ke Ketua Pembina STHM dan/atau Kepala LKBH STHM + notifikasi.
 * RBAC: khusus PENGAWAS
 */
export async function POST(request) {
  const { user, error } = await requireRole(['PENGAWAS']);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const { sopKey, notes = '', sentToPembina = true, sentToKepala = true } = body;

  const meta = SOP_META[sopKey];
  if (!meta) {
    return Response.json({ error: 'Kode matriks SOP tidak valid.' }, { status: 400 });
  }
  if (!sentToPembina && !sentToKepala) {
    return Response.json({ error: 'Pilih minimal satu penerima (Ketua Pembina atau Kepala LKBH).' }, { status: 400 });
  }
  const notesErr = validateSafeText(notes, { label: 'Catatan tindak lanjut pengawas', minLength: 10, required: false });
  if (notesErr) {
    return Response.json({ error: notesErr }, { status: 400 });
  }

  const allCases = await prisma.case.findMany({
    include: {
      client: { select: { name: true } },
      consultant: { include: { user: { select: { name: true } } } },
      expenses: { select: { id: true, receiptUrl: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const nonCompliantCases = evaluateNonCompliant(sopKey, allCases);
  const recipientsList = [];
  if (sentToPembina) recipientsList.push('Ketua Pembina (Ketua STHM)');
  if (sentToKepala) recipientsList.push('Kepala LKBH STHM');

  const pdfBuffer = await renderLaporanAuditSop({
    sopKey,
    sopTitle: meta.title,
    sopDescription: meta.description,
    auditorName: user.name,
    notes: notes.trim(),
    nonCompliantCases,
    recipientsText: recipientsList.join(' & '),
  });

  const fileName = `Laporan_Audit_${sopKey}_${new Date().toISOString().slice(0, 10)}.pdf`;
  const fileKey = `audit-reports/${Date.now()}-${fileName}`;
  const savedPath = await saveFileBuffer({
    bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
    key: fileKey,
    body: pdfBuffer,
    contentType: 'application/pdf',
  });

  const reportTitle = `Hasil Audit ${meta.title} (${nonCompliantCases.length} Temuan)`;

  const report = await prisma.auditReport.create({
    data: {
      title: reportTitle,
      notes: notes.trim() || `Ringkasan otomatis ${nonCompliantCases.length} perkara yang belum patuh terhadap ${meta.title}.`,
      fileUrl: savedPath,
      fileName,
      fileType: 'application/pdf',
      senderId: user.id,
      sentToPembina: Boolean(sentToPembina),
      sentToKepala: Boolean(sentToKepala),
    },
  });

  const targetRoles = [];
  if (sentToPembina) targetRoles.push('PEMBINA');
  if (sentToKepala) targetRoles.push('KEPALA_LKBH');

  const recipients = await prisma.user.findMany({
    where: { role: { in: targetRoles }, isActive: true },
    select: { id: true },
  });

  if (recipients.length > 0) {
    await prisma.notification.createMany({
      data: recipients.map((r) => ({
        userId: r.id,
        title: `Hasil Audit ${sopKey} Masuk`,
        body: `${user.name} (Dewan Pengawas) mengirim PDF "${fileName}" (${nonCompliantCases.length} temuan ketidaksesuaian).`,
      })),
    });
  }

  return Response.json({ report, findingsCount: nonCompliantCases.length }, { status: 201 });
}
