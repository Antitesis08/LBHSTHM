import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../../lib/roles';
import { buildGelarKasusEmail, sendInvitationEmails } from '../../../../../lib/mailer';
import { getGelarKasusRoleMessage } from '../../../../../lib/gelarKasusMessages';
import { validateSafeText } from '../../../../../lib/inputSanitizer';

/**
 * POST /api/cases/:id/bagk
 * Penjadwalan Rapat Gelar Kasus oleh Kepala LKBH STHM
 * + Pengiriman Email Undangan ke Pejabat Internal Terdaftar (kecuali CUSTOMER & SUPER_ADMIN)
 * RBAC: khusus KEPALA_LKBH
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole([...LEADERSHIP_ROLES, 'SEKRETARIS']);
  if (error) return error;

  const { id: caseId } = await params;
  const body = await request.json().catch(() => ({}));

  const {
    bagkNumber,
    dayName,
    scheduleDate,
    scheduleTime,
    location,
    agenda,
    dresscode,
    recipientIds,
  } = body;

  if (!scheduleDate || !scheduleTime || !location?.trim()) {
    return Response.json(
      { error: 'Hari/tanggal, jam, dan lokasi gelar kasus wajib diisi.' },
      { status: 400 }
    );
  }
  const parsedSchedDate = new Date(`${scheduleDate}T00:00:00`);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  if (isNaN(parsedSchedDate.getTime()) || parsedSchedDate < todayStart) {
    return Response.json(
      { error: 'Tanggal gelar kasus hanya dapat dipilih mulai hari ini dan ke depan.' },
      { status: 400 }
    );
  }
  const dayErr = validateSafeText(dayName, { label: 'Hari', minLength: 4, required: false });
  const locErr = validateSafeText(location, { label: 'Lokasi Gelar Kasus', minLength: 5 });
  const agendaErr = validateSafeText(agenda, { label: 'Agenda Gelar Kasus', minLength: 10, required: false });
  if (dayErr || locErr || agendaErr) {
    return Response.json({ error: dayErr || locErr || agendaErr }, { status: 400 });
  }

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: { client: { select: { id: true, name: true, email: true } } },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }
  if (!['DIVERIFIKASI', 'DITUGASKAN', 'PROSES'].includes(caseRecord.status)) {
    return Response.json(
      {
        error:
          'Tahapan terkunci untuk perkara ini: berkas permohonan harus divalidasi Sekretaris (status DIVERIFIKASI) sebelum dapat dijadwalkan Gelar Kasus.',
      },
      { status: 400 }
    );
  }
  if (!caseRecord.invitationNumber || !caseRecord.invitationNumber.trim()) {
    return Response.json(
      {
        error:
          'Nomor Surat Undangan belum tersedia. Sekretaris LKBH wajib menginput Nomor Surat Undangan terlebih dahulu sebelum menerbitkan undangan Gelar Kasus.',
      },
      { status: 400 }
    );
  }

  const resolvedDresscode =
    String(dresscode || '').trim() || 'Pakaian yang berlaku pada hari tersebut';
  const attendanceNote = 'Dimohon hadir 15 menit sebelum rapat dimulai.';

  const currentYear = new Date().getFullYear();
  const generatedBagkNumber =
    bagkNumber?.trim() ||
    `BAGK/${Math.floor(100 + Math.random() * 900)}/LKBH-STHM/${currentYear}`;

  const scheduledDateTime = new Date(`${scheduleDate}T${scheduleTime}:00`);
  const resolvedDayName =
    dayName?.trim() ||
    new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(scheduledDateTime);
  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(scheduledDateTime);

  const scheduleSummary = [
    `Jadwal Gelar Kasus`,
    `Nomor Surat Undangan: ${caseRecord.invitationNumber}`,
    `Hari/Tanggal: ${resolvedDayName}, ${formattedDate}`,
    `Jam: ${scheduleTime} WIB`,
    `Lokasi: ${location.trim()}`,
    `Dresscode: ${resolvedDresscode}`,
    `Agenda/Keterangan: ${agenda?.trim() || '-'}`,
    `Catatan: ${attendanceNote}`,
  ].join('\n');

  // 1. Update Case dengan nomor BAGK, dresscode & rincian jadwal
  const updatedCase = await prisma.case.update({
    where: { id: caseId },
    data: {
      bagkNumber: generatedBagkNumber,
      bagkNotes: scheduleSummary,
      invitationDresscode: resolvedDresscode,
      conflictOfInterestCheck: true,
    },
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: { include: { user: { select: { name: true, email: true } } } },
    },
  });

  // 2. Ambil daftar pejabat internal aktif (selain CUSTOMER & SUPER_ADMIN)
  const recipientFilter = {
    role: { notIn: ['CUSTOMER', 'SUPER_ADMIN'] },
    isActive: true,
    ...(Array.isArray(recipientIds) && recipientIds.length > 0
      ? { id: { in: recipientIds } }
      : {}),
  };

  const recipients = await prisma.user.findMany({
    where: recipientFilter,
    select: { id: true, name: true, email: true, role: true },
    orderBy: [{ role: 'asc' }, { name: 'asc' }],
  });

  if (recipients.length === 0) {
    return Response.json(
      { error: 'Minimal satu pejabat internal penerima undangan wajib dipilih.' },
      { status: 400 }
    );
  }

  // 3. Catat jadwal Rapat Gelar Kasus di riwayat agenda perkara + simpan daftar ID pejabat yang diundang
  await prisma.caseHearing.create({
    data: {
      caseId,
      date: isNaN(scheduledDateTime.getTime()) ? new Date() : scheduledDateTime,
      title: `Rapat Gelar Kasus (${generatedBagkNumber})`,
      stage: 'GELAR_KASUS',
      location: location.trim(),
      notes: agenda?.trim() || 'Rapat Gelar Kasus Internal LKBH STHM.',
      documentUrl: `invited:${recipients.map((r) => r.id).join(',')}`,
    },
  });

  // 4. Susun & kirim email undangan resmi ke seluruh pejabat internal terpilih
  const emailPayload = buildGelarKasusEmail({
    invitationNumber: caseRecord.invitationNumber,
    bagkNumber: generatedBagkNumber,
    caseCode: caseRecord.code,
    caseTitle: caseRecord.title,
    clientName: caseRecord.client?.name,
    dayName: resolvedDayName,
    dateStr: formattedDate,
    timeStr: scheduleTime,
    location: location.trim(),
    dresscode: resolvedDresscode,
    agenda: agenda?.trim() || '-',
    officials: recipients.map((r) => r.name),
    attendanceNote,
  });

  const emailStatus = await sendInvitationEmails({
    recipients,
    subject: emailPayload.subject,
    text: emailPayload.text,
    html: emailPayload.html,
  });

  // 5. Kirim notifikasi in-app (pop-up browser) dengan pesan khusus sesuai jabatan masing-masing pejabat
  await prisma.notification.createMany({
    data: recipients.map((r) => {
      const roleNote = getGelarKasusRoleMessage(r.role);
      return {
        userId: r.id,
        title: `Undangan Gelar Kasus [${caseRecord.code}]`,
        body: `Jadwal: ${resolvedDayName}, ${formattedDate} pukul ${scheduleTime} WIB di ${location.trim()}. ${attendanceNote} ${roleNote.message}`,
      };
    }),
  });

  return Response.json({
    case: updatedCase,
    bagkNumber: generatedBagkNumber,
    recipients,
    emailStatus,
    previewHtml: emailPayload.html,
    subject: emailPayload.subject,
  });
}
