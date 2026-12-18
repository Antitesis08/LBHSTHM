import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../lib/roles';
import { saveFileBuffer, validateFileSize } from '../../../../lib/storage';

const ALLOWED_ROLES = ['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', 'CONSULTANT', 'PARALEGAL', ...LEADERSHIP_ROLES];
const WRITE_ROLES = ['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', ...LEADERSHIP_ROLES];

export async function GET() {
  const { error } = await requireRole(ALLOWED_ROLES);
  if (error) return error;

  const practitioners = await prisma.clinicPractitioner.findMany({
    include: {
      assignedCases: {
        where: { isArchived: false, status: { not: 'DITOLAK' } },
        select: { id: true, code: true, title: true, status: true },
      },
      caseAssignments: {
        where: { case: { isArchived: false, status: { not: 'DITOLAK' } } },
        include: { case: { select: { id: true, code: true, title: true, status: true } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  return Response.json({ practitioners });
}

export async function POST(request) {
  const { error } = await requireRole(WRITE_ROLES);
  if (error) return error;

  const contentType = request.headers.get('content-type') || '';
  let name = '';
  let nim = '';
  let semester = '';
  let email = '';
  let phone = '';
  let briefingDateRaw = '';
  let ethicsSigned = true;
  let certificateValue = null;

  if (contentType.includes('multipart/form-data')) {
    const fd = await request.formData();
    name = String(fd.get('name') || '').trim();
    nim = String(fd.get('nim') || '').trim();
    semester = String(fd.get('semester') || fd.get('angkatan') || '').trim();
    email = String(fd.get('email') || '').trim();
    phone = String(fd.get('phone') || '').trim();
    briefingDateRaw = String(fd.get('briefingDate') || '').trim();
    ethicsSigned = fd.get('ethicsSigned') !== 'false';

    const certFile = fd.get('certificateFile');
    if (certFile && typeof certFile !== 'string' && certFile.name) {
      const isPdf = certFile.type === 'application/pdf' || certFile.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        return Response.json({ error: 'Dokumen sertifikat pembekalan wajib berformat PDF (.pdf).' }, { status: 400 });
      }
      const sizeErr = validateFileSize(certFile, { kind: 'document' });
      if (sizeErr) {
        return Response.json({ error: sizeErr }, { status: 400 });
      }
      const buffer = Buffer.from(await certFile.arrayBuffer());
      const safeName = certFile.name.replace(/\s+/g, '_');
      const fileKey = `practitioners/${Date.now()}-${safeName}`;
      const savedPath = await saveFileBuffer({
        bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
        key: fileKey,
        body: buffer,
        contentType: 'application/pdf',
      });
      certificateValue = `${certFile.name}||${savedPath}`;
    }
  } else {
    const body = await request.json().catch(() => ({}));
    name = String(body.name || '').trim();
    nim = String(body.nim || '').trim();
    semester = String(body.semester || body.angkatan || '').trim();
    email = String(body.email || '').trim();
    phone = String(body.phone || '').trim();
    briefingDateRaw = String(body.briefingDate || '').trim();
    ethicsSigned = body.ethicsSigned !== false;
    certificateValue = String(body.certificateNumber || '').trim() || null;
  }

  if (!name || !nim) {
    return Response.json({ error: 'Nama dan NIM/NRP mahasiswa praktikan wajib diisi.' }, { status: 400 });
  }

  const practitioner = await prisma.clinicPractitioner.create({
    data: {
      name,
      nim,
      angkatan: semester || null,
      email: email || null,
      phone: phone || null,
      selectionStatus: 'AKTIF',
      certificateNumber: certificateValue,
      briefingDate: briefingDateRaw ? new Date(briefingDateRaw) : null,
      ethicsSignedAt: ethicsSigned ? new Date() : null,
    },
    include: {
      assignedCases: {
        where: { isArchived: false, status: { not: 'DITOLAK' } },
        select: { id: true, code: true, title: true, status: true },
      },
    },
  });

  return Response.json({ practitioner }, { status: 201 });
}

export async function PATCH(request) {
  const { error } = await requireRole(WRITE_ROLES);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const { id, certificateNumber, briefingDate, ethicsSigned, ethicsNote } = body;
  if (!id) {
    return Response.json({ error: 'ID praktikan wajib disertakan.' }, { status: 400 });
  }

  const data = {};
  if (certificateNumber !== undefined) data.certificateNumber = String(certificateNumber || '').trim() || null;
  if (briefingDate !== undefined) data.briefingDate = briefingDate ? new Date(briefingDate) : null;
  if (ethicsSigned === true) data.ethicsSignedAt = new Date();
  if (ethicsNote !== undefined) data.ethicsNote = String(ethicsNote || '').trim() || null;

  const practitioner = await prisma.clinicPractitioner.update({
    where: { id },
    data,
    include: {
      assignedCases: {
        where: { isArchived: false, status: { not: 'DITOLAK' } },
        select: { id: true, code: true, title: true, status: true },
      },
    },
  });

  return Response.json({ practitioner });
}

export async function DELETE(request) {
  const { error } = await requireRole(WRITE_ROLES);
  if (error) return error;

  const url = new URL(request.url);
  let id = url.searchParams.get('id') || '';
  if (!id) {
    const body = await request.json().catch(() => ({}));
    id = String(body.id || '').trim();
  }
  if (!id) {
    return Response.json({ error: 'ID mahasiswa praktikan wajib disertakan.' }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.casePractitioner.deleteMany({ where: { practitionerId: id } }),
    prisma.case.updateMany({
      where: { assignedPractitionerId: id },
      data: { assignedPractitionerId: null },
    }),
    prisma.clinicPractitioner.delete({
      where: { id },
    }),
  ]);

  return Response.json({ message: 'Data mahasiswa praktikan berhasil dihapus.' });
}
