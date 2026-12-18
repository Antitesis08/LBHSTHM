/**
 * Panduan Pengguna (User Guide) per Peran di LKBH STHM
 * Disusun mengacu pada AD/ART LKBH STHM, Lampiran B (Uraian Tupoksi),
 * Lampiran C (SOP Pelayanan Hukum), dan Lampiran D (SOP Klinik Hukum).
 */

export const ROLE_USER_GUIDES = {
  CUSTOMER: {
    roleLabel: 'Klien / Pemohon Bantuan Hukum',
    dasarAturan: 'AD/ART LKBH STHM Bab II–IV & Lampiran C (SOP-01 Pelayanan Hukum)',
    summary:
      'Masyarakat kurang mampu, kelompok terpinggirkan, serta keluarga besar/sivitas akademika STHM yang mengajukan permohonan konsultasi dan bantuan hukum.',
    hak: [
      'Memperoleh pelayanan konsultasi, informasi hukum, dan pendampingan perkara secara cuma-cuma (pro bono) tanpa pungutan biaya jasa advokat bagi pemohon kurang mampu.',
      'Mendapatkan kepastian status perkara secara terbuka mulai dari verifikasi berkas, Gelar Kasus, penerbitan Surat Perintah (SPRIN), jadwal sidang/konsultasi, hingga penutupan berkas.',
      'Memperoleh jaminan kerahasiaan penuh atas identitas diri, data pribadi, dan seluruh dokumen perkara yang diserahkan kepada LKBH STHM.',
      'Berkomunikasi langsung secara terarah melalui ruang diskusi perkara dengan Petugas dan Paralegal yang ditugaskan.',
    ],
    kewajiban: [
      'Mengisi Formulir Bantuan Hukum dengan data yang jujur, lengkap, dan dapat dipertanggungjawabkan.',
      'Melampirkan dokumen persyaratan yang sah sesuai SOP-01 (KTP/Identitas, uraian kronologi perkara, serta SKTM atau bukti tidak mampu bagi pemohon umum pro bono).',
      'Memperbaiki atau melengkapi kembali berkas apabila dikembalikan oleh Sekretaris dengan catatan perbaikan.',
      'Bersikap kooperatif, memenuhi jadwal konsultasi atau persidangan, dan tidak meminta maupun memaksakan jaminan kemenangan perkara (lawyer guarantee).',
    ],
    steps: [
      'Pilih menu "Ajukan Bantuan Hukum", isi kronologi perkara secara jelas, dan unggah dokumen wajib.',
      'Pantau menu "Perkara Saya" untuk melihat hasil pemeriksaan berkas oleh Sekretaris.',
      'Apabila berkas dikembalikan karena kurang lengkap, perbaiki dan kirim ulang melalui halaman detail perkara.',
      'Setelah Gelar Kasus selesai dan Petugas ditugaskan, pantau jadwal konsultasi/sidang serta gunakan ruang diskusi untuk berkomunikasi dengan Petugas.',
    ],
    tips: [
      'Layanan bantuan hukum bagi masyarakat kurang mampu bersifat pro bono (gratis). Segera laporkan kepada Pengawas apabila terdapat oknum yang meminta imbalan jasa.',
    ],
  },

  SEKRETARIS: {
    roleLabel: 'Sekretaris LKBH STHM',
    dasarAturan: 'AD/ART Pasal 22, Lampiran B Angka 5 (Tupoksi Sekretaris), & SOP-01 / SOP-06',
    summary:
      'Penyelenggara administrasi kesekretariatan, pengelolaan surat-menyurat dinas, buku induk registrasi perkara, notulensi Gelar Kasus, serta pengarsipan akhir berkas perkara (Dossier).',
    hak: [
      'Memeriksa kelengkapan syarat formil dan administrasi setiap permohonan bantuan hukum sebelum diteruskan ke Kepala LKBH.',
      'Mengembalikan permohonan kepada Klien dengan catatan perbaikan yang jelas apabila berkas belum memenuhi syarat formil.',
      'Menetapkan penomoran resmi persuratan dinas (Nomor Surat Undangan Gelar Kasus dan Nomor Dossier) serta mengelola pengarsipan akhir perkara.',
      'Mengakses seluruh arsip Dossier selesai untuk kepentingan tertib administrasi dan penyusunan laporan kinerja periodik (bulanan, triwulanan, tahunan).',
    ],
    kewajiban: [
      'Melakukan verifikasi awal dokumen Klien (Formulir, KTP, SKTM, dan Kronologi) secara cermat, cepat, dan tertib.',
      'Mengisi nomor surat undangan resmi secara tepat sebelum Kepala LKBH menerbitkan undangan Gelar Kasus.',
      'Menyusun dan mengunggah Berita Acara Gelar Kasus (BAGK) serta Legal Opinion (LO) hasil rapat untuk diteruskan ke Kepala LKBH.',
      'Melakukan verifikasi hasil kerja dan berkas anonimisasi dari Divisi Klinik Hukum sebelum menyetujui penutupan perkara dan menyimpan Dossier.',
      'Menjaga kerahasiaan seluruh arsip perkara serta mematuhi 6 larangan keras kode etik LKBH STHM (bebas pungutan, bebas benturan kepentingan, dan tidak menyalahgunakan atribut dinas).',
    ],
    steps: [
      'Buka "Validasi Berkas & No. Surat" untuk memeriksa lampiran Klien satu per satu, mengisi nomor surat undangan resmi, lalu teruskan ke Kepala LKBH (atau kembalikan ke Klien jika kurang).',
      'Buka "Daftar Gelar Kasus & LO" setelah Kepala LKBH menetapkan jadwal untuk menyusun dan mengunggah Legal Opinion hasil rapat.',
      'Buka "ACC Selesai & Dossier" setelah berkas dianonimkan oleh Divisi Klinik Hukum untuk memeriksa kelengkapan, mengisi nomor Dossier, dan mengarsipkan perkara.',
      'Kelola konten landing page (jika diberi kewenangan) melalui menu manajemen konten serta tinjau "Arsip Dossier".',
    ],
    tips: [
      'Pastikan nomor surat undangan dan nomor dossier menggunakan tata naskah dinas LKBH STHM sebelum disimpan.',
    ],
  },

  KEPALA_LKBH: {
    roleLabel: 'Kepala LKBH STHM',
    dasarAturan: 'AD/ART Pasal 22, Lampiran B Angka 4 (Tupoksi Kepala), & SOP-02 / SOP-03',
    summary:
      'Pimpinan eksekutif harian lembaga yang memimpin rapat Gelar Kasus, menentukan arah penanganan perkara, menugaskan tim Petugas melalui Surat Perintah (SPRIN), dan bertindak atas nama LKBH STHM.',
    hak: [
      'Menetapkan kelayakan perkara, klasifikasi layanan (Litigasi atau Non-Litigasi), serta Bidang Hukum perkara dalam Rapat Gelar Kasus.',
      'Memimpin Rapat Gelar Kasus (Case Screening) untuk menilai fakta hukum serta mencegah benturan kepentingan (conflict of interest).',
      'Menugaskan satu atau lebih Petugas (Advokat Publik) dan Paralegal serta menerbitkan Surat Perintah (SPRIN) resmi.',
      'Menandatangani dan mendistribusikan Legal Opinion yang telah disahkan Ketua STHM / Pembina kepada seluruh jajaran terkait di LKBH.',
    ],
    kewajiban: [
      'Menjadwalkan dan memimpin Rapat Gelar Kasus secara objektif setelah verifikasi administrasi selesai oleh Sekretaris.',
      'Mengajukan Legal Opinion hasil Gelar Kasus untuk ditandatangani Ketua STHM / Pembina secara resmi, lalu mengunggah kembali hasil pengesahan dan menyebarkannya ke tim internal.',
      'Menugaskan Petugas dan Paralegal sesuai kompetensi bidang hukum serta menyinkronkan penugasan dengan Divisi Klinik Hukum.',
      'Menandatangani surat somasi maupun dokumen kelembagaan resmi serta bertanggung jawab penuh atas laporan program kerja kepada Ketua STHM selaku Dewan Pembina.',
      'Menegakkan kode etik lembaga, melarang keras pungutan biaya pro bono, dan menjaga martabat STHM serta Korps Hukum TNI AD.',
    ],
    steps: [
      'Buka "Semua Kasus" atau "Jadwal Gelar Kasus & LO", pilih perkara yang telah divalidasi Sekretaris, lalu tetapkan jalur layanan, bidang hukum, dan jadwal Gelar Kasus.',
      'Cetak atau kirimkan Surat Undangan Gelar Kasus kepada peserta rapat (hadir 15 menit sebelum rapat dimulai).',
      'Setelah Sekretaris mengunggah draf Legal Opinion, unduh untuk dimintakan tanda tangan Ketua STHM, unggah hasil bertanda tangan, lalu distribusikan kepada jajaran LKBH.',
      'Masuk ke detail perkara untuk menugaskan Petugas dan Paralegal sekaligus menerbitkan Surat Perintah (SPRIN).',
    ],
    tips: [
      'Penetapan bidang hukum menyediakan pilihan Pidana, Perdata, maupun Lainnya yang dapat diisi sesuai karakteristik perkara.',
    ],
  },

  CONSULTANT: {
    roleLabel: 'Petugas / Advokat Publik LKBH STHM',
    dasarAturan: 'AD/ART Pasal 23–24, Lampiran B Angka 8–9 (Divisi Litigasi & Non-Litigasi), & SOP-04 / SOP-05',
    summary:
      'Tim Advokat Publik dan Petugas teknis (Divisi Litigasi dan Divisi Non-Litigasi) yang menjalankan konsultasi hukum, penyusunan dokumen hukum, somasi, mediasi, serta pembelaan aktif di persidangan.',
    hak: [
      'Menerima penugasan resmi berupa Surat Perintah (SPRIN) dan Surat Kuasa Khusus untuk mendampingi Klien di dalam maupun di luar pengadilan.',
      'Mengakses seluruh berkas perkara, hasil Gelar Kasus (Legal Opinion), dan catatan Paralegal pada perkara yang ditugaskan kepada dirinya.',
      'Mengatur jadwal ketersediaan konsultasi, jadwal persidangan (Tingkat Pertama, Banding, Kasasi, hingga Peninjauan Kembali), serta mengelola dokumen penanganan.',
      'Memperbarui profil profesional pribadi (pendidikan, pengalaman, biografi) untuk ditampilkan pada halaman publik LKBH STHM tanpa mengubah jabatan resmi.',
    ],
    kewajiban: [
      'Melaksanakan konsultasi awal, analisis fakta dan dasar hukum, penyusunan Legal Opinion/Somasi/Kontrak (Non-Litigasi), maupun dokumen persidangan seperti Gugatan, Jawaban, Eksepsi, Replik, Duplik, Pledoi, dan Memori Banding/Kasasi (Litigasi).',
      'Mencatat setiap agenda sidang atau tahapan penyelesaian secara akurat, termasuk mengisi lokasi sidang secara benar serta memantau komunikasi dengan Klien.',
      'Membimbing Mahasiswa Praktikan Klinik Hukum yang ditugaskan mendampingi perkara secara etis dan akademis.',
      'Mengajukan penyelesaian perkara beserta seluruh berkas penanganan ke Divisi Klinik Hukum untuk proses anonimisasi sebelum diperiksa Sekretaris menjadi Dossier.',
      'Wajib mematuhi 6 larangan keras kode etik: dilarang memungut bayaran (no lawyer fee) dari Klien pro bono, dilarang menangani perkara dengan conflict of interest, dan dilarang memberi jaminan kemenangan.',
    ],
    steps: [
      'Periksa menu "Kasus Ditugaskan" untuk melihat perkara aktif berdasarkan Surat Perintah (SPRIN).',
      'Laksanakan proses penanganan (Non-Litigasi atau Litigasi), tambahkan jadwal sidang/pertemuan melalui menu detail perkara, dan unggah dokumen hasil penanganan.',
      'Gunakan fitur diskusi/pesan untuk berkomunikasi dengan Klien secara berkala dan perbarui catatan penanganan.',
      'Apabila penanganan perkara telah selesai atau berkekuatan hukum tetap (inkracht), ajukan penyelesaian agar berkas diteruskan ke Divisi Klinik Hukum untuk proses anonimisasi.',
    ],
    tips: [
      'Untuk melengkapi profil petugas yang tampil di Landing Page, buka menu "Profil Saya". Jabatan resmi ditetapkan oleh Super Admin.',
    ],
  },

  PARALEGAL: {
    roleLabel: 'Paralegal LKBH STHM',
    dasarAturan: 'AD/ART Pasal 24, Lampiran B Angka 7 (Tupoksi Paralegal), & Lampiran D (SOP-KH-02 s.d. KH-05)',
    summary:
      'Unsur pendukung teknis operasional dari Mahasiswa STHM / jajaran fungsional yang membantu wawancara awal, investigasi fakta, telaah berkas, serta observasi kasus di bawah supervisi Petugas/Advokat Publik.',
    hak: [
      'Mengakses dokumen dan perkembangan perkara yang ditugaskan bersama Tim Petugas melalui menu "Tugas & Dokumen Kasus".',
      'Membaca hasil telaah, dokumen persidangan/penanganan, serta mengunggah dokumen pendukung hasil pengumpulan fakta atau catatan observasi kasus.',
      'Mendapatkan bimbingan langsung (mentoring) dari Petugas / Advokat Publik pembimbing selama mendampingi proses perkara.',
    ],
    kewajiban: [
      'Membantu pengumpulan fakta lapangan, wawancara awal, serta menyaring kelengkapan dokumen sesuai arahan Petugas pembimbing.',
      'Melaksanakan observasi kasus (termasuk mencatat jalannya persidangan secara pasif) dan melaporkan hasil observasi beserta dokumen terkait secara tertib.',
      'Menjadi jembatan komunikasi yang efektif antara Klien dan tim Petugas tanpa melampaui wewenang.',
      'Mematuhi kode etik keras: dilarang bertindak sebagai kuasa hukum mandiri, dilarang memberi pernyataan pers tanpa izin tertulis Kepala LKBH, dilarang meminta biaya, dan wajib menjaga kerahasiaan berkas maupun rahasia kedinasan/negara.',
    ],
    steps: [
      'Buka menu "Tugas & Dokumen Kasus" untuk melihat daftar perkara di mana Anda ditugaskan.',
      'Tinjau berkas perkara berdasarkan kategori dokumen yang tersedia.',
      'Pada bagian "Observasi Kasus", catat ringkasan observasi dan unggah dokumen pendukung atau laporan lapangan untuk diperiksa tim.',
    ],
    tips: [
      'Paralegal selalu bekerja di bawah koordinasi Petugas / Advokat Publik yang tercantum dalam SPRIN.',
    ],
  },

  DIVISI_KLINIK_HUKUM: {
    roleLabel: 'Divisi Unit Pelaksana Klinik Hukum',
    dasarAturan: 'AD/ART Pasal 23 huruf c, Lampiran B Angka 10, & Lampiran D (SOP Klinik Hukum)',
    summary:
      'Divisi pelaksana pendidikan hukum klinis praktis (Clinical Legal Education), pengelolaan penugasan Mahasiswa Praktikan, kegiatan pengabdian/penyuluhan hukum, serta pelaksana Anonimisasi Berkas Kasus sebelum pengarsipan Dossier.',
    hak: [
      'Mengelola data Mahasiswa Praktikan Klinik Hukum yang aktif (menambahkan, memperbarui data semester dan sertifikat pembekalan, serta menugaskan mahasiswa ke perkara berjalan).',
      'Mendelegasikan lebih dari satu Mahasiswa Praktikan pada perkara aktif yang telah memiliki Petugas.',
      'Mengunduh seluruh berkas perkara (baik satuan maupun sekaligus dalam berkas arsip terkompresi) pada tahap penyelesaian untuk kepentingan anonimisasi.',
      'Mengirimkan hasil Anonimisasi Berkas Kasus kepada Sekretaris untuk dilakukan persetujuan akhir dan pengarsipan Dossier.',
    ],
    kewajiban: [
      'Menugaskan Mahasiswa Praktikan yang tepat segera setelah menerima pemberitahuan bahwa perkara aktif sudah memiliki Petugas (SPRIN terbit).',
      'Melaksanakan proses Anonimisasi Berkas Kasus secara teliti dengan menyamarkan seluruh identitas pribadi Klien, pihak terkait, nomor identitas, serta keterangan sensitif sebelum diserahkan ke Sekretaris.',
      'Memastikan mahasiswa praktikan selalu mematuhi 6 larangan keras kode etik dan tata tertib Klinik Hukum LKBH STHM.',
      'Menyelenggarakan pencatatan kegiatan pendidikan hukum praktis dan pengabdian masyarakat (Street Law) sesuai amanat Tri Dharma Perguruan Tinggi.',
    ],
    steps: [
      'Buka menu "Manajemen Mahasiswa" untuk mencatat atau memperbarui daftar Mahasiswa Praktikan aktif beserta dokumen sertifikat pembekalannya.',
      'Delegasikan Mahasiswa Praktikan ke perkara aktif yang sudah memiliki Petugas melalui menu "Delegasi Kasus Aktif".',
      'Ketika Petugas mengajukan penyelesaian perkara, buka menu "Anonimisasi Berkas Kasus", unduh berkas perkara, lakukan penghapusan/penyamaran identitas pada berkas, lalu unggah hasil anonimisasi dan kirimkan ke Sekretaris.',
    ],
    tips: [
      'Setelah perkara dinyatakan selesai dan diarsipkan menjadi Dossier oleh Sekretaris, status penugasan Mahasiswa Praktikan pada perkara tersebut otomatis kembali non-aktif / tersedia.',
    ],
  },

  BENDAHARA: {
    roleLabel: 'Bendahara LKBH STHM',
    dasarAturan: 'AD/ART Pasal 22, Lampiran B Angka 6 (Tupoksi Bendahara), & Lampiran F (Laporan Keuangan)',
    summary:
      'Pengelola administrasi keuangan lembaga, pencatatan arus kas dan anggaran operasional DIPA/bantuan hukum secara transparan, serta penyusun Laporan Pertanggungjawaban (LPJ) keuangan.',
    hak: [
      'Mengelola pencatatan transaksi kas masuk dan keluar untuk mendukung operasional kegiatan dan layanan bantuan hukum LKBH STHM.',
      'Memeriksa kesesuaian bukti transaksi serta menyusun rekapitulasi anggaran kegiatan lembaga secara berkala.',
      'Mempresentasikan laporan keuangan resmi kepada Kepala LKBH, Dewan Pengawas, dan Ketua Pembina.',
    ],
    kewajiban: [
      'Melakukan pembukuan arus kas masuk dan keluar secara tertib, objektif, dan dapat diaudit sesuai standar akuntansi kedinasan/negara.',
      'Menyusun Laporan Pertanggungjawaban (LPJ) keuangan berkala sesuai format Lampiran F AD/ART LKBH STHM.',
      'Menjamin bahwa tidak ada penerimaan biaya jasa hukum dari masyarakat penerima bantuan hukum pro bono.',
    ],
    steps: [
      'Buka "Dashboard Keuangan" untuk memantau ringkasan saldo dan arus kas operasional lembaga.',
      'Masuk ke menu "Catat Transaksi & LPJ" untuk mencatat pemasukan/pengeluaran operasional beserta keterangannya dan menyusun laporan pertanggungjawaban.',
    ],
    tips: [
      'Pastikan seluruh bukti pengeluaran operasional terdokumentasi rapi agar mudah diperiksa oleh Dewan Pengawas.',
    ],
  },

  PENGAWAS: {
    roleLabel: 'Dewan Pengawas LKBH STHM',
    dasarAturan: 'AD/ART Pasal 21, Lampiran B Angka 3 (Tupoksi Pengawas), & SOP-02 / Bab VII Etika',
    summary:
      'Unsur Senat / Pejabat Utama STHM yang ditunjuk Ketua STHM untuk melakukan pengawasan melekat terhadap kinerja operasional, audit kepatuhan SOP, akuntabilitas keuangan, dan penegakan kode etik lembaga.',
    hak: [
      'Memantau seluruh perkara aktif, log penyelesaian, dokumen kepatuhan SOP, serta rekapitulasi arsip Dossier selesai.',
      'Mengaudit kepatuhan setiap divisi terhadap SOP Pelayanan Hukum dan SOP Klinik Hukum.',
      'Memeriksa laporan berkala dari bidang administrasi, teknis hukum, maupun keuangan lembaga.',
      'Memeriksa, memutus, dan memberikan rekomendasi penjatuhan sanksi disiplin maupun sanksi etik kepada Ketua STHM apabila ditemukan pelanggaran.',
    ],
    kewajiban: [
      'Menjalankan fungsi pengawasan secara berkala, objektif, dan independen tanpa memihak.',
      'Menjaga kerahasiaan informasi perkara dan dokumen strategis lembaga yang diaudit.',
      'Memberikan rekomendasi perbaikan apabila ditemukan penyimpangan prosedur, keterlambatan penanganan, atau pelanggaran kode etik.',
    ],
    steps: [
      'Buka "Panel Pengawasan" untuk memantau indikator kinerja lembaga, status seluruh perkara, dan kepatuhan SOP.',
      'Tinjau menu "Semua Kasus", "Laporan Keuangan", dan "Arsip Dossier" untuk mengevaluasi efektivitas penanganan serta akuntabilitas anggaran.',
    ],
    tips: [
      'Fokus pengawasan meliputi kepatuhan terhadap prinsip pro bono, larangan benturan kepentingan, dan ketertiban administrasi Dossier.',
    ],
  },

  PENASIHAT: {
    roleLabel: 'Dewan Penasihat LKBH STHM',
    dasarAturan: 'Lampiran B Angka 2 (Tupoksi Penasehat LKBH STHM)',
    summary:
      'Unsur penasihat ahli yang memberikan pertimbangan strategis, masukan hukum materiil/formil, serta arahan manajerial guna menjaga objektivitas dan mutu penanganan perkara di LKBH STHM.',
    hak: [
      'Memantau jalannya seluruh perkara, jadwal Gelar Kasus, dan arsip Dossier untuk memberikan pandangan hukum maupun manajerial.',
      'Menyampaikan masukan, saran, dan pertimbangan ahli secara langsung melalui menu "Beri Masukan" kepada setiap jajaran pengurus dan pelaksana LKBH STHM (selain Klien dan Ketua STHM).',
      'Mengevaluasi kesesuaian kebijakan operasional lembaga dengan ketentuan peraturan perundang-undangan yang berlaku.',
    ],
    kewajiban: [
      'Memberikan nasihat hukum dan evaluasi manajerial secara konstruktif, objektif, dan berlandaskan keilmuan hukum serta tata kehidupan kedinasan.',
      'Menjaga independensi dan profesionalitas penanganan perkara yang bersifat kompleks dan strategis.',
      'Menjaga kerahasiaan data perkara serta menjunjung tinggi kehormatan almamater STHM.',
    ],
    steps: [
      'Buka "Panel Penasihat" untuk meninjau perkembangan seluruh perkara dan aktivitas divisi.',
      'Gunakan menu "Beri Masukan" untuk menuliskan pertimbangan hukum atau arahan strategis yang ditujukan kepada pengurus atau petugas terkait.',
      'Pantau "Semua Kasus" dan "Jadwal Gelar Kasus & LO" sebagai bahan evaluasi kebijakan lembaga.',
    ],
    tips: [
      'Masukan dari Dewan Penasihat bersifat pembinaan strategis dan dapat langsung dibaca oleh penerima yang dituju di dalam sistem.',
    ],
  },

  PEMBINA: {
    roleLabel: 'Ketua Pembina / Ketua STHM',
    dasarAturan: 'AD/ART Pasal 21, Lampiran B Angka 1 (Tupoksi Ketua Pembina), & Pengesahan Lembaga',
    summary:
      'Pejabat tertinggi ex-officio (Ketua Sekolah Tinggi Hukum Militer) selaku unsur pengarah, penanggung jawab umum, pengesah kebijakan/AD-ART, serta penandatangan pengesahan Legal Opinion lembaga.',
    hak: [
      'Menentukan arah kebijakan strategis umum serta mengesahkan AD/ART, SOP, dan Susunan Pengurus LKBH STHM.',
      'Memberikan pengesahan dan tanda tangan resmi pada dokumen Legal Opinion yang diajukan Kepala LKBH STHM.',
      'Memantau seluruh perkara aktif, jadwal Gelar Kasus, laporan keuangan, serta arsip Dossier selesai untuk evaluasi kelembagaan.',
      'Menetapkan keputusan disiplin atau sanksi etik tertinggi berdasarkan rekomendasi Dewan Pengawas.',
    ],
    kewajiban: [
      'Memberikan pengarahan umum guna menjamin sinergi LKBH STHM dengan institusi pendidikan STHM dan Direktorat Hukum TNI AD (Ditkumad).',
      'Membina moril, integritas, dan kepatuhan seluruh pengurus terhadap semboyan "Viyata Wira Casana".',
      'Menjamin independensi layanan bantuan hukum sosial serta pelestarian pendidikan hukum klinis di STHM.',
    ],
    steps: [
      'Buka "Dashboard Ketua STHM" untuk memantau ikhtisar kinerja layanan bantuan hukum dan perkara aktif.',
      'Tinjau menu "Semua Kasus", "Laporan Keuangan", dan "Arsip Dossier" untuk meninjau pertanggungjawaban program lembaga.',
      'Berikan persetujuan atau tanda tangan resmi terhadap berkas Legal Opinion yang dimintakan Kepala LKBH sebelum didistribusikan kepada jajaran.',
    ],
    tips: [
      'Seluruh arsip Dossier yang telah melewati proses anonimisasi oleh Divisi Klinik Hukum dapat ditinjau melalui menu "Arsip Dossier".',
    ],
  },

  SUPER_ADMIN: {
    roleLabel: 'Super Admin / Administrator Sistem',
    dasarAturan: 'Tata Kelola Pengelolaan Akun & Keamanan Sistem LKBH STHM',
    summary:
      'Pengelola utama akun pengguna, penetapan jabatan resmi setiap personel LKBH STHM, serta pemeliharaan kelancaran administrasi sistem.',
    hak: [
      'Membuat akun baru serta menetapkan atau memperbarui peran dan jabatan resmi seluruh pengguna (hanya Super Admin yang berwenang mengubah jabatan resmi pengguna).',
      'Mengakses seluruh menu pengelolaan sistem, pengguna, perkara, konten halaman utama, dan arsip Dossier guna memastikan operasional berjalan lancar.',
      'Menonaktifkan atau menyesuaikan akses akun apabila terjadi mutasi dinas, alih tugas, atau pengakhiran masa kepengurusan berdasarkan SK Ketua STHM.',
    ],
    kewajiban: [
      'Memastikan penugasan hak akses dan jabatan di sistem sesuai dengan Surat Keputusan (SK) resmi susunan pengurus LKBH STHM.',
      'Menjaga keamanan kredensial, integritas data, serta kerahasiaan informasi Klien dan lembaga.',
      'Memastikan pembaruan konten halaman depan dan direktori profil Petugas sesuai kondisi organisasi terkini.',
    ],
    steps: [
      'Gunakan menu "Kelola Pengguna" untuk menambah akun baru atau mengubah jabatan resmi personel.',
      'Gunakan menu "Kelola Petugas" untuk memperbarui direktori Petugas Litigasi dan Non-Litigasi serta halaman publik melalui "Konten Landing Page".',
      'Pantau "Semua Kasus", "Jadwal Gelar Kasus & LO", "Laporan Keuangan", dan "Arsip Dossier" apabila diperlukan dukungan administrasi.',
    ],
    tips: [
      'Jabatan resmi pengguna bersifat tetap dan hanya dapat diubah oleh Super Admin sesuai susunan organisasi resmi LKBH STHM.',
    ],
  },
};

export function getRoleUserGuide(role) {
  return ROLE_USER_GUIDES[role] || ROLE_USER_GUIDES.CUSTOMER;
}
