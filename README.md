<div align="center">

<img src="public/img/logo_LKBH-removebg-preview.png" alt="Logo LKBH STHM" width="120" />

# ⚖️ Sistem Informasi Pelayanan Bantuan Hukum — LKBH STHM

**Lembaga Konsultasi dan Bantuan Hukum Sekolah Tinggi Hukum Militer (STHM Ditkumad)**  
*"Viyata Wira Casana — Layanan Bantuan Hukum Cuma-Cuma (Pro Bono) Terintegrasi"*

[![Next.js](https://img.shields.io/badge/Next.js-App_Router-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![RBAC](https://img.shields.io/badge/RBAC-11_Peran_Resmi-16A34A?style=for-the-badge)](#peran--hak-akses-rbac)

<p>
  <a href="#tentang-sistem">Tentang</a> •
  <a href="#fitur-unggulan">Fitur Unggulan</a> •
  <a href="#alur-penanganan-perkara">Alur Sistem</a> •
  <a href="#peran--hak-akses-rbac">Peran &amp; RBAC</a> •
  <a href="#cuplikan-antarmuka">Cuplikan Layar</a> •
  <a href="#instalasi--menjalankan-lokal">Instalasi</a>
</p>

</div>

---

## Tentang Sistem

**Portal LKBH STHM** adalah aplikasi web full-stack berbasis **Next.js App Router**, **Prisma ORM**, dan **PostgreSQL** yang mendigitalisasi seluruh siklus pelayanan bantuan hukum **Pro Bono (Zero-Fee)** di lingkungan **Sekolah Tinggi Hukum Militer (STHM) Ditkumad, Jakarta Timur** — mulai dari pengajuan daring oleh masyarakat di seluruh Indonesia, validasi berkas Sekretariat, rapat Gelar Kasus (BAGK), penugasan Petugas & Paralegal, pengelolaan **Divisi Klinik Hukum (SOP-KH-01 s.d. SOP-KH-07)**, persidangan litigasi berjenjang, pembukuan keuangan Bendahara, pengarsipan Buku Induk Dossier, hingga pengawasan integritas oleh Dewan Pengawas.

---

## Fitur Unggulan

| Modul | Fitur Utama |
| :--- | :--- |
| **Portal Publik & Klien** | Landing Page dinamis (CMS), registrasi `+62`, unduh templat Formulir Bantuan Hukum & **Convert DOCX → PDF**, unggah KTP/SKTM (PDF & gambar), dasbor **Kasus Saya** dengan *Case Stepper* terbuka, revisi berkas, diskusi pesan, dan **Rating Kepuasan** (mengaktifkan status `Selesai ✓`). |
| **Administrasi Sekretariat** | Buku Induk Registrasi, validasi berkas & *flagging* revisi, penomoran Surat Undangan Gelar Kasus (wajib sebelum ACC), penjadwalan Gelar Kasus & edit No. BAGK, pengiriman Surat Tugas (**SPRIN** terkunci per perkara sampai Gelar Kasus selesai), verifikasi akhir (**Minta Perbaikan / ACC**), serta arsip **Dossier Manual** (terkunci *strict* hingga dianonimisasi Klinik Hukum). |
| **Keputusan & Operasional Petugas** | Rapat Gelar Kasus & pratinjau/cetak Surat Undangan, penugasan **Petugas Litigasi & Non-Litigasi** serta Paralegal, penerbitan **Surat Kuasa Khusus (SKK)** (wajib sebelum agenda sidang), **Linimasa Sidang Berjenjang 2 Dimensi** (*Tingkat Pertama → Banding → Kasasi → PK* untuk *Perdata & Pidana* dengan validasi tanggal kronologis), 3 dokumen resmi terpisah + batal upload, dan preview multi-berkas hasil akhir. |
| **Divisi Klinik Hukum & Paralegal** | Manajemen pendaftar & pakta etika praktikan (**SOP-KH-01**), penempatan mahasiswa praktikan ke perkara aktif, klinik *legal drafting* (**SOP-KH-04**), observasi sidang Paralegal (**SOP-KH-05**), dokumentasi *Street Law* (**SOP-KH-06**), dan **Anonimisasi & Sinergi LPPM** (**SOP-KH-07**). |
| **Keuangan & Pengawasan** | Pembukuan kas perkara dengan pemisah ribuan otomatis, **Neraca Harian 30 Hari (Lampiran F)**, audit kepatuhan **SOP 01–06**, jaminan *Zero-Fee*, generate & kirim **PDF Laporan Audit** ke Ketua STHM & Kepala LKBH, serta tampilan rekap **Rating Kepuasan Klien**. |
| **Super Admin (TIM IT STHM)** | Manajemen akun & **RBAC 11 peran**, **CMS Konten Landing Page**, **Editor Format Semua Dokumen & Template `.docx`**, moderasi **Rating Klien**, serta **Backup & Restore** (termasuk pratinjau isi data backup & auto-cleanup jadwal 6 bulanan). |

---

## Alur Penanganan Perkara

```mermaid
flowchart LR
    A[Landing Page &<br/>Registrasi +62] --> B[Pengajuan Klien<br/>Form, KTP, SKTM]
    B --> C{Validasi Berkas &<br/>No. Surat Undangan}
    C -- Perlu Revisi --> B
    C -- Sesuai --> D[Gelar Kasus BAGK<br/>& Unggah PDF LO]
    D --> E[Surat Tugas SPRIN<br/>& Penugasan Petugas]
    E --> F[Penempatan Praktikan<br/>Klinik Hukum]
    E --> G[Penanganan Perkara:<br/>SKK, Sidang Berjenjang /<br/>Non-Litigasi]
    G --> H{Verifikasi Akhir<br/>Sekretaris}
    H -- Minta Perbaikan --> G
    H -- ACC --> I[Anonimisasi SOP-KH-07<br/>oleh Klinik Hukum]
    I --> J[Arsip Dossier Manual<br/>SOP-06]
    J --> K[Rating Kepuasan Klien<br/>→ Status Selesai ✓]
```

---

## Peran & Hak Akses (RBAC)

| Peran | Ruang Lingkup Utama |
| :--- | :--- |
| **Klien (`CUSTOMER`)** | Registrasi `+62`, ajukan bantuan hukum, pantau *Case Stepper*, revisi berkas, diskusi, isi rating kepuasan. |
| **Sekretaris (`SEKRETARIS`)** | Validasi berkas, No. Surat Undangan, jadwal Gelar Kasus, unggah LO & SPRIN, verifikasi akhir, Dossier manual, editor format dokumen. |
| **Kepala LKBH (`KEPALA_LKBH`)** | Keputusan Gelar Kasus, penugasan Petugas (Litigasi/Non-Litigasi) & Paralegal, evaluasi laporan pengawas & penasehat. |
| **Ketua STHM (`PEMBINA`)** | Dashboard Pembina, tinjauan laporan audit pengawas, keuangan LKBH, rekap rating klien (*read-only*). |
| **Petugas (`CONSULTANT`)** | Penanganan Litigasi Berjenjang & Non-Litigasi, SKK, dokumen resmi, agenda sidang, pengajuan dokumen hasil akhir. |
| **Paralegal (`PARALEGAL`)** | Asistensi perkara, observasi persidangan (SOP-KH-05), draf hukum, dan kegiatan *Street Law*. |
| **Divisi Klinik Hukum (`DIVISI_KLINIK_HUKUM`)** | Rekrutmen & pakta etika praktikan (SOP-KH-01), penempatan praktikan ke perkara, *drafting*, *Street Law*, Anonimisasi & LPPM (SOP-KH-07). |
| **Bendahara (`BENDAHARA`)** | Anggaran operasional perkara, buku kas umum, dan Neraca Harian (Lampiran F). |
| **Dewan Pengawas (`PENGAWAS`)** | Audit kepatuhan SOP 01–06, pengawasan *Zero-Fee*, laporan audit PDF, dan rekap rating klien (*read-only*). |
| **Penasehat (`PENASIHAT`)** | Penyampaian saran/Legal Opinion strategis dan pantauan rating klien (*read-only*). |
| **Super Admin (`SUPER_ADMIN`)** | Manajemen user & RBAC, CMS Landing Page, editor format dokumen, moderasi rating klien, serta Backup & Restore (termasuk lihat isi backup). |

---

## Cuplikan Antarmuka

<table>
  <tr>
    <td align="center" width="50%">
      <img src="public/screenshots/landing%20page.png" alt="Landing Page LKBH STHM" /><br/>
      <sub><b>Landing Page Publik (Dinamis via CMS Super Admin)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="public/screenshots/role%20customer.png" alt="Portal Klien" /><br/>
      <sub><b>Portal Klien — Kasus Saya &amp; Linimasa Progres</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="public/screenshots/role%20sekertaris.png" alt="Portal Sekretaris" /><br/>
      <sub><b>Portal Sekretaris — Buku Induk &amp; Validasi Berkas</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="public/screenshots/role%20admin.png" alt="Portal Kepala LKBH" /><br/>
      <sub><b>Portal Kepala LKBH — Manajemen Perkara &amp; Gelar Kasus</b></sub>
    </td>
  </tr>
</table>

<details>
<summary><b>Lihat Cuplikan Peran Lainnya (Petugas, Bendahara, Dewan Pengawas, Paralegal)</b></summary>
<br/>
<table>
  <tr>
    <td align="center" width="50%">
      <img src="public/screenshots/role%20konsultan.png" alt="Portal Petugas" /><br/>
      <sub><b>Workspace Petugas (Litigasi Berjenjang &amp; Non-Litigasi)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="public/screenshots/role%20bendahara.png" alt="Portal Bendahara" /><br/>
      <sub><b>Portal Bendahara — Kas &amp; Neraca Harian</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="public/screenshots/role%20pengawas.png" alt="Portal Dewan Pengawas" /><br/>
      <sub><b>Portal Dewan Pengawas — Audit SOP &amp; Zero-Fee</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="public/screenshots/role%20paralegal.png" alt="Portal Paralegal" /><br/>
      <sub><b>Portal Paralegal — Observasi &amp; Asistensi</b></sub>
    </td>
  </tr>
</table>
</details>

---

## Teknologi yang Digunakan

- **Framework**: Next.js (App Router + REST Route Handlers) & React
- **Database & ORM**: PostgreSQL + Prisma ORM
- **Keamanan & Validasi**: HTTP-only JWT Session (`jose`), `bcryptjs`, `zod`, & Middleware RBAC
- **Dokumen & Visualisasi**: `@react-pdf/renderer`, `docx`, `chart.js` / `react-chartjs-2`, `lucide-react`
- **Email & Storage**: `nodemailer` (SMTP opsional) & Local/S3-compatible Storage (`@aws-sdk/client-s3`)

---

## Instalasi & Menjalankan Lokal

### Prasyarat
- **Node.js** v18+ (disarankan v20+)
- **PostgreSQL** berjalan di lokal atau cloud

### Langkah Setup

```bash
# 1. Clone repositori
git clone https://github.com/Antitesis08/LBHSTHM.git
cd LBHSTHM

# 2. Salin konfigurasi environment & sesuaikan DATABASE_URL serta AUTH_SECRET
cp .env.example .env

# 3. Pasang dependensi
npm install

# 4. Generate Prisma Client & sinkronkan skema ke PostgreSQL
npx prisma generate
npx prisma db push

# 5. (Opsional) Seed akun awal seluruh peran
npx prisma db seed

# 6. Jalankan server pengembangan
npm run dev
```

Buka **`http://localhost:3000`** pada browser Anda.

---

## Struktur Proyek

```text
LBHSTHM/
├── app/
│   ├── admin/              # Portal Kepala LKBH (Manajemen Perkara, Gelar Kasus, Daftar Petugas)
│   ├── api/                # REST API Route Handlers (Auth, Cases, Hearings, Ratings, Backup, CMS, DOCX->PDF)
│   ├── bendahara/          # Portal Bendahara (Ikhtisar, Anggaran Kasus, Neraca Harian Lampiran F)
│   ├── consultant/         # Portal Petugas Litigasi & Non-Litigasi
│   ├── customer/           # Portal Klien (Kasus Saya, Pengajuan, Rating Kepuasan)
│   ├── dokumen-template/   # Editor Format Semua Dokumen & Template .docx (Super Admin & Sekretaris)
│   ├── klinik-hukum/       # Portal Divisi Klinik Hukum (SOP-KH-01, Drafting, Street Law, LPPM)
│   ├── paralegal/          # Portal Paralegal (Asistensi & Observasi Sidang)
│   ├── pembina/            # Portal Ketua STHM (Dewan Pembina)
│   ├── penasihat/          # Portal Penasehat LKBH
│   ├── pengawas/           # Portal Dewan Pengawas (Audit SOP, Laporan PDF, LPPM)
│   ├── rating-klien/       # Rekap & Moderasi Rating Klien lintas peran
│   ├── sekretaris/         # Portal Sekretaris (Registrasi, Validasi, Gelar Kasus, SPRIN, Verifikasi, Dossier)
│   └── super-admin/        # Portal Super Admin (Dashboard TIM IT, CMS Landing Page, Backup & Restore)
├── lib/                    # Utilitas inti (Auth, Prisma, RBAC, Litigation Stages, Mailer, Backup, Storage)
├── prisma/                 # Skema database (schema.prisma) & seeder (seed.ts)
├── public/
│   ├── img/                # Logo resmi LKBH STHM & aset visual
│   ├── screenshots/        # Cuplikan layar aplikasi
│   └── templates/          # Template resmi .docx (Formulir 1, LO, SPRIN, SKK Perdata & Pidana)
└── src/components/         # Komponen UI bersama (PortalShell, TopNavbar, CaseStepper, GlobalToast, Breadcrumbs)
```

---

<div align="center">
  <sub>Dikembangkan untuk <b>LKBH Sekolah Tinggi Hukum Militer (STHM) Ditkumad</b> · Jakarta Timur</sub>
</div>
