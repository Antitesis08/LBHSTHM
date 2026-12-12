import { requireRole } from '../../../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../../../lib/roles';
import { readBackupFile } from '../../../../../lib/backup';

export async function GET(request) {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const fileName = searchParams.get('file');
  if (!fileName) {
    return Response.json({ error: 'Parameter file wajib diisi.' }, { status: 400 });
  }

  try {
    const file = await readBackupFile(fileName);
    return new Response(file.raw, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${file.fileName}"`,
      },
    });
  } catch {
    return Response.json({ error: 'File backup tidak ditemukan.' }, { status: 404 });
  }
}
