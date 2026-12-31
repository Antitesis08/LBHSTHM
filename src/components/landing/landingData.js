export const LANDING_SERVICES = [
  {
    code: '01',
    folio: 'Kajian Awal & Arah Perkara',
    title: 'Konsultasi Hukum',
    description:
      'Kejelasan langkah hukum melalui sesi konsultasi yang terarah bersama petugas berwenang.',
    scope:
      'Pemetaan duduk perkara, penjelasan hak dan kewajiban hukum, serta rekomendasi jalur litigasi maupun non-litigasi secara rahasia.',
  },
  {
    code: '02',
    folio: 'Litigasi & Non-Litigasi',
    title: 'Pendampingan Hukum',
    description:
      'Pendampingan profesional dan terstruktur dalam menghadapi setiap tahapan proses hukum.',
    scope:
      'Pendampingan pemeriksaan, penyusunan berkas perkara, hingga pembelaan di persidangan bersama tim advokat dan paralegal LKBH STHM.',
  },
  {
    code: '03',
    folio: 'Telaah Hukum Tertulis',
    title: 'Legal Opinion',
    description:
      'Kajian dan analisis hukum tertulis yang objektif untuk membantu pengambilan keputusan.',
    scope:
      'Pendapat hukum komprehensif berbasis peraturan perundang-undangan aktual, gelar kasus internal, dan pengesahan resmi lembaga.',
  },
  {
    code: '04',
    folio: 'Penyelesaian Musyawarah',
    title: 'Mediasi',
    description:
      'Ruang dialog yang aman, setara, dan rahasia untuk merumuskan jalan penyelesaian terbaik.',
    scope:
      'Fasilitasi perundingan berimbang antar pihak untuk mencapai kesepakatan tertulis yang adil tanpa memperpanjang sengketa.',
  },
  {
    code: '05',
    folio: 'Pelindungan Karya & Merek',
    title: 'Pendaftaran HKI',
    description:
      'Pendampingan pelindungan merek, karya tulis, dan inovasi Anda secara resmi dan sah.',
    scope:
      'Penyiapan berkas administrasi, klasifikasi permohonan, dan pendampingan prosedur pencatatan hak kekayaan intelektual.',
  },
  {
    code: '06',
    folio: 'Bantuan Hukum Cuma-Cuma',
    title: 'Pro Bono',
    description:
      'Akses bantuan hukum cuma-cuma bagi masyarakat yang memenuhi ketentuan tanpa diskriminasi.',
    scope:
      'Pelayanan tanpa dipungut biaya bagi masyarakat tidak mampu serta keluarga besar STHM dengan tata kelola yang transparan.',
  },
];

export const LANDING_STAGES = [
  {
    code: '01',
    kicker: 'Tahap Pendaftaran',
    title: 'Sampaikan duduk perkara',
    detail:
      'Ajukan permohonan secara rahasia melalui pendaftaran daring atau konsultasi terjadwal di kantor LKBH STHM.',
  },
  {
    code: '02',
    kicker: 'Tahap Pengkajian',
    title: 'Telaah dan rencana hukum',
    detail:
      'Tim petugas memverifikasi berkas, menyusun pendapat hukum, dan menetapkan strategi pendampingan yang terukur.',
  },
  {
    code: '03',
    kicker: 'Tahap Pendampingan',
    title: 'Perkembangan yang terpantau',
    detail:
      'Setiap surat perintah, jadwal agenda, dan arsip dokumen perkara tercatat transparan langsung di portal Anda.',
  },
];

export const ROMAN_CHAPTERS = ['I', 'II', 'III', 'IV', 'V', 'VI'];

export function formatActivityDate(raw) {
  if (!raw) return '';
  try {
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return raw;
    return parsed.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return raw;
  }
}

export function getInitials(name = '') {
  return (
    String(name)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'PT'
  );
}

export function formatTelHref(raw = '') {
  const cleaned = String(raw).replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : undefined;
}
