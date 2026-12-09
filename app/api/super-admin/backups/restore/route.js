import { requireRole } from '../../../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../../../lib/roles';
import { createBackup, readBackupFile, restoreFromBackupData } from '../../../../../lib/backup';

export async function POST(request) {
  const { user, error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) return error;

  try {
    const contentType = request.headers.get('content-type') || '';
    let payload = null;
    let sourceLabel = '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!file || typeof file === 'string') {
        return Response.json({ error: 'File backup JSON wajib diunggah.' }, { status: 400 });
      }
      const text = await file.text();
      payload = JSON.parse(text);
      sourceLabel = file.name;
    } else {
      const body = await request.json().catch(() => ({}));
      if (!body.fileName) {
        return Response.json({ error: 'Pilih file backup yang ingin di-restore.' }, { status: 400 });
      }
      const loaded = await readBackupFile(body.fileName);
      payload = loaded.parsed;
      sourceLabel = loaded.fileName;
    }

    // Buat safety backup otomatis sebelum menimpa data saat ini
    await createBackup({ trigger: 'MANUAL', createdBy: `Pre-Restore Safety (${user.name})` });

    const result = await restoreFromBackupData(payload);

    return Response.json({
      message: `Data sistem berhasil di-restore dari "${sourceLabel}".`,
      result,
    });
  } catch (err) {
    console.error('Restore error:', err);
    return Response.json({ error: err.message || 'Gagal melakukan restore data.' }, { status: 400 });
  }
}
