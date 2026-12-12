import fs from 'fs';
import path from 'path';
import { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle } from 'docx';

const FONT = 'Times New Roman';

function kopSurat() {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 20 },
      children: [
        new TextRun({ text: 'SEKOLAH TINGGI HUKUM MILITER (STHM) DITKUMAD', font: FONT, size: 24, bold: true }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        new TextRun({ text: 'LEMBAGA KONSULTASI DAN BANTUAN HUKUM (LKBH STHM)', font: FONT, size: 26, bold: true }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      border: { bottom: { style: BorderStyle.DOUBLE, size: 12, color: '000000', space: 6 } },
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
        properties: { page: { margin: { top: 1134, right: 1134, bottom: 1134, left: 1417 } } },
        children: [...kopSurat(), ...children],
      },
    ],
  });
  const buf = await Packer.toBuffer(doc);
  const fullPath = path.join(outDir, filename);
  fs.writeFileSync(fullPath, buf);
  console.log('Created:', fullPath, `(${buf.length} bytes)`);
}

await saveDoc('Template_Berita_Acara_Konsultasi_LKBH_STHM.docx', [
  line('BERITA ACARA KONSULTASI HUKUM', { align: AlignmentType.CENTER, bold: true, underline: true, size: 26, after: 40 }),
  line('Nomor: BAK/......./LKBH-STHM/....../2026', { align: AlignmentType.CENTER, after: 180 }),
  line('Pada hari ini .............. tanggal ...... bulan .............. tahun 2026, bertempat di Kantor LKBH Sekolah Tinggi Hukum Militer (STHM), Jl. Matraman Raya No. 126 Jakarta Timur, telah dilaksanakan konsultasi hukum antara:'),
  line('I. PETUGAS / KONSELOR LKBH STHM', { bold: true, before: 80 }),
  line('Nama / Jabatan        : ................................................................'),
  line('Nomor Surat Perintah  : Sprin/......./......./2026'),
  line('II. PEMOHON / KLIEN', { bold: true, before: 100 }),
  line('Nama Lengkap          : ................................................................'),
  line('NIK / No. Identitas   : ................................................................'),
  line('Alamat                : ................................................................'),
  line('No. Telepon / HP      : ................................................................'),
  line('III. POKOK PERMASALAHAN & KRONOLOGI SINGKAT', { bold: true, before: 100 }),
  line('1. ............................................................................................................'),
  line('2. ............................................................................................................'),
  line('IV. ANALISIS & SARAN / REKOMENDASI HUKUM PETUGAS', { bold: true, before: 100 }),
  line('1. ............................................................................................................'),
  line('2. ............................................................................................................'),
  line('V. RENCANA TINDAK LANJUT', { bold: true, before: 100 }),
  line('..............................................................................................................'),
  line('Demikian Berita Acara Konsultasi Hukum ini dibuat dengan sebenar-benarnya sebagai catatan resmi penanganan perkara pada LKBH STHM.', { before: 120, after: 220 }),
  line('Mengetahui,', { align: AlignmentType.RIGHT }),
  line('Pemohon / Klien                                      Petugas LKBH STHM,', { align: AlignmentType.LEFT, before: 40, after: 420 }),
  line('(................................)                      (................................)', { align: AlignmentType.LEFT }),
]);

await saveDoc('Template_Somasi_LKBH_STHM.docx', [
  line('Jakarta, ...... .............. 2026', { align: AlignmentType.RIGHT, after: 120 }),
  line('Nomor     : ......./SOMASI-I/LKBH-STHM/....../2026'),
  line('Lampiran  : 1 (satu) berkas Surat Kuasa Khusus'),
  line('Perihal   : PERINGATAN HUKUM (SOMASI I)', { bold: true, after: 160 }),
  line('Kepada Yth.'),
  line('................................................................'),
  line('di Tempat', { after: 160 }),
  line('Dengan hormat,'),
  line('Yang bertanda tangan di bawah ini, Petugas / Advokat pada Lembaga Konsultasi dan Bantuan Hukum Sekolah Tinggi Hukum Militer (LKBH STHM), berdasarkan Surat Kuasa Khusus tertanggal .................. bertindak untuk dan atas nama kepentingan hukum Klien kami: ............................................, dengan ini menyampaikan teguran / peringatan hukum (Somasi I) sebagai berikut:'),
  line('1. Bahwa .....................................................................................................', { before: 80 }),
  line('2. Bahwa .....................................................................................................'),
  line('3. Bahwa berdasarkan uraian tersebut di atas, kami memberikan kesempatan kepada Saudara/i untuk memenuhi kewajiban / menyelesaikan permasalahan secara musyawarah selambat-lambatnya 7 (tujuh) hari kalender sejak diterimanya surat ini.', { after: 140 }),
  line('Apabila sampai batas waktu tersebut tidak ada iktikad baik atau tanggapan resmi, maka kami akan menempuh langkah hukum lebih lanjut sesuai peraturan perundang-undangan yang berlaku.'),
  line('Demikian Surat Peringatan (Somasi I) ini disampaikan untuk menjadi perhatian.', { before: 100, after: 240 }),
  line('Hormat kami,', { align: AlignmentType.RIGHT }),
  line('Kuasa Hukum / Petugas LKBH STHM,', { align: AlignmentType.RIGHT, after: 420 }),
  line('(........................................)', { align: AlignmentType.RIGHT, bold: true }),
]);
