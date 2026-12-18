import { requireRole } from '../../../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../../../lib/roles';
import { MAX_IMAGE_SIZE_MB, uploadBufferToStorage, validateFileSize } from '../../../../../lib/storage';

const ALLOWED_FOLDERS = new Set(['hero', 'activities', 'officers']);
const ALLOWED_EXT_MAP = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function POST(request) {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) return error;

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: 'Format unggahan gambar tidak valid.' }, { status: 400 });
  }

  const file = formData.get('file');
  const rawFolder = String(formData.get('folder') || 'hero').toLowerCase().trim();
  const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'hero';

  if (!file || typeof file === 'string' || !file.size) {
    return Response.json({ error: 'Pilih file gambar terlebih dahulu.' }, { status: 400 });
  }

  const lowerName = String(file.name || '').toLowerCase();
  const mimeType = String(file.type || '').toLowerCase();
  const extFromName = /\.(jpe?g|png|webp)$/.test(lowerName) ? lowerName.split('.').pop() : '';
  const ext = ALLOWED_EXT_MAP[mimeType] || extFromName;

  if (!ext) {
    return Response.json(
      { error: 'Format gambar wajib JPG, JPEG, PNG, atau WEBP.' },
      { status: 400 }
    );
  }

  const sizeErr = validateFileSize(file, { kind: 'image' });
  if (sizeErr) {
    return Response.json(
      { error: `${sizeErr} (Maksimal gambar ${MAX_IMAGE_SIZE_MB} MB)` },
      { status: 400 }
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const safeExt = ext === 'jpeg' ? 'jpg' : ext;
    const contentType =
      safeExt === 'png' ? 'image/png' : safeExt === 'webp' ? 'image/webp' : 'image/jpeg';
    const key = `landing/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${safeExt}`;

    const url = await uploadBufferToStorage({
      bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
      key,
      body: buffer,
      contentType,
      publicRead: true,
    });

    return Response.json({
      url,
      fileName: file.name,
      message: 'Gambar berhasil diunggah.',
    });
  } catch (err) {
    console.error('Landing image upload failed:', err);
    return Response.json(
      { error: err?.message || 'Gagal mengunggah gambar.' },
      { status: 500 }
    );
  }
}
