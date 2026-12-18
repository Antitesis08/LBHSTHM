import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { ADVOCATE_ROLES, LEADERSHIP_ROLES, isAdvocateRole } from '../../../../../lib/roles';
import { isAdvocateAssignedToCase } from '../../../../../lib/caseAssignments';
import { saveFileBuffer, validateFileSize } from '../../../../../lib/storage';
import { validateSafeText } from '../../../../../lib/inputSanitizer';

/**
 * POST /api/cases/:id/submit-completion
 * Petugas mengajukan penyelesaian perkara:
 * seluruh berkas perkara yang sudah ada otomatis ikut dikirim ke Divisi Klinik Hukum untuk proses anonimisasi,
 * dengan opsi menambahkan berkas PDF hasil penanganan lainnya.
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole([...ADVOCATE_ROLES, ...LEADERSHIP_ROLES]);
  if (error) return error;

  const { id: caseId } = await params;

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: { select: { userId: true, user: { select: { name: true } } } },
      caseAdvocates: { include: { consultant: { select: { userId: true } } } },
      client: { select: { id: true, name: true } },
      documents: {
        where: { isAnonymized: false },
        select: { id: true, fileUrl: true, fileName: true },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  if (isAdvocateRole(user.role) && !isAdvocateAssignedToCase(caseRecord, user.id)) {
    return Response.json({ error: 'Akses ditolak. Anda bukan petugas yang ditugaskan.' }, { status: 403 });
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: 'Format data pengajuan tidak valid.' }, { status: 400 });
  }

  const closingNotes = (formData.get('closingNotes') || '').toString().trim();
  const uploadedFiles = [
    ...formData.getAll('files'),
    ...formData.getAll('file'),
  ].filter((f) => f && typeof f !== 'string' && f.size > 0);

  const notesErr = validateSafeText(closingNotes, {
    label: 'Catatan ringkasan hasil perkara',
    minLength: 10,
  });
  if (notesErr) {
    return Response.json({ error: notesErr }, { status: 400 });
  }

  for (const f of uploadedFiles) {
    const isPdf = f.type === 'application/pdf' || f.name?.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      return Response.json(
        { error: `Berkas "${f.name}" wajib berformat PDF (.pdf).` },
        { status: 400 }
      );
    }
    const sizeErr = validateFileSize(f, { kind: 'document' });
    if (sizeErr) {
      return Response.json({ error: `${f.name}: ${sizeErr}` }, { status: 400 });
    }
  }

  const savedDocs = [];
  if (uploadedFiles.length > 0) {
    try {
      for (const f of uploadedFiles) {
        const buffer = Buffer.from(await f.arrayBuffer());
        const ext = f.name.split('.').pop() || 'pdf';
        const fileKey = `cases/${caseId}/closing/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const url = await saveFileBuffer({
          bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
          key: fileKey,
          body: buffer,
          contentType: f.type || 'application/pdf',
        });

        const created = await prisma.document.create({
          data: {
            caseId,
            uploaderId: user.id,
            fileUrl: url,
            fileName: f.name,
            fileType: f.type || 'application/pdf',
            source: 'CONSULTANT_GENERATED',
            isGenerated: false,
          },
        });

        savedDocs.push(created);
      }
    } catch (uploadErr) {
      console.error('Closing document upload failed:', uploadErr);
      return Response.json({ error: 'Gagal mengunggah berkas dokumen tambahan ke storage.' }, { status: 500 });
    }
  }

  const totalDocsCount = (caseRecord.documents?.length || 0) + savedDocs.length;
  if (totalDocsCount === 0) {
    return Response.json(
      { error: 'Perkara belum memiliki berkas sama sekali. Unggah minimal satu berkas PDF sebelum mengajukan penyelesaian.' },
      { status: 400 }
    );
  }

  const finalDocUrl = savedDocs[0]?.fileUrl || caseRecord.documents[0]?.fileUrl || '';
  const finalDocName = `Seluruh Berkas Perkara (${totalDocsCount} berkas)`;

  const updatedCase = await prisma.case.update({
    where: { id: caseId },
    data: {
      status: 'MENUNGGU_VERIFIKASI_SEKRETARIS',
      closingNotes,
      closingDocUrl: finalDocUrl,
      closingDocName: finalDocName,
      closingSubmittedAt: new Date(),
      closingRejectionReason: null,
    },
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: { include: { user: { select: { name: true } } } },
      documents: {
        include: { uploader: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  // Notifikasi ke seluruh Divisi Klinik Hukum untuk proses anonimisasi berkas
  const klinikUsers = await prisma.user.findMany({
    where: { role: 'DIVISI_KLINIK_HUKUM', isActive: true },
    select: { id: true },
  });

  const consultantName = caseRecord.consultant?.user?.name || user.name || 'Petugas';
  if (klinikUsers.length > 0) {
    await prisma.notification.createMany({
      data: klinikUsers.map((k) => ({
        userId: k.id,
        title: `Permintaan Anonimisasi Berkas Penyelesaian [${caseRecord.code}]`,
        body: `Petugas ${consultantName} telah mengajukan penyelesaian perkara ${caseRecord.code} dengan seluruh berkas (${totalDocsCount} dokumen). Silakan lakukan anonimisasi dan unggah hasilnya untuk diteruskan ke Sekretaris.`,
      })),
    });
  }

  // Notifikasi ke Klien
  await prisma.notification.create({
    data: {
      userId: caseRecord.clientId,
      title: 'Penyelesaian Perkara Diajukan',
      body: `Petugas Anda telah mengajukan penyelesaian perkara [${caseRecord.code}] ke tahap anonimisasi Klinik Hukum dan verifikasi akhir Sekretariat LKBH.`,
    },
  });

  return Response.json({
    message: `Seluruh berkas perkara (${totalDocsCount} berkas) berhasil dikirim ke Divisi Klinik Hukum untuk anonimisasi.`,
    case: updatedCase,
  });
}
