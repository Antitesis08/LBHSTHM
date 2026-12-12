const PREFIX_REGEX = /^\[BERKAS_REVISI:\s*([^\]]+)\]\s*/i;

/**
 * Gabungkan daftar berkas yang ditandai salah/kurang dengan catatan revisi Sekretaris.
 */
export function formatRevisionReason(flaggedFiles = [], notes = '') {
  const cleanFiles = Array.isArray(flaggedFiles)
    ? flaggedFiles.map((f) => String(f || '').trim()).filter(Boolean)
    : [];
  const cleanNotes = String(notes || '').trim();
  if (cleanFiles.length === 0) return cleanNotes;
  return `[BERKAS_REVISI: ${cleanFiles.join(' | ')}]\n${cleanNotes}`;
}

/**
 * Ekstrak daftar berkas yang perlu direvisi dan catatan Sekretaris dari rejectionReason.
 */
export function parseRevisionInfo(rejectionReason = '') {
  const raw = String(rejectionReason || '').trim();
  if (!raw) return { flaggedFiles: [], notes: '' };
  const match = raw.match(PREFIX_REGEX);
  if (!match) return { flaggedFiles: [], notes: raw };
  const flaggedFiles = match[1]
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
  const notes = raw.slice(match[0].length).trim();
  return { flaggedFiles, notes };
}
