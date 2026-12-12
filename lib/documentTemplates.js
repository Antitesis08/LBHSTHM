export const DEFAULT_DOCUMENT_TEMPLATES = [
  {
    key: 'FORMULIR_1',
    name: 'Formulir Bantuan Hukum (Lampiran E — Formulir 1)',
    category: 'Permohonan Klien',
    headerTitle: 'LEMBAGA KONSULTASI DAN BANTUAN HUKUM SEKOLAH TINGGI HUKUM MILITER',
    headerSubtitle: 'Jl. Matraman Raya No. 126, Jakarta Timur — Formulir Permohonan Bantuan Hukum',
    bodyTemplate:
      'Yang bertanda tangan di bawah ini mengajukan permohonan bantuan hukum (Konsultasi Hukum / Pendampingan Hukum) kepada LKBH STHM dengan melampirkan identitas diri (KTP), SKTM (Pro Bono), dan uraian kronologis perkara.',
    footerNote: 'Dokumen ini mengacu pada Lampiran E Formulir 1 LKBH STHM.',
    docxFileUrl: '/templates/Template_Formulir_Bantuan_Hukum_LKBH_STHM.docx',
  },
  {
    key: 'SURAT_UNDANGAN_GELAR_KASUS',
    name: 'Surat Undangan Gelar Kasus',
    category: 'Gelar Kasus',
    headerTitle: 'SURAT UNDANGAN RAPAT GELAR KASUS',
    headerSubtitle: 'Lembaga Konsultasi dan Bantuan Hukum Sekolah Tinggi Hukum Militer (LKBH STHM)',
    bodyTemplate:
      'Sehubungan dengan permohonan bantuan hukum yang telah dinyatakan lengkap oleh Sekretariat, bersama ini kami mengundang Bapak/Ibu Pejabat LKBH STHM untuk menghadiri Rapat Gelar Kasus sesuai jadwal, nomor surat undangan, dan nomor agenda BAGK yang tercantum.',
    footerNote: 'Ditetapkan oleh Kepala LKBH STHM / Sekretariat LKBH STHM.',
    docxFileUrl: null,
  },
  {
    key: 'BAGK',
    name: 'Berita Acara Gelar Kasus (BAGK)',
    category: 'Gelar Kasus',
    headerTitle: 'BERITA ACARA GELAR KASUS (BAGK)',
    headerSubtitle: 'SOP-02: Pengujian Kelayakan & Benturan Kepentingan Perkara',
    bodyTemplate:
      'Pada hari dan tanggal yang telah ditetapkan, Tim Gelar Kasus LKBH STHM telah melakukan telaah awal terhadap berkas perkara, pemeriksaan benturan kepentingan, serta perumusan rekomendasi layanan (Litigasi / Non-Litigasi).',
    footerNote: 'Nomor Agenda BAGK dapat disesuaikan sebelum rapat diselesaikan.',
    docxFileUrl: null,
  },
  {
    key: 'LEGAL_OPINION',
    name: 'Legal Opinion (Pendapat Hukum)',
    category: 'Pendapat Hukum',
    headerTitle: 'LEGAL OPINION (PENDAPAT HUKUM) LKBH STHM',
    headerSubtitle: 'Berdasarkan Hasil Rapat Gelar Kasus & Persetujuan Ketua STHM',
    bodyTemplate:
      'Berdasarkan telaah fakta hukum, ketentuan peraturan perundang-undangan yang berlaku, dan hasil pembahasan Gelar Kasus, LKBH STHM menerbitkan pendapat hukum tertulis sebagai dasar tindak lanjut penanganan perkara.',
    footerNote: 'Ditandatangani oleh Ketua STHM (Dewan Pembina) / Kepala LKBH STHM.',
    docxFileUrl: '/templates/Template_Legal_Opinion_LKBH_STHM.docx',
  },
  {
    key: 'SURAT_TUGAS_SPRIN',
    name: 'Surat Tugas / Surat Perintah (SPRIN)',
    category: 'Penugasan',
    headerTitle: 'SURAT PERINTAH (SPRIN) PENUGASAN PETUGAS',
    headerSubtitle: 'SOP-03: Penugasan Petugas (Advokat) & Paralegal LKBH STHM',
    bodyTemplate:
      'Diperintahkan kepada Petugas yang ditunjuk untuk melaksanakan pelayanan dan pendampingan hukum secara pro bono sesuai dengan ketentuan AD/ART, Kode Etik, dan SOP LKBH STHM.',
    footerNote: 'Diterbitkan setelah tahap Gelar Kasus selesai dan disahkan Ketua STHM.',
    docxFileUrl: '/templates/Template_Surat_Tugas_SPRIN_LKBH_STHM.docx',
  },
  {
    key: 'SURAT_KUASA_KHUSUS',
    name: 'Surat Kuasa Khusus (SKK Perdata / Pidana)',
    category: 'Litigasi',
    headerTitle: 'SURAT KUASA KHUSUS',
    headerSubtitle: 'Dasar Legalitas Formil Beracara di Hadapan Penyidik & Pengadilan',
    bodyTemplate:
      'Yang bertanda tangan di bawah ini (Pemberi Kuasa) dengan ini memberikan kuasa khusus kepada Petugas LKBH STHM (Penerima Kuasa) untuk bertindak mendampingi dan/atau mewakili kepentingan hukum Pemberi Kuasa sesuai ruang lingkup perkara.',
    footerNote: 'Mengacu pada Lampiran E Perdata & Pidana LKBH STHM.',
    docxFileUrl: '/templates/Template_Surat_Kuasa_Khusus_Perdata_LKBH_STHM.docx',
  },
  {
    key: 'BERITA_ACARA_KONSULTASI',
    name: 'Berita Acara Konsultasi Hukum',
    category: 'Berkas Perkara',
    headerTitle: 'BERITA ACARA KONSULTASI HUKUM LKBH STHM',
    headerSubtitle: 'Catatan Resmi Hasil Konsultasi Klien dan Petugas',
    bodyTemplate:
      'Format baku Berita Acara Konsultasi Hukum untuk pencatatan fakta hukum, analisis awal, dan rencana tindak lanjut bersama Klien.',
    footerNote: 'Diisi oleh Petugas LKBH STHM dan diunggah sebagai berkas perkara.',
    docxFileUrl: '/templates/Template_Berita_Acara_Konsultasi_LKBH_STHM.docx',
  },
  {
    key: 'SOMASI',
    name: 'Surat Peringatan / Somasi I',
    category: 'Berkas Perkara',
    headerTitle: 'SURAT PERINGATAN HUKUM (SOMASI I)',
    headerSubtitle: 'Teguran Hukum Resmi LKBH STHM kepada Pihak Terkait',
    bodyTemplate:
      'Format baku Surat Peringatan (Somasi I) kepada pihak lawan berdasarkan Surat Kuasa Khusus dari Klien.',
    footerNote: 'Mengacu pada Lampiran E LKBH STHM.',
    docxFileUrl: '/templates/Template_Somasi_LKBH_STHM.docx',
  },
];

export function mergeDocumentTemplates(dbRows = []) {
  const byKey = new Map((dbRows || []).map((r) => [r.key, r]));
  return DEFAULT_DOCUMENT_TEMPLATES.map((def) => {
    const row = byKey.get(def.key);
    if (!row) return { ...def, updatedBy: null, updatedAt: null };
    return {
      ...def,
      name: row.name || def.name,
      category: row.category || def.category,
      headerTitle: row.headerTitle || def.headerTitle,
      headerSubtitle: row.headerSubtitle ?? def.headerSubtitle,
      bodyTemplate: row.bodyTemplate || def.bodyTemplate,
      footerNote: row.footerNote ?? def.footerNote,
      docxFileUrl: row.docxFileUrl || def.docxFileUrl,
      updatedBy: row.updatedBy || null,
      updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : null,
    };
  });
}
