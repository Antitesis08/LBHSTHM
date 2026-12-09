import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { ADVOCATE_ROLES, LEADERSHIP_ROLES, isAdvocateRole } from '../../../../../lib/roles';
import { saveFileBuffer } from '../../../../../lib/storage';
import { validateSafeText } from '../../../../../lib/inputSanitizer';

/**
 * POST /api/cases/:id/submit-completion
 * Konsultan hukum mengajukan penyelesaian perkara kepada Sekretaris LKBH
 * dengan melampirkan berkas bukti dokumen hasil (PDF) dan catatan ringkasan penanganan.
 * 
 * Menerima FormData:
 * - file: File (opsional jika selectedDocId ada)
 * - selectedDocId: string (opsional jika file ada)
 * - closingNotes: string (wajib, minimal 5 karakter)
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole([...ADVOCATE_ROLES, ...LEADERSHIP_ROLES]);
  if (error) return error;

  const { id: caseId } = await params;

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: { select: { userId: true, user: { select: { name: true } } } },
      client: { select: { id: true, name: true } },
    },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  // RBAC check untuk konsultan
  if (isAdvocateRole(user.role) && caseRecord.consultant?.userId !== user.id) {
    return Response.json({ error: 'Akses ditolak. Anda bukan konsultan yang ditugaskan.' }, { status: 403 });
  }

  // Parse multipart form data
  let formData;
  try {
    formData = await request.formData();
  } catch (err) {
    return Response.json({ error: 'Format data pengajuan tidak valid.' }, { status: 400 });
  }

  const closingNotes = (formData.get('closingNotes') || '').toString().trim();
  const selectedDocId = (formData.get('selectedDocId') || '').toString().trim();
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

  let finalDocUrl = '';
  let finalDocName = '';

  // Opsi A: Menggunakan berkas dokumen resmi yang sudah ada di database
  if (selectedDocId) {
    const existingDoc = await prisma.document.findFirst({
      where: { id: selectedDocId, caseId },
    });
    if (!existingDoc) {
      return Response.json({ error: 'Dokumen terpilih tidak ditemukan pada perkara ini.' }, { status: 404 });
    }
    finalDocUrl = existingDoc.fileUrl;
    finalDocName = existingDoc.fileName;
  }
  // Opsi B: Mengunggah 1 atau lebih berkas baru (PDF Berita Acara / Laporan Akhir / Putusan)
  else if (uploadedFiles.length > 0) {
    for (const f of uploadedFiles) {
      const isPdf = f.type === 'application/pdf' || f.name?.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        return Response.json(
          { error: `Ketentuan sistem: berkas "${f.name}" wajib berformat PDF (.pdf).` },
          { status: 400 }
        );
      }
    }

    const savedDocs = [];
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

        await prisma.document.create({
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

        savedDocs.push({ fileUrl: url, fileName: f.name });
      }
      finalDocUrl = savedDocs[0].fileUrl;
      finalDocName =
        savedDocs.length > 1
          ? `${savedDocs[0].fileName} (+${savedDocs.length - 1} berkas lainnya)`
          : savedDocs[0].fileName;
    } catch (uploadErr) {
      console.error('Closing document upload failed:', uploadErr);
      return Response.json({ error: 'Gagal mengunggah berkas dokumen hasil ke storage.' }, { status: 500 });
    }
  } else {
    return Response.json(
      { error: 'Wajib mengunggah dokumen hasil atau memilih dokumen resmi yang telah dibuat.' },
      { status: 400 }
    );
  }

  // Update status kasus ke MENUNGGU_VERIFIKASI_SEKRETARIS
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
      documents: { orderBy: { createdAt: 'desc' } },
    },
  });

  // Notifikasi ke seluruh Sekretaris LKBH
  const sekretarisUsers = await prisma.user.findMany({
    where: { role: 'SEKRETARIS', isActive: true },
    select: { id: true },
  });

  const consultantName = caseRecord.consultant?.user?.name || user.name || 'Konsultan';
  for (const sek of sekretarisUsers) {
    await prisma.notification.create({
      data: {
        userId: sek.id,
        title: 'Verifikasi Berkas Hasil Perkara',
        body: `Konsultan ${consultantName} telah mengajukan dokumen hasil penyelesaian untuk perkara ${caseRecord.code}. Mohon ditelaah dan diverifikasi.`,
      },
    });
  }

  // Notifikasi ke Klien
  await prisma.notification.create({
    data: {
      userId: caseRecord.clientId,
      title: 'Penyelesaian Perkara Diajukan',
      body: `Konsultan Anda telah menyampaikan dokumen hasil penanganan perkara [${caseRecord.code}] ke Sekretariat LKBH untuk verifikasi akhir.`,
    },
  });

  return Response.json({
    message: 'Dokumen hasil penanganan perkara berhasil dikirimkan ke Sekretaris LKBH.',
    case: updatedCase,
  });
}
