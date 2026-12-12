import fs from 'fs/promises';
import path from 'path';
import { requireRole } from '../../../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../../../lib/roles';

/**
 * GET /api/super-admin/backups/inspect?file=<fileName>
 * Memungkinkan Super Admin melihat ringkasan dan isi data di dalam file backup (.json).
 */
export async function GET(request) {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const fileName = path.basename(String(searchParams.get('file') || '').trim());
  if (!fileName || !fileName.endsWith('.json')) {
    return Response.json({ error: 'Nama file backup tidak valid.' }, { status: 400 });
  }

  const fullPath = path.join(process.cwd(), 'backups', fileName);
  try {
    const raw = await fs.readFile(fullPath, 'utf8');
    const parsed = JSON.parse(raw);
    const data = parsed.data || parsed;
    const tables = Object.entries(data)
      .filter(([, v]) => Array.isArray(v))
      .map(([name, rows]) => ({
        name,
        count: rows.length,
        sample: rows.slice(0, 15).map((r) => {
          // Sembunyikan hash password saat pratinjau
          const { passwordHash, ...safe } = r || {};
          return safe;
        }),
      }));

    return Response.json({
      fileName,
      meta: parsed.meta || null,
      tables,
    });
  } catch {
    return Response.json({ error: 'File backup tidak ditemukan atau tidak dapat dibaca.' }, { status: 404 });
  }
}
