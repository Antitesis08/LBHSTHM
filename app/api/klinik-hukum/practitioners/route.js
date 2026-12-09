import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../lib/roles';

const ALLOWED_ROLES = ['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', 'CONSULTANT', 'PARALEGAL', ...LEADERSHIP_ROLES];
const WRITE_ROLES = ['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', ...LEADERSHIP_ROLES];

export async function GET() {
  const { error } = await requireRole(ALLOWED_ROLES);
  if (error) return error;

  const practitioners = await prisma.clinicPractitioner.findMany({
    orderBy: { createdAt: 'desc' },
  });
  return Response.json({ practitioners });
}

export async function POST(request) {
  const { error } = await requireRole(WRITE_ROLES);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const nim = String(body.nim || '').trim();
  if (!name || !nim) {
    return Response.json({ error: 'Nama dan NIM/NRP mahasiswa praktikan wajib diisi.' }, { status: 400 });
  }

  const practitioner = await prisma.clinicPractitioner.create({
    data: {
      name,
      nim,
      angkatan: String(body.angkatan || '').trim() || null,
      email: String(body.email || '').trim() || null,
      phone: String(body.phone || '').trim() || null,
      selectionStatus: body.selectionStatus || 'PENDAFTAR',
      certificateNumber: String(body.certificateNumber || '').trim() || null,
      briefingDate: body.briefingDate ? new Date(body.briefingDate) : null,
      ethicsSignedAt: body.ethicsSigned ? new Date() : null,
      ethicsNote: String(body.ethicsNote || '').trim() || null,
    },
  });

  return Response.json({ practitioner }, { status: 201 });
}

export async function PATCH(request) {
  const { error } = await requireRole(WRITE_ROLES);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const { id, selectionStatus, certificateNumber, briefingDate, ethicsSigned, ethicsNote } = body;
  if (!id) {
    return Response.json({ error: 'ID praktikan wajib disertakan.' }, { status: 400 });
  }

  const data = {};
  if (selectionStatus) data.selectionStatus = selectionStatus;
  if (certificateNumber !== undefined) data.certificateNumber = String(certificateNumber || '').trim() || null;
  if (briefingDate !== undefined) data.briefingDate = briefingDate ? new Date(briefingDate) : null;
  if (ethicsSigned === true) data.ethicsSignedAt = new Date();
  if (ethicsNote !== undefined) data.ethicsNote = String(ethicsNote || '').trim() || null;

  const practitioner = await prisma.clinicPractitioner.update({
    where: { id },
    data,
  });

  return Response.json({ practitioner });
}
