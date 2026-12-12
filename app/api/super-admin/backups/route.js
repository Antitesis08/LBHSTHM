import { requireRole } from '../../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../../lib/roles';
import {
  checkAndRunScheduledBackup,
  createBackup,
  deleteBackupFile,
  listBackups,
  updateScheduleConfig,
} from '../../../../lib/backup';

export async function GET() {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) return error;

  const autoCheck = await checkAndRunScheduledBackup();
  const backups = await listBackups();

  return Response.json({
    backups,
    schedule: autoCheck.schedule,
    autoBackupRan: autoCheck.ran,
  });
}

export async function POST() {
  const { user, error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) return error;

  try {
    const backup = await createBackup({ trigger: 'MANUAL', createdBy: user.name });
    return Response.json({ message: 'Backup manual berhasil dibuat.', backup }, { status: 201 });
  } catch (err) {
    console.error('Manual backup error:', err);
    return Response.json({ error: 'Gagal membuat backup data.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const schedule = await updateScheduleConfig({
    enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
    intervalDays: 14,
  });

  return Response.json({
    message: schedule.enabled
      ? 'Backup otomatis berkala 2 minggu sekali (14 hari) diaktifkan.'
      : 'Backup otomatis berkala dinonaktifkan.',
    schedule,
  });
}

export async function DELETE(request) {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const fileName = searchParams.get('file');
  if (!fileName) {
    return Response.json({ error: 'Nama file backup wajib disertakan.' }, { status: 400 });
  }

  try {
    await deleteBackupFile(fileName);
    return Response.json({ message: `File backup ${fileName} berhasil dihapus.` });
  } catch (err) {
    return Response.json({ error: err.message || 'Gagal menghapus file backup.' }, { status: 400 });
  }
}
