import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { ADVOCATE_ROLES, LEADERSHIP_ROLES, isAdvocateRole } from '../../../../../lib/roles';
import { isAdvocateAssignedToCase } from '../../../../../lib/caseAssignments';
import { validateSafeText } from '../../../../../lib/inputSanitizer';
import { COURT_LEVELS, getCourtLevelLabel } from '../../../../../lib/litigationStages';

/**
 * GET /api/cases/:id/hearings
 * RBAC: CLIENT (pemilik), CONSULTANT (yang ditugaskan), ADMIN
 */
export async function GET(request, { params }) {
  const { user, error } = await requireRole(['CUSTOMER', ...ADVOCATE_ROLES, ...LEADERSHIP_ROLES]);
  if (error) return error;

  const { id: caseId } = await params;

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: true,
      caseAdvocates: { include: { consultant: { select: { userId: true } } } },
      hearings: { orderBy: { date: 'asc' } },
    },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  // Authorization check
  if (user.role === 'CUSTOMER' && caseRecord.clientId !== user.id) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }
  if (isAdvocateRole(user.role) && !isAdvocateAssignedToCase(caseRecord, user.id)) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }

  return Response.json({ hearings: caseRecord.hearings });
}

/**
 * POST /api/cases/:id/hearings
 * Menambah agenda sidang / pendampingan
 * RBAC: CONSULTANT (yang ditugaskan) atau ADMIN
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole([...ADVOCATE_ROLES, ...LEADERSHIP_ROLES]);
  if (error) return error;

  const { id: caseId } = await params;
  const body = await request.json().catch(() => ({}));

  const { title, date, stage, courtLevel, caseTrack, location, notes, documentUrl, documentName } = body;

  const validCourtLevels = COURT_LEVELS.map((l) => l.key);
  const normalizedCourtLevel = validCourtLevels.includes(courtLevel) ? courtLevel : 'TINGKAT_PERTAMA';
  const rawTrack = String(caseTrack || '').trim();
  const normalizedCaseTrack = rawTrack ? rawTrack.slice(0, 100) : 'PERDATA';

  if (!title || !date) {
    return Response.json({ error: 'Judul agenda dan tanggal wajib diisi.' }, { status: 400 });
  }
  const titleErr = validateSafeText(title, { label: 'Judul agenda sidang', minLength: 5 });
  const locErr = validateSafeText(location, { label: 'Lokasi sidang', minLength: 5, required: false });
  const notesErr = validateSafeText(notes, { label: 'Catatan sidang', minLength: 5, required: false });
  if (titleErr || locErr || notesErr) {
    return Response.json({ error: titleErr || locErr || notesErr }, { status: 400 });
  }

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: true,
      caseAdvocates: { include: { consultant: { select: { userId: true } } } },
      client: true,
      documents: { select: { fileName: true } },
      hearings: {
        where: { NOT: { stage: 'GELAR_KASUS_SELESAI' } },
        orderBy: { date: 'desc' },
        take: 1,
      },
    },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  if (isAdvocateRole(user.role) && !isAdvocateAssignedToCase(caseRecord, user.id)) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }

  // Wajib sudah ada Surat Kuasa Khusus (SKK) sebelum menjadwalkan agenda sidang
  const hasSkk = (caseRecord.documents || []).some((d) =>
    /surat[\s_]*kuasa|skk/i.test(d.fileName || '')
  );
  if (!hasSkk) {
    return Response.json(
      { error: 'Wajib membuat atau mengunggah Surat Kuasa Khusus (SKK) terlebih dahulu sebelum menambahkan agenda sidang.' },
      { status: 400 }
    );
  }

  // Tanggal agenda baru wajib di atas (setelah) tanggal agenda sebelumnya agar kronologis
  const newDateObj = new Date(date);
  if (stage === 'GELAR_KASUS') {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const cand = new Date(newDateObj);
    cand.setHours(0, 0, 0, 0);
    if (cand < todayStart) {
      return Response.json(
        { error: 'Tanggal gelar kasus hanya dapat dipilih mulai hari ini dan ke depan.' },
        { status: 400 }
      );
    }
  }
  const latestHearing = caseRecord.hearings?.[0];
  if (latestHearing) {
    const prevDay = new Date(latestHearing.date);
    prevDay.setHours(0, 0, 0, 0);
    const candidateDay = new Date(newDateObj);
    candidateDay.setHours(0, 0, 0, 0);
    if (candidateDay <= prevDay) {
      const prevFmt = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(prevDay);
      return Response.json(
        { error: `Tanggal agenda baru harus setelah tanggal agenda terakhir (${prevFmt}). Tidak dapat menjadwalkan mundur ke masa lalu.` },
        { status: 400 }
      );
    }
  }

  const hearing = await prisma.caseHearing.create({
    data: {
      caseId,
      title: title.trim(),
      date: new Date(date),
      stage: stage?.trim() || null,
      courtLevel: normalizedCourtLevel,
      caseTrack: normalizedCaseTrack,
      location: location?.trim() || null,
      notes: notes?.trim() || null,
      documentUrl: documentUrl || null,
      documentName: documentName || null,
    },
  });

  // Update case status to PROSES if still DITUGASKAN, and update litigationStage
  const updateData = {};
  if (stage) {
    updateData.litigationStage = `${getCourtLevelLabel(normalizedCourtLevel)} — ${stage.trim()}`;
  }
  if (caseRecord.status === 'DITUGASKAN') updateData.status = 'PROSES';

  if (Object.keys(updateData).length > 0) {
    await prisma.case.update({
      where: { id: caseId },
      data: updateData,
    });
  }

  // Kirim notifikasi ke klien
  await prisma.notification.create({
    data: {
      userId: caseRecord.clientId,
      title: 'Agenda Pendampingan Baru',
      body: `Agenda baru ditambahkan: "${title}" pada ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(date))}.`,
    },
  });

  return Response.json({ hearing }, { status: 201 });
}
