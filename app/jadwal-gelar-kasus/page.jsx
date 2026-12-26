import { redirect } from 'next/navigation';
import { requireRole } from '../../lib/auth';
import { prisma } from '../../lib/prisma';
import { ALL_ROLES, ROLE_LABELS } from '../../lib/roles';
import { getGelarKasusRoleMessage } from '../../lib/gelarKasusMessages';
import JadwalGelarKasusListClient from '../../src/components/JadwalGelarKasusListClient';

const INTERNAL_OFFICIAL_ROLES = ALL_ROLES.filter((r) => !['CUSTOMER', 'SUPER_ADMIN'].includes(r));

function parseHearingMeta(rawDocUrl = '') {
  const parts = (rawDocUrl || '').split('|').filter(Boolean);
  const invitedPart = parts.find((p) => p.startsWith('invited:')) || '';
  const sharedPart = parts.find((p) => p.startsWith('lo_shared:')) || '';
  return {
    hasInvitedMeta: Boolean(invitedPart),
    invitedIds: invitedPart ? invitedPart.replace('invited:', '').split(',').filter(Boolean) : [],
    loSharedIds: sharedPart ? sharedPart.replace('lo_shared:', '').split(',').filter(Boolean) : [],
  };
}

function parseLegalOpinion(rawDocName = '') {
  if (!rawDocName || !rawDocName.includes('||')) return { fileName: '', fileUrl: '' };
  const [fileName, fileUrl] = rawDocName.split('||');
  return { fileName, fileUrl };
}

export default async function JadwalGelarKasusPage() {
  const { user, error } = await requireRole(INTERNAL_OFFICIAL_ROLES);
  if (error) redirect('/unauthorized');

  const [allSchedules, allOfficials] = await Promise.all([
    prisma.caseHearing.findMany({
      where: {
        stage: { in: ['GELAR_KASUS', 'GELAR_KASUS_LO_SENT', 'GELAR_KASUS_LO_SIGNED', 'GELAR_KASUS_SELESAI'] },
      },
      include: {
        case: {
          select: {
            id: true,
            code: true,
            title: true,
            status: true,
            serviceType: true,
            bagkNumber: true,
            invitationNumber: true,
            invitationDresscode: true,
            client: { select: { name: true } },
          },
        },
      },
      orderBy: { date: 'desc' },
    }),
    prisma.user.findMany({
      where: { role: { notIn: ['CUSTOMER', 'SUPER_ADMIN'] }, isActive: true },
      select: { id: true, name: true, email: true, role: true },
      orderBy: [{ role: 'asc' }, { name: 'asc' }],
    }),
  ]);

  const mySchedules = allSchedules.filter((item) => {
    if (['KEPALA_LKBH', 'SEKRETARIS', 'PENASIHAT', 'PENGAWAS'].includes(user.role)) return true;
    const meta = parseHearingMeta(item.documentUrl);
    if (!meta.hasInvitedMeta) return true;
    return meta.invitedIds.includes(user.id) || meta.loSharedIds.includes(user.id);
  });

  const roleInfo = getGelarKasusRoleMessage(user.role);
  const allLkbhUsers = allOfficials.map((o) => ({
    ...o,
    roleLabel: ROLE_LABELS[o.role] || o.role,
  }));

  const serializedSchedules = mySchedules.map((s) => {
    const eventDate = new Date(s.date);
    const meta = parseHearingMeta(s.documentUrl);
    const lo = parseLegalOpinion(s.documentName);
    const invitedOfficials = meta.hasInvitedMeta
      ? allOfficials.filter((o) => meta.invitedIds.includes(o.id))
      : allOfficials;

    const canViewDistributedLo =
      s.stage === 'GELAR_KASUS_SELESAI' &&
      Boolean(lo.fileUrl) &&
      (user.role === 'KEPALA_LKBH' || user.role === 'SEKRETARIS' || meta.loSharedIds.includes(user.id));

    const normalizedLoUrl = lo.fileUrl
      ? lo.fileUrl.startsWith('/') || lo.fileUrl.startsWith('http')
        ? lo.fileUrl
        : `/${lo.fileUrl}`
      : '';

    return {
      id: s.id,
      stage: s.stage,
      location: s.location,
      notes: s.notes,
      caseCode: s.case?.code || '-',
      caseTitle: s.case?.title || s.title,
      bagkNumber: s.case?.bagkNumber || s.title,
      invitationNumber: s.case?.invitationNumber || '-',
      dresscode: s.case?.invitationDresscode || 'Pakaian yang berlaku pada hari tersebut',
      clientName: s.case?.client?.name || 'Pemohon Umum',
      dayDateStr: new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(eventDate),
      timeStr: new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(eventDate),
      loFileName: lo.fileName,
      loFileUrl: lo.fileUrl,
      normalizedLoUrl,
      canViewDistributedLo,
      invitedOfficials,
    };
  });

  return (
    <div className="cust-page">
      <div className="cust-header-row">
        <div>
          <p className="cust-eyebrow">Undangan Internal · {ROLE_LABELS[user.role] || user.role}</p>
          <h1 className="cust-title">Jadwal Gelar Kasus &amp; Legal Opinion</h1>
          <p className="cust-subtitle">
            Pantau undangan rapat gelar kasus, agenda persidangan internal, dan distribusi dokumen Legal Opinion (LO).
          </p>
        </div>
        <span className="cust-case-code" style={{ fontSize: 'var(--fs-sm)' }}>
          {serializedSchedules.length} Agenda Terdaftar
        </span>
      </div>

      <JadwalGelarKasusListClient
        schedules={serializedSchedules}
        allLkbhUsers={allLkbhUsers}
        userRole={user.role}
        roleLabel={ROLE_LABELS[user.role] || user.role}
        roleMessage={roleInfo.message}
      />
    </div>
  );
}
