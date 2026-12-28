import { saveFileBuffer } from './storage';

export const ALLOWED_RECEIPT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];

export const ALLOWED_RECEIPT_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'];
export const MAX_RECEIPT_SIZE_MB = 5;
export const MAX_RECEIPT_SIZE_BYTES = MAX_RECEIPT_SIZE_MB * 1024 * 1024;

function getFileExtension(fileName = '') {
  const clean = String(fileName || '').trim().toLowerCase();
  const dot = clean.lastIndexOf('.');
  return dot >= 0 ? clean.slice(dot) : '';
}

function inferMimeFromExt(ext) {
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.webp':
      return 'image/webp';
    case '.pdf':
      return 'application/pdf';
    default:
      return '';
  }
}

export function validateReceiptFile(file, label = 'Bukti kuitansi') {
  if (!file || typeof file !== 'object' || typeof file.arrayBuffer !== 'function' || file.size === 0) {
    return `${label} wajib diunggah.`;
  }
  if (file.size > MAX_RECEIPT_SIZE_BYTES) {
    return `${label} melebihi batas maksimal ${MAX_RECEIPT_SIZE_MB} MB.`;
  }
  const ext = getFileExtension(file.name);
  const rawMime = String(file.type || '').toLowerCase();
  const mimeValid = ALLOWED_RECEIPT_MIME_TYPES.includes(rawMime);
  const extValid = ALLOWED_RECEIPT_EXTS.includes(ext);

  if (!mimeValid && !extValid) {
    return `${label} harus berformat JPG, PNG, WEBP, atau PDF.`;
  }
  return null;
}

export async function validateAndSaveReceipt(file, folder = 'umum', label = 'Bukti kuitansi') {
  const validationError = validateReceiptFile(file, label);
  if (validationError) {
    const err = new Error(validationError);
    err.status = 400;
    throw err;
  }

  const ext = getFileExtension(file.name) || '.pdf';
  const rawMime = String(file.type || '').toLowerCase();
  const mimeType = ALLOWED_RECEIPT_MIME_TYPES.includes(rawMime)
    ? rawMime
    : inferMimeFromExt(ext) || 'application/octet-stream';

  const safeFolder = String(folder || 'umum').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'umum';
  const randomTag = Math.random().toString(36).slice(2, 8);
  const key = `kuitansi/${safeFolder}/${Date.now()}-${randomTag}${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const url = await saveFileBuffer({
    key,
    body: buffer,
    contentType: mimeType,
    publicRead: true,
    maxBytes: MAX_RECEIPT_SIZE_BYTES,
  });

  return {
    url,
    fileName: String(file.name || `kuitansi${ext}`).trim(),
    mimeType,
  };
}
