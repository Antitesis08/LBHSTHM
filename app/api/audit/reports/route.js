import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { saveFileBuffer } from '../../../../lib/storage';
import { validateSafeText } from '../../../../lib/inputSanitizer';

/**
 * GET /api/audit/reports
 * Daftar file laporan hasil pengawasan dari Dewan Pengawas
 * RBAC: PENGAWAS (semua), PEMBINA (sentToPembina), KEPALA_LKBH (sentToKepala)
 */
export async function GET() {
  const { user, error } = await requireRole(['PENGAWAS', 'PEMBINA', 'KEPALA_LKBH']);
  if (error) return error;

  const where =
    user.role === 'PEMBINA'
      ? { sentToPembina: true }
      : user.role === 'KEPALA_LKBH'
        ? { sentToKepala: true }
        : {};

  const reports = await prisma.auditReport.findMany({
    where,
    include: { sender: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return Response.json({ reports });
}

/**
 * POST /api/audit/reports
 * Pengawas mengirim file cetakan hasil pengawasan ke Ketua Pembina STHM dan/atau Kepala LKBH STHM
 * RBAC: khusus PENGAWAS
 */
export async function POST(request) {
  const { user, error } = await requireRole(['PENGAWAS']);
  if (error) return error;

  const formData = await request.formData();
  const title = (formData.get('title') || '').toString().trim();
  const notes = (formData.get('notes') || '').toString().trim();
  const sentToPembina = formData.get('sentToPembina') !== 'false';
  const sentToKepala = formData.get('sentToKepala') !== 'false';
  const file = formData.get('file');

  const titleErr = validateSafeText(title, { label: 'Judul laporan pengawasan', minLength: 5 });
  if (titleErr) {
    return Response.json({ error: titleErr }, { status: 400 });
  }
  const notesErr = validateSafeText(notes, { label: 'Catatan laporan pengawasan', minLength: 10, required: false });
  if (notesErr) {
    return Response.json({ error: notesErr }, { status: 400 });
  }
  if (!sentToPembina && !sentToKepala) {
    return Response.json({ error: 'Pilih minimal satu penerima (Ketua Pembina atau Kepala LKBH).' }, { status: 400 });
  }
  if (!file || typeof file === 'string') {
    return Response.json({ error: 'File cetakan hasil pengawasan wajib diunggah.' }, { status: 400 });
  }
  const isPdf = file.type === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    return Response.json(
      { error: 'Ketentuan sistem: file laporan hasil pengawasan wajib berformat PDF (.pdf).' },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = file.name.split('.').pop() || 'pdf';
  const fileKey = `audit-reports/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const savedPath = await saveFileBuffer({
    bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
    key: fileKey,
    body: buffer,
    contentType: file.type || 'application/pdf',
  });

  const report = await prisma.auditReport.create({
    data: {
      title,
      notes: notes || null,
      fileUrl: savedPath,
      fileName: file.name,
      fileType: file.type || 'application/pdf',
      senderId: user.id,
      sentToPembina,
      sentToKepala,
    },
    include: { sender: { select: { id: true, name: true } } },
  });

  // Kirim notifikasi ke Ketua Pembina dan/atau Kepala LKBH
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
        title: `Laporan Pengawasan Masuk: ${title}`,
        body: `${user.name} (Dewan Pengawas) mengirimkan file laporan "${file.name}".`,
      })),
    });
  }

  return Response.json({ report }, { status: 201 });
}
