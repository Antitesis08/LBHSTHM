export const MAX_DOCUMENT_SIZE_MB = 5;
export const MAX_DOCUMENT_SIZE_BYTES = MAX_DOCUMENT_SIZE_MB * 1024 * 1024;
export const MAX_IMAGE_SIZE_MB = 2;
export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;

export function validateClientFileSize(file, { kind = 'document' } = {}) {
  if (!file) return 'Pilih berkas terlebih dahulu.';
  const maxBytes = kind === 'image' ? MAX_IMAGE_SIZE_BYTES : MAX_DOCUMENT_SIZE_BYTES;
  const maxMb = kind === 'image' ? MAX_IMAGE_SIZE_MB : MAX_DOCUMENT_SIZE_MB;
  if (typeof file.size === 'number' && file.size > maxBytes) {
    return `Ukuran berkas melebihi batas maksimal ${maxMb} MB. Mohon kompres atau pilih berkas yang lebih kecil.`;
  }
  return null;
}
