/**
 * Pesan khusus dan arahan peran masing-masing pejabat internal LKBH STHM
 * saat menerima undangan Rapat Gelar Kasus.
 */
export const ROLE_GELAR_KASUS_MESSAGE = {
  PEMBINA: {
    heading: 'Arahan Khusus Ketua Pembina (Ketua STHM)',
    message:
      'Kehadiran Anda dimohon untuk memberikan arahan strategis kelembagaan, memastikan keselarasan penanganan perkara dengan visi STHM, serta memantau integritas tata kelola LKBH.',
  },
  PENGAWAS: {
    heading: 'Tugas Pengawasan Dewan Pengawas (SOP-02)',
    message:
      'Kehadiran Anda dimohon untuk mengawasi kepatuhan prosedur SOP-02, memastikan perkara bebas dari benturan kepentingan (conflict of interest), dan menjamin layanan tetap Pro Bono (zero fee).',
  },
  KEPALA_LKBH: {
    heading: 'Peran Pimpinan Rapat — Kepala LKBH STHM',
    message:
      'Anda memimpin jalannya Rapat Gelar Kasus untuk merumuskan arah strategi penanganan perkara serta menetapkan penugasan petugas/advokat melalui SPRIN.',
  },
  SEKRETARIS: {
    heading: 'Tugas Administrasi & Notulensi — Sekretaris LKBH',
    message:
      'Kehadiran Anda dimohon untuk menyiapkan berkas registrasi perkara yang telah divalidasi, mencatat notulensi resmi Berita Acara Gelar Kasus (BAGK), dan memperbarui Buku Induk Registrasi.',
  },
  BENDAHARA: {
    heading: 'Telaah Anggaran Operasional — Bendahara LKBH',
    message:
      'Kehadiran Anda dimohon untuk menelaah kebutuhan pembiayaan operasional perkara Pro Bono agar sesuai alokasi DIPA/hibah lembaga dan standar Lampiran F Keuangan.',
  },
  DIVISI_KLINIK_HUKUM: {
    heading: 'Koordinasi Klinik Hukum — Divisi Klinik Hukum',
    message:
      'Kehadiran Anda dimohon untuk memetakan peluang pelibatan layanan klinik hukum serta koordinasi penugasan paralegal tersertifikasi secara terbimbing pada perkara ini.',
  },
  CONSULTANT: {
    heading: 'Analisis Hukum — Petugas / Advokat Publik LKBH',
    message:
      'Kehadiran Anda dimohon untuk mempelajari kronologi serta dokumen awal perkara guna memberikan masukan analisis hukum, penyusunan Legal Opinion, dan kesiapan penugasan.',
  },
  PARALEGAL: {
    heading: 'Asistensi Hukum — Paralegal Tersertifikasi LKBH STHM',
    message:
      'Kehadiran Anda sebagai paralegal tersertifikasi dimohon untuk membantu kelengkapan bahan administrasi rapat, mencatat poin teknis lapangan, serta mendukung asistensi hukum non-advokat di bawah supervisi advokat.',
  },
};

export function getGelarKasusRoleMessage(role) {
  return (
    ROLE_GELAR_KASUS_MESSAGE[role] || {
      heading: 'Undangan Resmi Pejabat Internal LKBH STHM',
      message:
        'Kehadiran Anda dimohon tepat waktu pada Rapat Gelar Kasus sesuai jadwal dan lokasi yang ditetapkan oleh Kepala LKBH STHM.',
    }
  );
}
