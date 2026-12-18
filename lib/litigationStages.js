export const COURT_LEVELS = [
  {
    key: 'TINGKAT_PERTAMA',
    short: 'Tingkat Pertama',
    label: 'Tingkat Pertama',
  },
  {
    key: 'BANDING',
    short: 'Banding',
    label: 'Banding',
  },
  {
    key: 'KASASI',
    short: 'Kasasi',
    label: 'Kasasi',
  },
  {
    key: 'PK',
    short: 'Peninjauan Kembali',
    label: 'Peninjauan Kembali',
  },
];

export const CASE_TRACKS = [
  { key: 'PERDATA', label: 'Perdata' },
  { key: 'PIDANA', label: 'Pidana' },
  { key: 'LAINNYA', label: 'Lainnya' },
];

export const STAGES_PERDATA_FIRST = [
  'Pendaftaran Gugatan',
  'Mediasi',
  'Pembacaan Gugatan',
  'Jawaban Tergugat',
  'Replik',
  'Duplik',
  'Pembuktian (Surat & Saksi)',
  'Kesimpulan',
  'Putusan',
];

export const STAGES_PIDANA_FIRST = [
  'Penyidikan / Pra-Peradilan',
  'Pembacaan Dakwaan',
  'Eksepsi / Keberatan',
  'Pembuktian (Saksi & Ahli)',
  'Tuntutan (Requisitoir)',
  'Nota Pembelaan (Pledoi)',
  'Replik & Duplik',
  'Putusan',
];

export const STAGES_APPEAL = [
  'Pernyataan Upaya Hukum',
  'Pengajuan Memori',
  'Kontra Memori',
  'Pemeriksaan Berkas',
  'Putusan',
];

export function getStagesForLevel(courtLevel, caseTrack = 'PERDATA') {
  if (courtLevel === 'TINGKAT_PERTAMA' || !courtLevel) {
    return String(caseTrack || '').toUpperCase() === 'PIDANA'
      ? STAGES_PIDANA_FIRST
      : STAGES_PERDATA_FIRST;
  }
  return STAGES_APPEAL;
}

export function getCourtLevelLabel(key) {
  const found = COURT_LEVELS.find((l) => l.key === key);
  return found ? found.short : 'Tingkat Pertama';
}

export function getCourtLevelIndex(key) {
  const idx = COURT_LEVELS.findIndex((l) => l.key === key);
  return idx >= 0 ? idx : 0;
}

export function inferDefaultTrack(category = '') {
  const upper = String(category || '').toUpperCase();
  if (upper.includes('PIDANA') || upper.includes('MILITER')) return 'PIDANA';
  if (!upper || upper.includes('PERDATA')) return 'PERDATA';
  return 'LAINNYA';
}
