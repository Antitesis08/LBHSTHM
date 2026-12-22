export const DEFAULT_LANDING_CONTENT = {
  eyebrow: 'LEMBAGA BANTUAN HUKUM STHM',
  heroTitle: 'Mewujudkan keadilan hukum dengan',
  heroHighlight: 'keteguhan.',
  heroText:
    'Ruang aman untuk mendapatkan konsultasi, pendampingan, dan solusi hukum yang dapat dipertanggungjawabkan.',
  heroNoteTitle: 'Berpihak pada keadilan',
  heroNoteSubtitle: 'Untuk masyarakat sipil dan keluarga besar STHM.',
  heroBackgroundUrl: '/img/PageBackground.jpg',
  heroBackgroundPosition: 'center top',
  aboutEyebrow: 'TENTANG LBH STHM',
  aboutTitle: 'Hukum yang hadir lebih dekat dengan kehidupan.',
  aboutText:
    'Kami menghubungkan kebutuhan masyarakat dengan tenaga hukum yang berintegritas, responsif, dan memahami konteks perkara secara utuh. Setiap konsultasi dimulai dari mendengar.',
  visionEyebrow: 'VISI & MISI',
  visionTitle: 'Menjadi pusat bantuan hukum yang terpercaya, humanis, dan berintegritas.',
  visionText:
    'Mewujudkan akses keadilan yang setara bagi masyarakat sipil dan keluarga besar STHM melalui pelayanan hukum yang profesional, akuntabel, serta berpihak pada kebenaran.',
  missionItems: [
    'Memberikan konsultasi dan pendampingan hukum yang cepat, tepat, dan dapat dipertanggungjawabkan.',
    'Menghadirkan layanan bantuan hukum pro bono bagi masyarakat tidak mampu secara transparan.',
    'Mengembangkan klinik hukum dan penyuluhan hukum bersama mahasiswa praktikan STHM.',
    'Menjaga kerahasiaan data pemohon serta menghasilkan kajian hukum yang bermanfaat bagi masyarakat.',
  ],
  activitiesEyebrow: 'RIWAYAT KEGIATAN & INFO TERBARU',
  activitiesTitle: 'Kabar dan jejak pengabdian LKBH STHM.',
  activitiesSubtitle:
    'Dokumentasi kegiatan bantuan hukum, gelar kasus, penyuluhan masyarakat, serta informasi terbaru dari LKBH STHM.',
  activities: [
    {
      id: 'act-1',
      title: 'Pembukaan Layanan Konsultasi & Pendampingan Hukum Terpadu',
      date: '2026-12-01',
      category: 'Informasi Layanan',
      summary:
        'LKBH STHM membuka layanan konsultasi hukum terjadwal maupun pendampingan perkara bagi masyarakat sipil dan keluarga besar STHM setiap hari kerja.',
      imageUrl: '',
    },
    {
      id: 'act-2',
      title: 'Penyuluhan Hukum Masyarakat & Klinik Hukum Mahasiswa STHM',
      date: '2026-11-18',
      category: 'Penyuluhan Hukum',
      summary:
        'Tim petugas bersama mahasiswa praktikan Klinik Hukum STHM menyelenggarakan edukasi kesadaran hukum dan konsultasi gratis di lingkungan masyarakat.',
      imageUrl: '',
    },
  ],
  officersEyebrow: 'PROFIL PETUGAS LKBH STHM',
  officersTitle: 'Didampingi tim hukum yang berpengalaman dan berintegritas.',
  officersSubtitle:
    'Mengenal profil petugas penanganan perkara beserta rekam jejak pendidikan dan pengalaman pengabdian hukum.',
  useConsultantProfiles: true,
  officers: [],
  contactAddress: 'Jl. Matraman Raya No. 126, Jakarta Timur',
  contactHours: 'Senin–Jumat, 08.00–16.00 WIB',
  contactEmail: 'lbh@sthm.ac.id',
  contactPhone: '+62 21 856 1234',
  announcement: '',
};

const STRING_KEYS = [
  'eyebrow',
  'heroTitle',
  'heroHighlight',
  'heroText',
  'heroNoteTitle',
  'heroNoteSubtitle',
  'heroBackgroundUrl',
  'heroBackgroundPosition',
  'aboutEyebrow',
  'aboutTitle',
  'aboutText',
  'visionEyebrow',
  'visionTitle',
  'visionText',
  'activitiesEyebrow',
  'activitiesTitle',
  'activitiesSubtitle',
  'officersEyebrow',
  'officersTitle',
  'officersSubtitle',
  'contactAddress',
  'contactHours',
  'contactEmail',
  'contactPhone',
  'announcement',
];

function normalizeOfficerCopy(text) {
  if (typeof text !== 'string') return text;
  return text
    .replace(/\bKonsultan Litigasi\b/g, 'Petugas Litigasi')
    .replace(/\bkonsultan litigasi\b/g, 'petugas litigasi')
    .replace(/\bKonsultan Non-Litigasi\b/g, 'Petugas Non-Litigasi')
    .replace(/\bkonsultan non-litigasi\b/g, 'petugas non-litigasi')
    .replace(/\bKonsultan\b/g, 'Petugas')
    .replace(/\bkonsultan\b/g, 'petugas');
}

function stripParenthetical(text) {
  if (typeof text !== 'string') return text;
  return text.replace(/\s*\([^)]*\)/g, '').replace(/\s{2,}/g, ' ').trim();
}

function cleanMissionItems(items) {
  if (!Array.isArray(items)) return [...DEFAULT_LANDING_CONTENT.missionItems];
  return items
    .map((item) => (typeof item === 'string' ? normalizeOfficerCopy(item) : ''))
    .filter((item) => item !== undefined);
}

function cleanActivities(items) {
  if (!Array.isArray(items)) return DEFAULT_LANDING_CONTENT.activities.map((a) => ({ ...a }));
  return items
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `act-${Date.now()}-${idx}`,
      title: typeof item.title === 'string' ? normalizeOfficerCopy(item.title) : '',
      date: typeof item.date === 'string' ? item.date : '',
      category: typeof item.category === 'string' ? normalizeOfficerCopy(item.category) : '',
      summary: typeof item.summary === 'string' ? normalizeOfficerCopy(item.summary) : '',
      imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : '',
    }));
}

function cleanOfficers(items) {
  if (!Array.isArray(items)) {
    return DEFAULT_LANDING_CONTENT.officers.map((o) => ({
      ...o,
      education: o.education.map((e) => ({ ...e })),
    }));
  }
  return items
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `off-${Date.now()}-${idx}`,
      name: typeof item.name === 'string' ? stripParenthetical(item.name) : '',
      role: typeof item.role === 'string' ? normalizeOfficerCopy(item.role) : '',
      division: typeof item.division === 'string' ? item.division : '',
      photoUrl: typeof item.photoUrl === 'string' ? item.photoUrl : '',
      experience: typeof item.experience === 'string' ? normalizeOfficerCopy(item.experience) : '',
      education: Array.isArray(item.education)
        ? item.education
            .filter((ed) => ed && typeof ed === 'object')
            .map((ed) => ({
              level: typeof ed.level === 'string' ? ed.level : '',
              institution: typeof ed.institution === 'string' ? ed.institution : '',
              period: typeof ed.period === 'string' ? ed.period : '',
            }))
        : [],
    }));
}

export function mergeLandingContent(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_LANDING_CONTENT,
      missionItems: [...DEFAULT_LANDING_CONTENT.missionItems],
      activities: DEFAULT_LANDING_CONTENT.activities.map((a) => ({ ...a })),
      officers: DEFAULT_LANDING_CONTENT.officers.map((o) => ({
        ...o,
        education: o.education.map((e) => ({ ...e })),
      })),
    };
  }

  const mergedStrings = {};
  for (const key of STRING_KEYS) {
    mergedStrings[key] =
      typeof raw[key] === 'string'
        ? normalizeOfficerCopy(raw[key])
        : DEFAULT_LANDING_CONTENT[key];
  }

  return {
    ...mergedStrings,
    useConsultantProfiles:
      typeof raw.useConsultantProfiles === 'boolean'
        ? raw.useConsultantProfiles
        : DEFAULT_LANDING_CONTENT.useConsultantProfiles,
    missionItems: cleanMissionItems(raw.missionItems),
    activities: cleanActivities(raw.activities),
    officers: cleanOfficers(raw.officers),
  };
}

export function parseEducationHistory(raw) {
  if (!raw) return [];
  let list = raw;
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .filter((ed) => ed && typeof ed === 'object')
    .map((ed) => ({
      level: typeof ed.level === 'string' ? ed.level : '',
      institution: typeof ed.institution === 'string' ? ed.institution : '',
      period: typeof ed.period === 'string' ? ed.period : '',
    }))
    .filter((ed) => ed.level.trim() || ed.institution.trim() || ed.period.trim());
}

export function mapConsultantToLandingOfficer(profile) {
  if (!profile) return null;
  const divisionLabel = profile.division === 'LITIGASI' ? 'Divisi Litigasi' : 'Divisi Non-Litigasi';
  const defaultRole =
    profile.division === 'LITIGASI' ? 'Petugas Litigasi' : 'Petugas Non-Litigasi';
  const normalizedPhoto = profile.photoUrl
    ? profile.photoUrl.startsWith('/') || profile.photoUrl.startsWith('http')
      ? profile.photoUrl
      : `/uploads/${profile.photoUrl.replace(/^\/+/, '')}`
    : '';

  return {
    id: `consultant-${profile.id}`,
    consultantProfileId: profile.id,
    userId: profile.userId,
    isRegisteredConsultant: true,
    name: stripParenthetical(profile.user?.name || 'Petugas LKBH STHM'),
    role: normalizeOfficerCopy((profile.displayRole || '').trim()) || defaultRole,
    division: divisionLabel,
    photoUrl: normalizedPhoto,
    education: parseEducationHistory(profile.educationHistory),
    experience: normalizeOfficerCopy((profile.experienceText || '').trim() || (profile.bio || '').trim()),
    showOnLanding: profile.showOnLanding !== false,
  };
}
