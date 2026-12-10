import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../../lib/roles';
import { notifyPengawas } from '../../../../../lib/pengawasNotify';

/**
 * POST /api/cases/:id/dossier
 * Pengarsipan Berkas Perkara ke dalam Buku Induk Dossier (SOP-06)
 * RBAC: SEKRETARIS atau ADMIN (Kepala LKBH)
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(['SEKRETARIS', ...LEADERSHIP_ROLES]);
  if (error) return error;

  const { id: caseId } = await params;
  const body = await request.json().catch(() => ({}));

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: { client: true, clinicLppmReport: true },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  // Gerbang strict: wajib sudah dianonimisasi oleh Mahasiswa Praktikan / Divisi Klinik Hukum (SOP-KH-07)
  if (!caseRecord.clinicLppmReport) {
    return Response.json(
      { error: 'Pengarsipan Dossier terkunci. Perkara wajib melalui proses Anonimisasi (SOP-KH-07) oleh Mahasiswa Praktikan / Divisi Klinik Hukum terlebih dahulu.' },
      { status: 400 }
    );
  }

  const dossierNumber = (body.dossierNumber || '').toString().trim();
  if (dossierNumber.length < 5) {
    return Response.json(
      { error: 'Nomor Dossier wajib diisi secara manual oleh Sekretaris (minimal 5 karakter).' },
      { status: 400 }
    );
  }

  const duplicate = await prisma.case.findFirst({
    where: {
      dossierNumber,
      NOT: { id: caseId },
    },
    select: { code: true },
  });
  if (duplicate) {
    return Response.json(
      { error: `Nomor Dossier "${dossierNumber}" sudah digunakan pada perkara ${duplicate.code}.` },
      { status: 409 }
    );
  }

  const updatedCase = await prisma.case.update({
    where: { id: caseId },
    data: {
      dossierNumber,
      isArchived: true,
      archivedAt: new Date(),
      status: 'SELESAI',
    },
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: { include: { user: { select: { name: true } } } },
      documents: true,
      hearings: true,
    },
  });

  // Notifikasi pengarsipan
  await prisma.notification.create({
    data: {
      userId: caseRecord.clientId,
      title: 'Berkas Perkara Diarsipkan (Dossier Resmi)',
      body: `Seluruh berkas penanganan perkara ${caseRecord.code} telah resmi diarsipkan ke dalam Buku Induk Dossier LKBH STHM (${dossierNumber}).`,
    },
  });

  await notifyPengawas({
    title: `[SOP-06 Dossier] Perkara Diarsipkan [${caseRecord.code}]`,
    body: `Perkara "${caseRecord.title}" telah resmi diarsipkan ke Buku Induk Dossier (${dossierNumber}).`,
  });

  return Response.json({ case: updatedCase, dossierNumber });
}
