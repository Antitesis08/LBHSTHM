# DESIGN.md — Sistem Informasi Pelayanan Bantuan Hukum LKBH STHM

> **Institusi:** Lembaga Konsultasi dan Bantuan Hukum — Sekolah Tinggi Hukum Militer (STHM) Ditkumad, Jakarta Timur  
> **Semboyan:** *"Viyata Wira Casana — Layanan Bantuan Hukum Cuma-Cuma (Pro Bono) Terintegrasi"*  
> **Stack UI:** Next.js (App Router) + React 19 + Custom CSS (`src/styles.css`) + `lucide-react` (Tanpa Tailwind CSS)  
> **Fokus Tema Saat Ini:** **Opsi 3 — Forest Cream + Warm Cream Hybrid (Khusus Portal 11 Role)**. Landing Page publik (`app/page.jsx` / `.public-*`) dibiarkan terpisah dan belum diubah pada fase ini.

---

## 1. Visual Theme & Atmosphere

- **Arah Visual (Opsi 3 — Satu Tema Terpadu):**
  - **Chrome & Navigasi Gelap (`Forest Cream`):** Sidebar kiri, header institusi, kepala tabel (`thead`), dan banner portal memakai hijau hutan gelap (`#0F2A24` / `#173B32`) dengan teks krem gading (`#F2EEE3`) dan aksen emas lembut (`#D8C28A`). Memberi kesan **mapan, tenang, berwibawa, dan tepercaya** sesuai karakter korps hukum militer TNI AD.
  - **Area Kerja Terang (`Warm Cream`):** Kanvas utama portal memakai krem hangat (`#F6EFE6`), kartu putih bersih (`#FFFFFF`), dan permukaan sekunder hangat (`#E9DCCB` / `#FAF6F0`). Nyaman di mata untuk membaca kronologi perkara panjang, formulir, tabel Buku Induk, serta pratinjau dokumen PDF tanpa silau.
- **Prinsip `unslop` + `ui-ux-pro-max` (*Data-Dense Legal Case Dashboard*):**
  - *Quiet chrome, clear hierarchy*: Tidak ada gradien neon/ungu, tidak ada *glow* berwarna, tidak ada animasi *looping*, tidak ada emoji sebagai ikon.
  - *Accessible & Ethical*: Kontras teks minimal `4.5:1` (WCAG AA), setiap input wajib memiliki `<label>`, tabel responsif (`overflow-x: auto`), dan *focus ring* keyboard selalu terlihat.

---

## 2. Color Palette & Semantic Roles (Proporsi 60 / 30 / 10)

Gunakan CSS Custom Properties di `:root` pada `src/styles.css` sebagai sumber kebenaran tunggal.

### A. Forest Cream (Sidebar, Header Gelap, Table Header, Primary Dark CTA)

| Token CSS | Hex | Peran Fungsional |
| :--- | :--- | :--- |
| `--forest-deep` | `#0F2A24` | Latar utama sidebar & *brand header* (jangkar navigasi paling gelap). |
| `--forest-surface` | `#173B32` | Item aktif/hover sidebar, serta warna hijau utama di dalam area konten: header tabel (`thead`), tombol primer, header Drawer, tab pill aktif, dan lencana kode SOP. |
| `--forest-hover` (konten) | `#1F4E42` | Warna hover tombol & elemen interaktif hijau di dalam area konten (1 tingkat lebih muda dari `#173B32`). |
| `--forest-darker` | `#0B201B` | Bagian footer akun di bawah sidebar (langkah kedalaman lebih dalam tanpa shadow). |
| `--cream-text` | `#F2EEE3` | Teks utama di atas permukaan gelap (`--forest-deep` / `--forest-surface`). |
| `--gold-cream` | `#D8C28A` | Aksen kehormatan utama: garis aktif sidebar `3px`, ikon aktif gelap, border aksen header/banner. |
| `--sage-muted` | `#8FA39B` | Teks sekunder, label seksi, dan ikon pasif di atas permukaan gelap. |

### B. Warm Cream (Kanvas Kerja & Permukaan Terang Portal)

| Token CSS | Hex | Peran Fungsional |
| :--- | :--- | :--- |
| `--canvas-portal` | `#F6EFE6` | Latar utama area konten seluruh 11 portal peran (krem hangat lembut). |
| `--paper` | `#FFFFFF` | Permukaan kartu utama, panel, form, input, dan modal. |
| `--surface-subtle` | `#FAF6F0` | Zebra row genap tabel, area *dropzone* file, kotak ringkasan sekunder. |
| `--surface-warm` | `#E9DCCB` | Permukaan hangat sekunder untuk *badge* netral, tag filter, dan pembatas lembut. |
| `--line` | `#E5DDD0` | Garis pemisah tipis (*hairline border*) kartu, tabel, dan seksi. |
| `--line-strong` | `#CFC4B2` | Border input form dan tombol sekunder agar batasnya tegas. |

### C. Typography Ink Tokens (Di Atas Permukaan Terang)

| Token CSS | Hex | Peran Fungsional |
| :--- | :--- | :--- |
| `--ink` | `#0F2A24` | Teks utama (judul halaman, nilai KPI, nama perkara) — kontras > 14:1 di atas putih. |
| `--ink-secondary` | `#1B2E28` | Teks paragraf, deskripsi kronologi, isi sel tabel — pekat dan sangat jelas di atas Warm Cream. |
| `--muted` | `#364942` | Subjudul halaman, label sekunder, tanggal, metadata (kontras ~8.5:1 di atas `#FFFFFF` & `#F4E9D8`). |

### D. Semantic Status Tokens (Alur Perkara & Validasi SOP)

| Status / Arti | Text Color | Background | Border | Penggunaan |
| :--- | :--- | :--- | :--- | :--- |
| **Sukses / Lolos / Selesai / Sudah Dilakukan** | `#166534` (solid `#15803D` teks `#FFFFFF`) | `#ECFDF3` | `#A7D7B8` | `SELESAI`, `Lolos SOP`, `Terunggah`, `Sudah ditugaskan`, `100% Patuh`, `Masuk` kas, notifikasi berhasil. |
| **Menunggu / Antrean / Peringatan** | `#7A5312` | `#FDF8EC` | `#E5D2A3` | `DIAJUKAN`, `MENUNGGU_VERIFIKASI_SEKRETARIS`, reminder rating. |
| **Error / Revisi / Ditolak / Perlu Aksi** | `#991B1B` | `#FEF2F2` | `#FCA5A5` | `MENUNGGU_DOKUMEN`, `DITOLAK`, validasi gagal, badge `Perlu Aksi`. |
| **Info / Proses / Litigasi / Surat** | `#1E3A5F` | `#F0F6FC` | `#C5DAF0` | `DIVERIFIKASI`, `DITUGASKAN`, `PROSES`, dokumen resmi (SKK, SPRIN). |

---

## 3. Typography Rules

- **Portal Font Utama (Headings & Body):** `'Poppins', sans-serif` (weights `400`, `500`, `600`, `700`) — geometris, ramah, modern, dan sangat jernih untuk teks bahasa Indonesia di seluruh 11 portal peran.
- **Landing Page Publik (`.public-site`):** Tetap mempertahankan `'Space Grotesk'` + `'DM Sans'` sementara waktu hingga fase redesign Landing Page.
- **Aturan Ketat:**
  - Bobot font maksimal `700` untuk judul utama & angka KPI, `600` untuk subjudul/tombol, `400–500` untuk isi (hindari `800`/`900`).
  - *Sentence case* di seluruh label & navigasi (hindari label uppercase berjarak lebar).
  - Gunakan `font-variant-numeric: tabular-nums` pada angka KPI, nominal Rupiah, jumlah perkara, dan tanggal.
  - Ukuran teks isi portal minimal `13px–14px` (meta minimal `12px`).

| Level | Font Family | Ukuran | Weight | Line Height |
| :--- | :--- | :--- | :--- | :--- |
| **Page Title H1 (Portal)** | `Poppins` | `24px–26px` | `700` | `1.25` |
| **Section Title H2** | `Poppins` | `18px` | `600` | `1.3` |
| **Card / Panel Title H3** | `Poppins` | `15px–16px` | `600` | `1.35` |
| **Eyebrow / SOP Label** | `Poppins` | `13px` | `600` | `1.3` (Sentence case) |
| **Body / Form / Nav** | `Poppins` | `14px` | `400–500` | `1.55` |
| **Table Cell / Meta** | `Poppins` | `13px` | `400–500` | `1.45` |
| **Badge / Pill** | `Poppins` | `12px` | `600` | `1.25` |

---

## 4. Component Stylings

### Sidebar (`TopNavbar` — Forest Cream Full Dark)
- Lebar tetap `272px` pada desktop, latar solid `--forest-deep` (`#0F2A24`), garis kanan `1px solid #1E443B`.
- Header brand: Logo STHM bersih, judul `LKBH STHM` (`#F2EEE3`), subjudul `Sekolah Tinggi Hukum Militer` (`#8FA39B`), badge peran (`--forest-surface` + border `rgba(216,194,138,0.35)`).
- Nav item: tinggi nyaman (`padding: 10px 12px`), teks `#DCE5E0`, ikon `18px` `strokeWidth={1.75}` (`#8FA39B`), hover ke `--forest-surface` (`#173B32`), aktif ke `--forest-surface` dengan **`border-left: 3px solid #D8C28A`** dan ikon `#D8C28A`.
- Footer akun: latar `--forest-darker` (`#0B201B`), avatar `--gold-cream` dengan teks `--forest-deep` (atau `--forest-surface` dengan border emas), tombol keluar tenang.

### Buttons
- Radius `8px`, tinggi `40px–44px` (aksi utama) atau `34px–36px` (aksi kompak).
- **Primary:** Latar `--forest-deep` (`#0F2A24`), teks `--cream-text` (`#F2EEE3`), hover `--forest-surface` (`#173B32`).
- **Secondary:** Latar `--paper` (`#FFFFFF`), border `1px solid var(--line-strong)`, teks `--ink` (`#0F2A24`), hover `--surface-subtle`.
- **Danger:** Latar `#FEF2F2`, border `1px solid #FCA5A5`, teks `#991B1B`.

### Cards, Tables & Forms
- **Cards:** Latar `--paper` (`#FFFFFF`), border `1px solid var(--line)`, radius `12px`, padding `20px–24px`.
- **Tables:** Header (`thead tr`) latar `--forest-deep` (`#0F2A24`) teks `--cream-text` (`#F2EEE3`), baris genap `--surface-subtle` (`#FAF6F0`), hover `#F2ECE1`, selalu dibungkus `overflow-x: auto`.
- **Forms:** Input tinggi min. `42px`, border `1px solid var(--line-strong)`, fokus ke `--forest-surface` dengan ring `0 0 0 3px rgba(23, 59, 50, 0.16)`.

---

## 5. Layout, Depth & Motion

- **Grid Spasi:** Seluruh margin, padding, gap, dan tinggi menggunakan kelipatan `4px` (`4, 8, 12, 16, 20, 24, 32, 48`).
- **Max Content Width:** `1440px` dengan padding `24px 28px 64px` (desktop) dan `16px 16px 56px` (mobile `≤ 900px`).
- **Depth:** Ringan & tenang — kartu cukup `1px solid var(--line)` (shadow `0 1px 3px rgba(15,42,36,0.04)`), modal `0 20px 50px rgba(15,42,36,0.22)`.
- **Motion:** Satu kurva `cubic-bezier(0.22, 1, 0.36, 1)`, durasi `150ms–200ms`, hanya transisi `color, background-color, border-color, opacity, transform`. Tanpa `transition: all`, tanpa `animate-pulse`.

---

## 6. Pre-Delivery UX & Accessibility Checklist (`ui-ux-pro-max`)

- [ ] Seluruh ikon menggunakan `lucide-react` (`strokeWidth={1.75}`), tanpa emoji.
- [ ] Semua elemen klik memiliki `cursor: pointer` dan `:focus-visible` yang terlihat.
- [ ] Kontras teks ≥ `4.5:1` di atas `#F6EFE6`, `#FFFFFF`, maupun `#0F2A24`.
- [ ] Semua input memiliki `<label>` terasosiasi (bukan placeholder saja).
- [ ] Semua tabel dibungkus `overflow-x: auto` dan diuji di lebar `375px`, `768px`, `1024px`, `1440px`.
- [ ] `prefers-reduced-motion` dihormati.
- [ ] **Landing Page (`app/page.jsx` / `.public-*`)** tidak diubah selama fase redesign portal internal berlangsung.
- [ ] Seluruh logika bisnis, API call, validasi `inputSanitizer.js`, dan *workflow guard* SOP tetap 100% utuh.
