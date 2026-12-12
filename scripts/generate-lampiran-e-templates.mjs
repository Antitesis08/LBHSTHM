import fs from 'fs';
import path from 'path';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  BorderStyle,
  Table,
  TableRow,
  TableCell,
  WidthType,
  TableLayoutType,
  VerticalMergeType,
  VerticalAlign,
  PageBreak,
} from 'docx';

const FONT = 'Times New Roman';

function kopSurat() {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 20 },
      children: [
        new TextRun({
          text: 'SEKOLAH TINGGI HUKUM MILITER (STHM) DITKUMAD',
          font: FONT,
          size: 24,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: 'LEMBAGA KONSULTASI DAN BANTUAN HUKUM (LKBH STHM)',
          font: FONT,
          size: 26,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      border: {
        bottom: { style: BorderStyle.DOUBLE, size: 12, color: '000000', space: 6 },
      },
      children: [
        new TextRun({
          text: 'Jl. Matraman Raya No. 126, Jakarta Timur  |  Semboyan: "Viyata Wira Casana"',
          font: FONT,
          size: 20,
          italics: true,
        }),
      ],
    }),
  ];
}

function line(text, opts = {}) {
  return new Paragraph({
    alignment: opts.align ?? AlignmentType.LEFT,
    spacing: { before: opts.before ?? 0, after: opts.after ?? 100, line: 276 },
    children: [
      new TextRun({
        text,
        font: FONT,
        size: opts.size ?? 24,
        bold: opts.bold ?? false,
        italics: opts.italics ?? false,
        underline: opts.underline ? {} : undefined,
      }),
    ],
  });
}

async function saveDoc(filename, children) {
  const outDir = path.join(process.cwd(), 'public', 'templates');
  fs.mkdirSync(outDir, { recursive: true });
  const doc = new Document({
    sections: [
      {
        properties: {
          page: { margin: { top: 1134, right: 1134, bottom: 1134, left: 1417 } },
        },
        children: [...kopSurat(), ...children],
      },
    ],
  });
  const buf = await Packer.toBuffer(doc);
  const fullPath = path.join(outDir, filename);
  fs.writeFileSync(fullPath, buf);
  console.log('Created:', fullPath, `(${buf.length} bytes)`);
}

// 1. Template Legal Opinion (LO) — Lampiran E
await saveDoc('Template_Legal_Opinion_LKBH_STHM.docx', [
  line('PENDAPAT HUKUM (LEGAL OPINION)', { align: AlignmentType.CENTER, bold: true, underline: true, size: 26, after: 40 }),
  line('Nomor: LO/......./LKBH-STHM/....../2026', { align: AlignmentType.CENTER, after: 200 }),
  line('I. IDENTITAS PEMOHON / KLIEN', { bold: true, before: 80 }),
  line('Nama Pemohon          : ................................................................'),
  line('Pekerjaan / Status    : ................................................................'),
  line('Alamat                : ................................................................'),
  line('Nomor Registrasi      : ................................................................'),
  line('II. POSISI KASUS / KRONOLOGI FAKTA HUKUM', { bold: true, before: 120 }),
  line('1. ............................................................................................................'),
  line('2. ............................................................................................................'),
  line('III. ISU HUKUM (LEGAL ISSUES)', { bold: true, before: 120 }),
  line('1. ............................................................................................................'),
  line('2. ............................................................................................................'),
  line('IV. DASAR HUKUM & PERATURAN PERUNDANG-UNDANGAN', { bold: true, before: 120 }),
  line('1. Undang-Undang Nomor 16 Tahun 2011 tentang Bantuan Hukum;'),
  line('2. Peraturan perundang-undangan terkait pokok perkara: ..................................................'),
  line('V. ANALISIS HUKUM', { bold: true, before: 120 }),
  line('................................................................................................................'),
  line('VI. KESIMPULAN & REKOMENDASI TINDAK LANJUT', { bold: true, before: 120 }),
  line('1. Kesimpulan: ...............................................................................................'),
  line('2. Rekomendasi Layanan (Konsultasi / Pendampingan Litigasi / Non-Litigasi / Rujukan): ....................'),
  line('Catatan Etika (AD/ART LKBH STHM): Layanan bantuan hukum LKBH STHM bersifat nirlaba (bebas biaya/Rp 0) dan tidak memberikan jaminan kepastian kemenangan perkara (No Lawyer Guarantee).', { italics: true, size: 20, before: 140 }),
  line('Jakarta, ........................ 2026', { align: AlignmentType.RIGHT, before: 240, after: 40 }),
  line('Mengetahui / Menyetujui,', { align: AlignmentType.RIGHT, after: 40 }),
  line('Kepala LKBH STHM / Ketua STHM,', { align: AlignmentType.RIGHT, bold: true, after: 480 }),
  line('(....................................................)', { align: AlignmentType.RIGHT, bold: true }),
  line('Pangkat / Korps / NRP / NIP', { align: AlignmentType.RIGHT }),
]);

// 2. Template Surat Perintah / Surat Tugas (SPRIN) — Lampiran E Formulir 5
await saveDoc('Template_Surat_Tugas_SPRIN_LKBH_STHM.docx', [
  line('SURAT PERINTAH / SURAT TUGAS', { align: AlignmentType.CENTER, bold: true, underline: true, size: 26, after: 40 }),
  line('Nomor: Sprin/Sgas/......./....../2026', { align: AlignmentType.CENTER, after: 200 }),
  line('Menimbang : Bahwa perlu segera mengeluarkan surat perintah/tugas untuk pelaksanaan bantuan hukum sesuai dasar di bawah ini.'),
  line('Dasar     :', { bold: true, before: 80, after: 40 }),
  line('1. Undang-Undang Republik Indonesia Nomor 16 Tahun 2011 tentang Bantuan Hukum;'),
  line('2. Undang-Undang Republik Indonesia Nomor 12 Tahun 2012 tentang Pendidikan Tinggi;'),
  line('3. Peraturan Pemerintah Republik Indonesia Nomor 42 Tahun 2013 tentang Syarat dan Tata Cara Pemberian Bantuan Hukum;'),
  line('4. Peraturan Kasad Nomor Perkasad/26/XII/2019 tentang Orgas Sekolah Tinggi Hukum Militer;'),
  line('5. Peraturan Kasad Nomor Perkasad/38/VIII/2025 tentang Statuta Sekolah Tinggi Hukum Militer;'),
  line('6. Berita Acara Gelar Kasus (BAGK) LKBH STHM Nomor: ........................ tanggal ........................;'),
  line('7. Surat Permohonan Bantuan Hukum a.n. ........................ tanggal ........................'),
  line('DIPERINTAHKAN / DITUGASKAN', { align: AlignmentType.CENTER, bold: true, before: 140, after: 120 }),
  line('Kepada    : Nama, Pangkat/Korps/NRP/NIP, dan Jabatan sebagaimana tercantum di bawah ini / pada lampiran surat perintah ini:'),
  line('            1. Nama: ........................  Jabatan: Advokat Publik / Petugas LKBH STHM'),
  line('            2. Nama: ........................  Jabatan: Paralegal / Praktikan Klinik Hukum STHM'),
  line('Untuk     :', { bold: true, before: 80, after: 40 }),
  line('1. Seterimanya surat perintah/tugas ini, di samping tugas dan jabatannya masing-masing, agar mewakili/mendampingi ........................ selaku (Penggugat / Tergugat / Tersangka / Pemohon) dalam perkara ........................ di ........................;'),
  line('2. Melaporkan pelaksanaan tugas ini secara berkala kepada Kepala LKBH STHM; dan'),
  line('3. Melaksanakan perintah/tugas ini dengan penuh rasa tanggung jawab serta menjunjung kode etik LKBH STHM (bebas biaya/Pro Bono).'),
  line('Selesai.', { before: 80 }),
  line('Dikeluarkan di : Jakarta', { align: AlignmentType.RIGHT, before: 200, after: 40 }),
  line('Pada tanggal   : ........................ 2026', { align: AlignmentType.RIGHT, after: 120 }),
  line('Kepala LKBH STHM / Ketua STHM,', { align: AlignmentType.RIGHT, bold: true, after: 480 }),
  line('(....................................................)', { align: AlignmentType.RIGHT, bold: true }),
  line('Tembusan:', { bold: true, before: 120, after: 40 }),
  line('1. Ketua Pembina LKBH STHM (Ketua STHM)'),
  line('2. Dewan Pengawas LKBH STHM'),
  line('3. Arsip Sekretariat LKBH STHM'),
]);

// 3. Template Surat Kuasa Khusus (SKK) Perdata — Lampiran E Formulir 6 & 7
await saveDoc('Template_Surat_Kuasa_Khusus_Perdata_LKBH_STHM.docx', [
  line('SURAT KUASA KHUSUS (PERDATA)', { align: AlignmentType.CENTER, bold: true, underline: true, size: 26, after: 180 }),
  line('Yang bertanda tangan di bawah ini:'),
  line('Nama                  : ................................................................'),
  line('Tempat / Tgl. Lahir   : ................................................................'),
  line('NIK / NRP             : ................................................................'),
  line('Pekerjaan             : ................................................................'),
  line('Alamat / Tempat Tinggal: ...............................................................'),
  line('Untuk selanjutnya disebut sebagai PEMBERI KUASA.', { bold: true, after: 120 }),
  line('Dalam hal ini memilih domisili hukum di kantor kuasanya sebagaimana tersebut di bawah ini, dengan ini memberikan kuasa kepada:'),
  line('1. ........................................ (Advokat Publik / Petugas LKBH STHM)'),
  line('2. ........................................ (Advokat Publik / Petugas LKBH STHM)'),
  line('Untuk selanjutnya disebut sebagai PENERIMA KUASA, berkantor di Lembaga Konsultasi dan Bantuan Hukum Sekolah Tinggi Hukum Militer (LKBH STHM), Jl. Matraman Raya No. 126, Jakarta Timur, baik bertindak bersama-sama maupun sendiri-sendiri.'),
  line('------------------------------------------- KHUSUS -------------------------------------------', { align: AlignmentType.CENTER, bold: true, before: 140, after: 140 }),
  line('Bertindak untuk dan atas nama serta mewakili PEMBERI KUASA selaku PENGGUGAT / TERGUGAT dalam perkara perdata Nomor: ........................ di Pengadilan Negeri / Agama / TUN ........................ terhadap ........................ sehubungan dengan permasalahan ................................................................'),
  line('Selanjutnya kepada para PENERIMA KUASA diberikan hak dan wewenang untuk mendaftarkan/menjawab gugatan, menghadap pejabat-pejabat berwenang, mengadakan perdamaian, menghadiri seluruh persidangan, mengajukan replik/duplik, mengajukan alat bukti surat, saksi maupun ahli, mengajukan gugatan rekonvensi, mengajukan kesimpulan, meminta penetapan/putusan, menyatakan banding atau kasasi, membuat serta menyerahkan memori/kontra memori banding/kasasi, serta melakukan segala upaya hukum lain yang diperkenankan oleh undang-undang demi kepentingan PEMBERI KUASA.'),
  line('Demikian Surat Kuasa Khusus ini diberikan dengan hak substitusi baik sebagian maupun seluruhnya. Layanan bantuan hukum LKBH STHM diberikan secara nirlaba (Rp 0) dan tanpa jaminan kemenangan perkara (No Lawyer Guarantee).', { after: 200 }),
  line('Jakarta, ........................ 2026', { align: AlignmentType.RIGHT, after: 120 }),
  line('Penerima Kuasa,                                                 Pemberi Kuasa,'),
  line('1. .................................                            [Materai Rp 10.000]', { before: 160 }),
  line('2. .................................                            (.................................)', { before: 160 }),
]);

// 4. Template Surat Kuasa Khusus (SKK) Pidana — Lampiran E Pidana Formulir 4
await saveDoc('Template_Surat_Kuasa_Khusus_Pidana_LKBH_STHM.docx', [
  line('SURAT KUASA KHUSUS (PIDANA / MILITER)', { align: AlignmentType.CENTER, bold: true, underline: true, size: 26, after: 180 }),
  line('Yang bertanda tangan di bawah ini:'),
  line('Nama                  : ................................................................'),
  line('Tempat / Tgl. Lahir   : ................................................................'),
  line('NIK / Pangkat / NRP   : ................................................................'),
  line('Pekerjaan / Kesatuan  : ................................................................'),
  line('Alamat                : ................................................................'),
  line('Untuk selanjutnya disebut sebagai PEMBERI KUASA.', { bold: true, after: 120 }),
  line('Dengan ini memberikan kuasa kepada Tim Advokat Publik / Personel Hukum LKBH STHM:'),
  line('1. ........................................ (Advokat Publik / Petugas LKBH STHM)'),
  line('2. ........................................ (Advokat Publik / Petugas LKBH STHM)'),
  line('Untuk selanjutnya disebut sebagai PENERIMA KUASA, berkantor di LKBH STHM, Jl. Matraman Raya No. 126, Jakarta Timur, bertindak baik secara bersama-sama maupun sendiri-sendiri.'),
  line('------------------------------------------- KHUSUS -------------------------------------------', { align: AlignmentType.CENTER, bold: true, before: 140, after: 140 }),
  line('Untuk mendampingi, membela, serta melindungi hak-hak hukum PEMBERI KUASA selaku (Saksi / Korban / Tersangka / Terdakwa) dalam perkara pidana / pidana militer dugaan tindak pidana Pasal ........................ pada tingkat penyidikan (Kepolisian / Kejaksaan / Penyidik Pom) maupun persidangan di Pengadilan Negeri / Pengadilan Militer ........................'),
  line('Selanjutnya kepada para PENERIMA KUASA diberikan hak dan wewenang penuh untuk mendampingi pemeriksaan, mengajukan eksepsi/keberatan, mengajukan pembelaan (pledoi), menghadirkan saksi/ahli yang meringankan, mengajukan penangguhan penahanan, mengajukan upaya hukum banding/kasasi/peninjauan kembali, serta segala tindakan hukum yang sah menurut KUHAP dan peraturan perundang-undangan yang berlaku.'),
  line('Demikian Surat Kuasa Khusus ini dibuat dengan sebenarnya, diberikan tanpa pungutan biaya jasa hukum (Rp 0) dan tanpa jaminan kemenangan perkara (No Lawyer Guarantee).', { after: 200 }),
  line('Jakarta, ........................ 2026', { align: AlignmentType.RIGHT, after: 120 }),
  line('Penerima Kuasa,                                                 Pemberi Kuasa,'),
  line('1. .................................                            [Materai Rp 10.000]', { before: 160 }),
  line('2. .................................                            (.................................)', { before: 160 }),
]);

// 5. Template Formulir 1 — FORMULIR BANTUAN HUKUM (Persis Lampiran E Bagian Perdata)
const ARIAL = 'Arial';
const formBorder = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const formTableBorders = {
  top: formBorder,
  bottom: formBorder,
  left: formBorder,
  right: formBorder,
  insideHorizontal: formBorder,
  insideVertical: formBorder,
};

function fText(text, opts = {}) {
  return new Paragraph({
    alignment: opts.align ?? AlignmentType.LEFT,
    spacing: { before: opts.before ?? 40, after: opts.after ?? 40, line: 260 },
    children: [
      new TextRun({
        text,
        font: ARIAL,
        size: opts.size ?? 24, // 12pt Arial sesuai Lampiran E
        bold: opts.bold ?? false,
        italics: opts.italics ?? false,
        underline: opts.underline ? {} : undefined,
      }),
    ],
  });
}

function fCell(content, widthDxa, opts = {}) {
  const children = Array.isArray(content) ? content : [fText(content, opts.textOpts || {})];
  return new TableCell({
    width: { size: widthDxa, type: WidthType.DXA },
    verticalMerge: opts.vMerge,
    verticalAlign: opts.vAlign ?? VerticalAlign.CENTER,
    margins: { top: 80, bottom: 80, left: 110, right: 110 },
    children,
  });
}

const identitasFields = [
  { label: 'Nama', val: '' },
  { label: 'Umur', val: '' },
  { label: 'Jenis Kelamin', val: '\u2610 Pria           \u2610 Wanita' },
  { label: 'Pekerjaan', val: '' },
  { label: 'Alamat', val: '', extraLines: 1 },
  { label: 'No. Telepon/HP', val: '' },
];

const kasusOptions = [
  'Kasus Pidana Umum',
  'Kasus Pidana Militer',
  'Kasus Korban KDRT',
  'Kasus Anak Berhadapan Dengan Hukum',
  'Kasus Sengketa Tanah',
  'Kasus Hutang Piutang',
  'Kasus Wanprestasi',
  'Kasus Keluarga (Cerai, Waris, Hak Asuh)',
  'Kasus Ketenagakerjaan',
  'Kasus Perlindungan Konsumen',
  'Dan Lain-Lain',
];

const table1Rows = [
  ...identitasFields.map((item, idx) =>
    new TableRow({
      children: [
        fCell(idx === 0 ? '1' : '', 709, {
          vMerge: idx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
          vAlign: VerticalAlign.CENTER,
          textOpts: { align: AlignmentType.CENTER },
        }),
        fCell(
          item.extraLines ? [fText(item.label), fText('')] : item.label,
          2840,
          { vAlign: VerticalAlign.TOP }
        ),
        fCell(item.val, 6799, { vAlign: VerticalAlign.CENTER }),
      ],
    })
  ),
  ...kasusOptions.map((label, idx) =>
    new TableRow({
      children: [
        fCell(idx === 0 ? '2' : '', 709, {
          vMerge: idx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
          vAlign: VerticalAlign.CENTER,
          textOpts: { align: AlignmentType.CENTER },
        }),
        fCell(idx === 0 ? 'Kasus' : '', 2840, {
          vMerge: idx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
          vAlign: VerticalAlign.CENTER,
        }),
        fCell(`\u2610  ${label}`, 6799, { vAlign: VerticalAlign.CENTER }),
      ],
    })
  ),
];

const table2Rows = [
  // Bagian 3: Kronologi Singkat Peristiwa Hukum (10 baris)
  ...Array.from({ length: 10 }, (_, idx) =>
    new TableRow({
      children: [
        fCell(idx === 0 ? '3' : '', 709, {
          vMerge: idx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
          vAlign: VerticalAlign.CENTER,
          textOpts: { align: AlignmentType.CENTER },
        }),
        fCell(idx === 0 ? 'Kronologi Singkat Peristiwa Hukum' : '', 3118, {
          vMerge: idx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
          vAlign: VerticalAlign.CENTER,
        }),
        fCell('', 6521),
      ],
    })
  ),
  // Bagian 4: Saran Yang Diminta (3 baris)
  ...Array.from({ length: 3 }, (_, idx) =>
    new TableRow({
      children: [
        fCell(idx === 0 ? '4' : '', 709, {
          vMerge: idx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
          vAlign: VerticalAlign.CENTER,
          textOpts: { align: AlignmentType.CENTER },
        }),
        fCell(idx === 0 ? 'Saran Yang Diminta' : '', 3118, {
          vMerge: idx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
          vAlign: VerticalAlign.CENTER,
        }),
        fCell('', 6521),
      ],
    })
  ),
  // Bagian 5: Bantuan Hukum (2 baris)
  new TableRow({
    children: [
      fCell('5', 709, {
        vMerge: VerticalMergeType.RESTART,
        vAlign: VerticalAlign.CENTER,
        textOpts: { align: AlignmentType.CENTER },
      }),
      fCell('Bantuan Hukum', 3118, {
        vMerge: VerticalMergeType.RESTART,
        vAlign: VerticalAlign.CENTER,
      }),
      fCell('\u2610  Konsultasi Hukum', 6521),
    ],
  }),
  new TableRow({
    children: [
      fCell('', 709, { vMerge: VerticalMergeType.CONTINUE }),
      fCell('', 3118, { vMerge: VerticalMergeType.CONTINUE }),
      fCell('\u2610  Membutuhkan Pendampingan Hukum', 6521),
    ],
  }),
];

const formulir1Doc = new Document({
  sections: [
    {
      properties: {
        page: { margin: { top: 1000, right: 900, bottom: 1000, left: 900 } },
      },
      children: [
        fText('Formulir 1', { align: AlignmentType.RIGHT, bold: true, after: 120 }),
        fText('FORMULIR BANTUAN HUKUM', { align: AlignmentType.CENTER, bold: true, underline: true, after: 200 }),
        new Table({
          width: { size: 10348, type: WidthType.DXA },
          layout: TableLayoutType.FIXED,
          borders: formTableBorders,
          rows: table1Rows,
        }),
        new Paragraph({ children: [new PageBreak()] }),
        new Table({
          width: { size: 10348, type: WidthType.DXA },
          layout: TableLayoutType.FIXED,
          borders: formTableBorders,
          rows: table2Rows,
        }),
        fText('Demikian keterangan di atas saya buat sebenar-benarnya.', { before: 200, after: 180 }),
        fText('Jakarta, .................... 2026', { align: AlignmentType.RIGHT, after: 60 }),
        fText('Hormat saya,          ', { align: AlignmentType.RIGHT, after: 540 }),
        fText('(. . . . . . . . . . . . . . .)', { align: AlignmentType.RIGHT, after: 240 }),
        fText('Catatan:', { bold: true, size: 22, after: 40 }),
        fText(
          'Jika memerlukan pendampingan hukum wajib melampirkan Surat Keterangan Tidak Mampu (SKTM) dan fotocopy KTP dan memenuhi syarat-syarat dan ketentuan yang berlaku.',
          { size: 22 }
        ),
      ],
    },
  ],
});

{
  const outDir = path.join(process.cwd(), 'public', 'templates');
  fs.mkdirSync(outDir, { recursive: true });
  const buf = await Packer.toBuffer(formulir1Doc);
  const fullPath = path.join(outDir, 'Template_Formulir_Bantuan_Hukum_LKBH_STHM.docx');
  fs.writeFileSync(fullPath, buf);
  console.log('Created:', fullPath, `(${buf.length} bytes)`);
}
