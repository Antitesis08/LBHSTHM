export function splitFileName(fullName, fallbackExt = '') {
  const raw = String(fullName || '').trim();
  if (!raw) return { baseName: 'Dokumen', ext: fallbackExt || '' };

  const lastDot = raw.lastIndexOf('.');
  if (lastDot > 0 && raw.length - lastDot <= 11) {
    return {
      baseName: raw.slice(0, lastDot),
      ext: raw.slice(lastDot),
    };
  }
  return {
    baseName: raw,
    ext: fallbackExt || '',
  };
}

export function sanitizeBaseFileName(raw, fallbackBase = 'Dokumen') {
  const cleaned = String(raw || '')
    .replace(/[\\/:*?"<>|\r\n]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .trim();

  return cleaned || fallbackBase;
}

export function buildFinalFileName(customBase, ext, fallbackBase = 'Dokumen') {
  const safeBase = sanitizeBaseFileName(customBase, fallbackBase);
  return `${safeBase}${ext || ''}`;
}

export function renameFileObject(file, customBase) {
  if (!file) return file;
  const { ext } = splitFileName(file.name);
  const finalName = buildFinalFileName(customBase, ext, 'Dokumen');
  if (finalName === file.name) return file;
  return new File([file], finalName, {
    type: file.type,
    lastModified: file.lastModified,
  });
}
