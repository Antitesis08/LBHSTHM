import { requireRole } from '../../../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../../../lib/roles';
import { checkAndRunScheduledBackup } from '../../../../../lib/backup';

/**
 * POST /api/super-admin/backups/cron
 * Endpoint untuk memicu pengecekan backup berkala 2 minggu sekali dari cron / Task Scheduler
 * atau langsung oleh Super Admin.
 */
export async function POST(request) {
  const cronSecret = process.env.BACKUP_CRON_SECRET;
  const providedSecret = request.headers.get('x-cron-secret');

  if (!cronSecret || providedSecret !== cronSecret) {
    const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
    if (error) return error;
  }

  const result = await checkAndRunScheduledBackup();
  return Response.json(result);
}
