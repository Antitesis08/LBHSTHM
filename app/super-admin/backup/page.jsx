import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../lib/roles';
import { checkAndRunScheduledBackup, listBackups } from '../../../lib/backup';
import BackupClient from './BackupClient';

export default async function SuperAdminBackupPage() {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) redirect('/unauthorized');

  const autoCheck = await checkAndRunScheduledBackup();
  const backups = await listBackups();

  return (
    <BackupClient
      initialBackups={backups}
      initialSchedule={autoCheck.schedule}
      autoBackupJustRan={autoCheck.ran}
    />
  );
}
