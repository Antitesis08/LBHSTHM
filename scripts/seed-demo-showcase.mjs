import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const DEMO_PREFIX = 'DEMO-2026-';
const isCleanMode = process.argv.includes('--clean');

async function cleanDemoData() {
  console.log('Membersihkan data showcase DEMO...');
  const demoCases = await prisma.case.findMany({
    where: { code: { startsWith: DEMO_PREFIX } },
    select: { id: true },
  });
  const demoCaseIds = demoCases.map((c) => c.id);

  if (demoCaseIds.length > 0) {
    await prisma.document.deleteMany({ where: { caseId: { in: demoCaseIds } } });
    await prisma.message.deleteMany({ where: { caseId: { in: demoCaseIds } } });
    await prisma.schedule.deleteMany({ where: { caseId: { in: demoCaseIds } } });
    await prisma.caseHearing.deleteMany({ where: { caseId: { in: demoCaseIds } } });
    await prisma.caseExpense.deleteMany({ where: { caseId: { in: demoCaseIds } } });
    await prisma.clientRating.deleteMany({ where: { caseId: { in: demoCaseIds } } });
    await prisma.clinicDraft.deleteMany({ where: { caseId: { in: demoCaseIds } } });
    await prisma.clinicLppmReport.deleteMany({ where: { caseId: { in: demoCaseIds } } });
    await prisma.caseAdvocate.deleteMany({ where: { caseId: { in: demoCaseIds } } });
    await prisma.casePractitioner.deleteMany({ where: { caseId: { in: demoCaseIds } } });
    await prisma.case.deleteMany({ where: { id: { in: demoCaseIds } } });
  }

  await prisma.financialRecord.deleteMany({ where: { description: { startsWith: '[DEMO]' } } });
  await prisma.auditReport.deleteMany({ where: { title: { startsWith: '[DEMO]' } } });
  await prisma.clinicStreetLaw.deleteMany({ where: { title: { startsWith: '[DEMO]' } } });
  await prisma.clinicPractitioner.deleteMany({ where: { nim: { startsWith: 'DEMO-NIM-' } } });

  console.log('Selesai membersihkan data DEMO.');
}

async function main() {
  if (isCleanMode) {
    await cleanDemoData();
    return;
  }

  // Bersihkan dulu data DEMO lama agar idempotent & tidak duplikat
  await cleanDemoData();

  // Ambil akun real yang sudah ada di database
  const customers = await prisma.user.findMany({
    where: { role: 'CUSTOMER', isActive: true },
    orderBy: { createdAt: 'asc' },
  });
  const consultants = await prisma.consultantProfile.findMany({
    include: { user: true },
    orderBy: { id: 'asc' },
  });
  const sekretaris = await prisma.user.findFirst({ where: { role: 'SEKRETARIS', isActive: true } });
  const kepala = await prisma.user.findFirst({ where: { role: 'KEPALA_LKBH', isActive: true } });
  const bendahara = await prisma.user.findFirst({ where: { role: 'BENDAHARA', isActive: true } });
  const klinik = await prisma.user.findFirst({ where: { role: 'DIVISI_KLINIK_HUKUM', isActive: true } });
  const pengawas = await prisma.user.findFirst({ where: { role: 'PENGAWAS', isActive: true } });
  const penasihat = await prisma.user.findFirst({ where: { role: 'PENASIHAT', isActive: true } });

  const client = customers[0];
  if (!client) {
    throw new Error('Tidak ditemukan akun CUSTOMER di database. Jalankan seed user terlebih dahulu.');
  }

  const litConsultant =
    consultants.find((c) => c.division === 'LITIGASI') || consultants[0] || null;
  const nonLitConsultant =
    consultants.find((c) => c.division === 'NON_LITIGASI') || consultants[0] || null;

  const fallbackUploaderId = sekretaris?.id || kepala?.id || client.id;
  const now = new Date();
  const daysAgo = (d) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const daysFromNow = (d) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  // 1. Praktikan Klinik Hukum
  const prac1 = await prisma.clinicPractitioner.create({
    data: {
      name: 'Bima Pratama Putra',
      nim: 'DEMO-NIM-202301',
      angkatan: '2023',
      email: 'bima.praktikan@sthm.ac.id',
      phone: '081211112222',
      selectionStatus: 'AKTIF',
      certificateNumber: 'SERT/KLN/STHM/2026/014',
      briefingDate: daysAgo(30),
      ethicsSignedAt: daysAgo(28),
      ethicsNote: 'Telah menandatangani Pakta Integritas & Kerahasiaan Klien.',
    },
  });

  const prac2 = await prisma.clinicPractitioner.create({
    data: {
      name: 'Nadia Kusuma Wardani',
      nim: 'DEMO-NIM-202302',
      angkatan: '2023',
      email: 'nadia.praktikan@sthm.ac.id',
      phone: '081233334444',
      selectionStatus: 'LULUS_SELEKSI',
      briefingDate: daysAgo(12),
    },
  });

  // 2. Buat 8 Kasus Showcase yang mencakup SEMUA status & SEMUA role
  const casesSpec = [
    {
      code: 'DEMO-2026-001',
      title: 'Permohonan Pendampingan Sengketa PHK Sepihak Karyawan Pabrik',
      description:
        'Pemohon bekerja selama 6 tahun di sebuah perusahaan garmen di Jakarta Timur dan diberhentikan secara sepihak tanpa surat peringatan serta tanpa pembayaran pesangon sesuai ketentuan ketenagakerjaan. Pemohon memohon pendampingan mediasi bipartit maupun tripartit di Disnaker.',
      status: 'DIAJUKAN',
      serviceType: 'PRO_BONO',
      isProBono: true,
      createdAt: daysAgo(1),
    },
    {
      code: 'DEMO-2026-002',
      title: 'Permohonan Bantuan Hukum Sengketa Batas Tanah Waris Keluarga',
      description:
        'Terjadi perselisihan batas tanah warisan peninggalan orang tua seluas 180 meter persegi di Kelurahan Cipayung. Sebagian lahan dipagari oleh pihak kerabat tanpa persetujuan ahli waris lainnya. Pemohon membutuhkan telaah yuridis dan mediasi keluarga.',
      status: 'MENUNGGU_DOKUMEN',
      serviceType: 'PRO_BONO',
      isProBono: true,
      rejectionReason:
        '[REVISI_BERKAS:SKTM / Bukti Tidak Mampu,Formulir Bantuan Hukum] Foto SKTM terlihat buram pada bagian tanda tangan Lurah dan Formulir Bantuan Hukum belum ditandatangani pemohon. Mohon unggah ulang dalam format PDF yang jelas.',
      createdAt: daysAgo(3),
    },
    {
      code: 'DEMO-2026-003',
      title: 'Telaah Hukum Dugaan Penipuan Jual Beli Rumah Kavling Syariah',
      description:
        'Pemohon telah menyetorkan uang muka pembelian rumah kavling sebesar Rp 45.000.000 sejak tahun 2024 namun hingga kini pembangunan tidak berjalan dan pengembang sulit dihubungi. Rapat Gelar Kasus telah menyetujui kelayakan bantuan hukum Pro Bono.',
      status: 'DIVERIFIKASI',
      serviceType: 'PRO_BONO',
      caseCategory: 'LITIGASI',
      lawField: 'PIDANA',
      isProBono: true,
      registrationNumber: 'REG/003/LKBH-STHM/IV/2026',
      bagkNumber: 'BAGK/003/LKBH-STHM/IV/2026',
      bagkNotes:
        'Hasil Gelar Kasus menyatakan perkara layak diterima sebagai layanan Pro Bono jalur Litigasi Pidana. Siap diterbitkan SPRIN oleh Kepala LKBH.',
      invitationNumber: 'UND/003/LKBH-STHM/IV/2026',
      invitationDresscode: 'PDH / Pakaian Rapi Institusi',
      conflictOfInterestCheck: true,
      createdAt: daysAgo(6),
    },
    {
      code: 'DEMO-2026-004',
      title: 'Pendampingan Pemeriksaan Saksi Kasus Pencemaran Nama Baik Media Sosial',
      description:
        'Pemohon menerima panggilan klarifikasi sebagai terlapor atas unggahan keluhan layanan di grup warga. Kepala LKBH telah menerbitkan SPRIN penugasan kepada Advokat Litigasi untuk mendampingi pemeriksaan awal dan penyusunan klarifikasi.',
      status: 'DITUGASKAN',
      serviceType: 'PRO_BONO',
      caseCategory: 'LITIGASI',
      lawField: 'PIDANA',
      isProBono: true,
      consultantId: litConsultant?.id || null,
      sprinNumber: 'SPRIN/019/IV/2026/LKBH-STHM',
      registrationNumber: 'REG/004/LKBH-STHM/IV/2026',
      bagkNumber: 'BAGK/004/LKBH-STHM/IV/2026',
      litigationStage: 'Penyidikan / Pendampingan BAP',
      conflictOfInterestCheck: true,
      createdAt: daysAgo(9),
    },
    {
      code: 'DEMO-2026-005',
      title: 'Gugatan Wanprestasi Perjanjian Sewa Ruko Usaha Kecil',
      description:
        'Pemilik ruko secara sepihak memutus perjanjian sewa di tengah masa kontrak 2 tahun yang sudah dibayar lunas oleh pemohon dan menahan peralatan usaha. Saat ini perkara sedang berjalan pada tahap persidangan Perdata di Pengadilan Negeri Jakarta Timur.',
      status: 'PROSES',
      serviceType: 'PRO_BONO',
      caseCategory: 'LITIGASI',
      lawField: 'PERDATA',
      isProBono: true,
      consultantId: litConsultant?.id || null,
      assignedPractitionerId: prac1.id,
      sprinNumber: 'SPRIN/014/III/2026/LKBH-STHM',
      registrationNumber: 'REG/005/LKBH-STHM/III/2026',
      bagkNumber: 'BAGK/005/LKBH-STHM/III/2026',
      litigationStage: 'Pembuktian Surat & Saksi',
      consultationNotes:
        'Berdasarkan telaah perjanjian sewa tertanggal 10 Januari 2025, tindakan pemutusan sepihak oleh tergugat memenuhi unsur wanprestasi sesuai Pasal 1243 KUHPerdata. Klien diminta menyiapkan bukti transfer lunas dan menghadirkan dua orang saksi yang menyaksikan penutupan ruko pada sidang pembuktian berikutnya.',
      conflictOfInterestCheck: true,
      createdAt: daysAgo(21),
    },
    {
      code: 'DEMO-2026-006',
      title: 'Mediasi Penyelesaian Utang Piutang Koperasi Warga',
      description:
        'Pemohon mengalami kendala pelunasan pinjaman modal usaha akibat musibah kesehatan keluarga dan memohon pendampingan negosiasi restrukturisasi cicilan. Proses mediasi non-litigasi telah mencapai kesepakatan tertulis dan berkas hasil akhir diajukan untuk anonimisasi Klinik Hukum serta ACC Sekretaris.',
      status: 'MENUNGGU_VERIFIKASI_SEKRETARIS',
      serviceType: 'PRO_BONO',
      caseCategory: 'NON_LITIGASI',
      lawField: 'PERDATA',
      isProBono: true,
      consultantId: nonLitConsultant?.id || null,
      assignedPractitionerId: prac2.id,
      sprinNumber: 'SPRIN/011/III/2026/LKBH-STHM',
      registrationNumber: 'REG/006/LKBH-STHM/III/2026',
      bagkNumber: 'BAGK/006/LKBH-STHM/III/2026',
      litigationStage: 'Kesepakatan / Selesai',
      consultationNotes:
        'Mediasi dua tahap bersama pengurus koperasi menghasilkan kesepakatan penjadwalan ulang cicilan selama 18 bulan tanpa denda keterlambatan.',
      closingNotes:
        'Berita Acara Kesepakatan Mediasi telah ditandatangani kedua belah pihak. Seluruh berkas penanganan lengkap dan siap diverifikasi.',
      closingDocName: '[Dokumen Hasil] Berita Acara Kesepakatan Mediasi.pdf',
      closingDocUrl: '/templates/Template_Berita_Acara_Mediasi_LKBH_STHM.docx',
      closingSubmittedAt: daysAgo(1),
      conflictOfInterestCheck: true,
      createdAt: daysAgo(28),
    },
    {
      code: 'DEMO-2026-007',
      title: 'Penyelesaian Hak Asuh & Nafkah Anak Pasca Perceraian',
      description:
        'Pemohon meminta pendampingan hukum terkait penetapan hak asuh dan kewajiban nafkah anak di Pengadilan Agama Jakarta Timur. Seluruh rangkaian persidangan telah berkekuatan hukum tetap, berkas sudah dianonimisasi, Dossier resmi diterbitkan, dan klien telah memberikan penilaian kepuasan.',
      status: 'SELESAI',
      serviceType: 'PRO_BONO',
      caseCategory: 'LITIGASI',
      lawField: 'PERDATA',
      isProBono: true,
      consultantId: litConsultant?.id || null,
      assignedPractitionerId: prac1.id,
      sprinNumber: 'SPRIN/005/II/2026/LKBH-STHM',
      registrationNumber: 'REG/007/LKBH-STHM/II/2026',
      bagkNumber: 'BAGK/007/LKBH-STHM/II/2026',
      dossierNumber: 'DOS/007/LKBH-STHM/III/2026',
      isArchived: true,
      archivedAt: daysAgo(5),
      litigationStage: 'Putusan Berkekuatan Hukum Tetap',
      consultationNotes:
        'Permohonan hak asuh anak dikabulkan seluruhnya oleh Majelis Hakim Pengadilan Agama Jakarta Timur disertai penetapan nafkah bulanan.',
      closingNotes: 'Salinan putusan resmi telah diserahkan kepada klien dan arsip Dossier selesai.',
      closingDocName: '[Dokumen Hasil] Salinan Putusan & Laporan Akhir.pdf',
      closingDocUrl: '/templates/Template_Legal_Opinion_Perkara_LKBH_STHM.docx',
      closingSubmittedAt: daysAgo(8),
      closingApprovedAt: daysAgo(5),
      closingApprovedById: sekretaris?.id || kepala?.id || null,
      conflictOfInterestCheck: true,
      createdAt: daysAgo(45),
    },
    {
      code: 'DEMO-2026-008',
      title: 'Somasi & Mediasi Pengembalian Ijazah Asli Mantan Pekerja',
      description:
        'Mantan perusahaan menahan ijazah asli pemohon setelah pengunduran diri sesuai prosedur. Melalui dua kali somasi resmi dan mediasi oleh Petugas LKBH STHM, ijazah asli berhasil dikembalikan kepada pemohon. Perkara selesai dan siap diberi rating kepuasan oleh klien.',
      status: 'SELESAI',
      serviceType: 'PRO_BONO',
      caseCategory: 'NON_LITIGASI',
      lawField: 'PERDATA',
      isProBono: true,
      consultantId: nonLitConsultant?.id || null,
      sprinNumber: 'SPRIN/008/III/2026/LKBH-STHM',
      registrationNumber: 'REG/008/LKBH-STHM/III/2026',
      bagkNumber: 'BAGK/008/LKBH-STHM/III/2026',
      dossierNumber: 'DOS/008/LKBH-STHM/IV/2026',
      isArchived: true,
      archivedAt: daysAgo(2),
      litigationStage: 'Kesepakatan / Selesai',
      consultationNotes:
        'Somasi resmi LKBH STHM ditanggapi positif oleh HRD perusahaan dan ijazah diserahkan melalui berita acara serah terima.',
      closingNotes: 'Ijazah asli telah diterima kembali oleh pemohon. Perkara dinyatakan tuntas.',
      closingDocName: '[Dokumen Hasil] Berita Acara Serah Terima Ijazah.pdf',
      closingDocUrl: '/templates/Template_Somasi_LKBH_STHM.docx',
      closingSubmittedAt: daysAgo(4),
      closingApprovedAt: daysAgo(2),
      closingApprovedById: sekretaris?.id || kepala?.id || null,
      conflictOfInterestCheck: true,
      createdAt: daysAgo(32),
    },
  ];

  const createdCases = {};
  for (const spec of casesSpec) {
    const created = await prisma.case.create({
      data: {
        ...spec,
        clientId: client.id,
      },
    });
    createdCases[spec.code] = created;

    // Dokumen dasar pemohon untuk setiap perkara
    await prisma.document.createMany({
      data: [
        {
          caseId: created.id,
          uploaderId: client.id,
          fileUrl: '/templates/Template_Formulir_Bantuan_Hukum_LKBH_STHM.docx',
          fileName: `[Formulir Bantuan Hukum] ${spec.code}.pdf`,
          fileType: 'application/pdf',
          source: 'CLIENT',
        },
        {
          caseId: created.id,
          uploaderId: client.id,
          fileUrl: '/templates/Template_Formulir_Bantuan_Hukum_LKBH_STHM.docx',
          fileName: `[KTP] Pemohon_${spec.code}.pdf`,
          fileType: 'application/pdf',
          source: 'CLIENT',
        },
        {
          caseId: created.id,
          uploaderId: client.id,
          fileUrl: '/templates/Template_Formulir_Bantuan_Hukum_LKBH_STHM.docx',
          fileName: `[SKTM] Kelurahan_${spec.code}.pdf`,
          fileType: 'application/pdf',
          source: 'CLIENT',
        },
      ],
    });

    // Tambahkan CaseAdvocate jika ada consultantId
    if (spec.consultantId) {
      await prisma.caseAdvocate.create({
        data: { caseId: created.id, consultantId: spec.consultantId },
      });
    }
    if (spec.assignedPractitionerId) {
      await prisma.casePractitioner.create({
        data: { caseId: created.id, practitionerId: spec.assignedPractitionerId },
      });
    }
  }

  // Legal Opinion untuk perkara yang sudah lolos Gelar Kasus (003 - 008)
  for (const code of ['DEMO-2026-003', 'DEMO-2026-004', 'DEMO-2026-005', 'DEMO-2026-006', 'DEMO-2026-007', 'DEMO-2026-008']) {
    await prisma.document.create({
      data: {
        caseId: createdCases[code].id,
        uploaderId: fallbackUploaderId,
        fileUrl: '/templates/Template_Legal_Opinion_Perkara_LKBH_STHM.docx',
        fileName: `[Legal Opinion] Gelar Kasus ${code}.pdf`,
        fileType: 'application/pdf',
        source: 'CONSULTANT_GENERATED',
        isGenerated: true,
      },
    });
  }

  // SKK & Agenda Sidang & Chat untuk DEMO-2026-005 (PROSES Litigasi Perdata)
  const case005 = createdCases['DEMO-2026-005'];
  await prisma.document.create({
    data: {
      caseId: case005.id,
      uploaderId: litConsultant?.userId || fallbackUploaderId,
      fileUrl: '/templates/Template_Surat_Kuasa_Khusus_Perdata_LKBH_STHM.docx',
      fileName: `[Surat Kuasa Khusus] SKK_${case005.code}.pdf`,
      fileType: 'application/pdf',
      source: 'CONSULTANT_GENERATED',
    },
  });

  await prisma.caseHearing.createMany({
    data: [
      {
        caseId: case005.id,
        date: daysAgo(12),
        title: 'Sidang I — Pemeriksaan Legalitas & Mediasi',
        courtLevel: 'TINGKAT_PERTAMA',
        caseTrack: 'PERDATA',
        stage: 'Mediasi Pengadilan',
        location: 'Pengadilan Negeri Jakarta Timur, Ruang Sidang 2',
        notes: 'Kedua pihak hadir. Hakim Mediator memberikan kesempatan mediasi 14 hari namun belum tercapai kesepakatan.',
      },
      {
        caseId: case005.id,
        date: daysAgo(4),
        title: 'Sidang II — Pembacaan Gugatan & Jawaban Tergugat',
        courtLevel: 'TINGKAT_PERTAMA',
        caseTrack: 'PERDATA',
        stage: 'Jawab-Jinawab',
        location: 'Pengadilan Negeri Jakarta Timur, Ruang Sidang 2',
        notes: 'Gugatan dibacakan dan jawaban tergugat telah diterima untuk ditanggapi dalam Replik.',
      },
      {
        caseId: case005.id,
        date: daysFromNow(5),
        title: 'Sidang III — Pembuktian Surat & Pemeriksaan Saksi',
        courtLevel: 'TINGKAT_PERTAMA',
        caseTrack: 'PERDATA',
        stage: 'Pembuktian',
        location: 'Pengadilan Negeri Jakarta Timur, Ruang Sidang 2',
        notes: 'Agenda penyerahan bukti transfer lunas asli dan pemeriksaan 2 orang saksi pemohon.',
      },
    ],
  });

  if (litConsultant) {
    await prisma.message.createMany({
      data: [
        {
          caseId: case005.id,
          senderId: litConsultant.userId,
          content: 'Selamat pagi Bapak/Ibu, Surat Kuasa Khusus sudah kami unggah dan sidang pembuktian dijadwalkan 5 hari lagi. Mohon siapkan kuitansi asli ya.',
          createdAt: daysAgo(2),
        },
        {
          caseId: case005.id,
          senderId: client.id,
          content: 'Baik Pak, kuitansi asli dan fotokopi KTP dua saksi sudah saya siapkan. Terima kasih banyak atas bantuannya.',
          createdAt: daysAgo(1),
        },
      ],
    });
  }

  // ClientRating 5 bintang untuk DEMO-2026-007 (SELESAI + Rated)
  await prisma.clientRating.create({
    data: {
      caseId: createdCases['DEMO-2026-007'].id,
      clientId: client.id,
      rating: 5,
      comment: 'Pelayanan LKBH STHM sangat ramah, transparan, dan benar-benar membantu tanpa dipungut biaya sedikit pun.',
    },
  });

  // Dokumen Anonim untuk DEMO-2026-007 (SELESAI & Diarsipkan)
  await prisma.document.create({
    data: {
      caseId: createdCases['DEMO-2026-007'].id,
      uploaderId: klinik?.id || fallbackUploaderId,
      fileUrl: '/templates/Template_Legal_Opinion_Perkara_LKBH_STHM.docx',
      fileName: `[ANONIM] Dossier_Perkara_DEMO-2026-007.pdf`,
      fileType: 'application/pdf',
      source: 'CONSULTANT_GENERATED',
      isAnonymized: true,
      isArchived: true,
    },
  });

  // 3. Data Bendahara (CaseExpense & FinancialRecord)
  const recorderId = bendahara?.id || fallbackUploaderId;
  await prisma.caseExpense.createMany({
    data: [
      {
        caseId: case005.id,
        amount: 350000,
        category: 'Transportasi Sidang',
        description: 'Transportasi & operasional pendampingan sidang PN Jakarta Timur',
        createdById: recorderId,
      },
      {
        caseId: createdCases['DEMO-2026-007'].id,
        amount: 175000,
        category: 'Pemberkasan & Fotokopi',
        description: 'Penggandaan bundel bukti surat dan materai legalisir',
        createdById: recorderId,
      },
    ],
  });

  await prisma.financialRecord.createMany({
    data: [
      {
        type: 'INCOME',
        category: 'Dana Operasional Institusi',
        amount: 15000000,
        description: '[DEMO] Alokasi Dana Operasional Bantuan Hukum Pro Bono Triwulan II',
        date: daysAgo(25),
        recordedBy: bendahara?.name || 'Bendahara LKBH STHM',
      },
      {
        type: 'EXPENSE',
        category: 'Operasional Sidang',
        amount: 350000,
        description: '[DEMO] Biaya transportasi sidang PN Jakarta Timur (DEMO-2026-005)',
        date: daysAgo(12),
        recordedBy: bendahara?.name || 'Bendahara LKBH STHM',
      },
      {
        type: 'EXPENSE',
        category: 'ATK & Pemberkasan',
        amount: 620000,
        description: '[DEMO] Pembelian kertas F4, map Dossier, dan materai pemberkasan',
        date: daysAgo(7),
        recordedBy: bendahara?.name || 'Bendahara LKBH STHM',
      },
      {
        type: 'EXPENSE',
        category: 'Gelar Kasus',
        amount: 480000,
        description: '[DEMO] Konsumsi rapat Gelar Kasus rutin bulanan tim LKBH STHM',
        date: daysAgo(3),
        recordedBy: bendahara?.name || 'Bendahara LKBH STHM',
      },
    ],
  });

  // 4. Data Klinik Hukum (Draft, Street Law, LPPM Report)
  const klinikUserId = klinik?.id || fallbackUploaderId;
  await prisma.clinicDraft.createMany({
    data: [
      {
        caseId: case005.id,
        authorId: klinikUserId,
        authorName: prac1.name,
        draftType: 'GUGATAN_PERDATA',
        title: 'Draft Replik & Daftar Bukti Surat Wanprestasi Sewa Ruko',
        content: 'Draft tanggapan replik terhadap jawaban tergugat beserta matriks pembuktian surat P-1 sampai P-6.',
        status: 'MENUNGGU_EVALUASI',
      },
      {
        caseId: createdCases['DEMO-2026-006'].id,
        authorId: klinikUserId,
        authorName: prac2.name,
        draftType: 'LEGAL_MEMO',
        title: 'Memo Hukum Skema Restrukturisasi Cicilan Koperasi Warga',
        content: 'Analisis klausul restrukturisasi utang tanpa denda berbasis itikad baik dan asas kekeluargaan.',
        status: 'DISETUJUI',
        evaluatorName: litConsultant?.user?.name || 'Dosen Pembimbing LKBH',
        evaluationNotes: 'Struktur analisis sangat baik dan siap dipakai sebagai acuan mediasi.',
      },
    ],
  });

  await prisma.clinicStreetLaw.create({
    data: {
      title: '[DEMO] Penyuluhan Hukum Perlindungan Pekerja & Akses Bantuan Hukum Pro Bono',
      targetCommunity: 'Warga & Pekerja Informal Kelurahan Matraman',
      location: 'Aula Kantor Kelurahan Matraman, Jakarta Timur',
      eventDate: daysAgo(10),
      participantCount: 68,
      intakeCount: 4,
      moduleTitle: 'Modul Hak Pekerja & Prosedur Bantuan Hukum Gratis LKBH STHM',
      summary: 'Kegiatan edukasi hukum berjalan interaktif dengan sesi konsultasi cepat bagi 4 warga yang mengajukan permohonan bantuan hukum.',
      createdById: klinikUserId,
    },
  });

  await prisma.clinicLppmReport.create({
    data: {
      caseId: createdCases['DEMO-2026-007'].id,
      anonymizedCode: 'ANON-STHM-2026-007',
      caseCategory: 'Hukum Keluarga & Perlindungan Anak',
      researchSummary: 'Kajian efektivitas pendampingan Pro Bono dalam pemenuhan hak nafkah anak pasca perceraian pada masyarakat berpenghasilan rendah di Jakarta Timur.',
      policyBriefTitle: 'Penguatan Mekanisme Eksekusi Nafkah Anak bagi Penerima Bantuan Hukum',
      policyBriefDraft: 'Rekomendasi integrasi layanan informasi putusan Pengadilan Agama dengan pendampingan pasca-putusan oleh LKBH kampus.',
      syncStatus: 'TERKIRIM_LPPM',
      syncedAt: daysAgo(3),
      createdById: klinikUserId,
    },
  });

  // 5. Data Pengawas, Penasihat & Pembina (AuditReport)
  if (pengawas) {
    await prisma.auditReport.create({
      data: {
        title: '[DEMO] Laporan Pengawasan Mutu Layanan & Kepatuhan SOP Triwulan II 2026',
        notes: 'Seluruh berkas pengajuan telah melalui validasi Sekretaris, Gelar Kasus, dan penugasan SPRIN tepat waktu. Rekomendasi: percepat sosialisasi fitur pengisian rating setelah perkara selesai.',
        fileUrl: '/templates/Template_Legal_Opinion_Perkara_LKBH_STHM.docx',
        fileName: 'Laporan_Pengawasan_Mutu_Triwulan_II_2026.pdf',
        fileType: 'application/pdf',
        senderId: pengawas.id,
        sentToPembina: true,
        sentToKepala: true,
        targetRole: 'PEMBINA',
      },
    });
  }

  if (penasihat) {
    await prisma.auditReport.create({
      data: {
        title: '[DEMO] Masukan Pendapat Hukum Strategis Perkara Sengketa Ketenagakerjaan & Waris',
        notes: 'Disarankan memperkuat pendekatan mediasi non-litigasi terlebih dahulu pada sengketa waris keluarga sebelum menempuh gugatan di pengadilan agar penyelesaian lebih cepat dan harmonis.',
        senderId: penasihat.id,
        sentToPembina: false,
        sentToKepala: true,
        targetRole: 'KEPALA_LKBH',
      },
    });
  }

  console.log('Berhasil membuat 8 kasus DEMO (DEMO-2026-001 s.d. DEMO-2026-008) + data lengkap seluruh role!');
  console.log(`Pemohon yang digunakan: ${client.name} (${client.email})`);
}

main()
  .catch((e) => {
    console.error('Gagal seeding data DEMO:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
