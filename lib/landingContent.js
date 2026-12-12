export const DEFAULT_LANDING_CONTENT = {
  eyebrow: 'LEMBAGA BANTUAN HUKUM STHM',
  heroTitle: 'Mewujudkan keadilan hukum dengan',
  heroHighlight: 'keteguhan.',
  heroText:
    'Ruang aman untuk mendapatkan konsultasi, pendampingan, dan solusi hukum yang dapat dipertanggungjawabkan.',
  heroNoteTitle: 'Berpihak pada keadilan',
  heroNoteSubtitle: 'Untuk masyarakat sipil dan keluarga besar STHM.',
  aboutEyebrow: 'TENTANG LBH STHM',
  aboutTitle: 'Hukum yang hadir lebih dekat dengan kehidupan.',
  aboutText:
    'Kami menghubungkan kebutuhan masyarakat dengan tenaga hukum yang berintegritas, responsif, dan memahami konteks perkara secara utuh. Setiap konsultasi dimulai dari mendengar.',
  contactAddress: 'Jl. Matraman Raya No. 126, Jakarta Timur',
  contactHours: 'Senin–Jumat, 08.00–16.00 WIB',
  contactEmail: 'lbh@sthm.ac.id',
  contactPhone: '+62 21 856 1234',
  announcement: '',
};

export function mergeLandingContent(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_LANDING_CONTENT };
  return {
    ...DEFAULT_LANDING_CONTENT,
    ...Object.fromEntries(
      Object.entries(raw).filter(([k, v]) => k in DEFAULT_LANDING_CONTENT && typeof v === 'string')
    ),
  };
}
