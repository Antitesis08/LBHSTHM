# DESIGN.md — Sistem Informasi Pelayanan Bantuan Hukum LKBH STHM

> **Institusi:** Lembaga Konsultasi dan Bantuan Hukum — Sekolah Tinggi Hukum Militer (STHM) Ditkumad, Jakarta Timur  
> **Semboyan:** *"Viyata Wira Casana — Layanan Bantuan Hukum Cuma-Cuma (Pro Bono) Terintegrasi"*  
> **Stack UI:** Next.js 16 (App Router) + React 19 + Custom CSS (`src/styles.css`) + `lucide-react` + `framer-motion` + `chart.js` (Tanpa Tailwind CSS)  
> **Tema Aktif:** **Forest Cream + Warm Cream Hybrid** (berlaku seragam di seluruh **11 Portal Role** + halaman operasional bersama).  
> **Batas Ruang Lingkup:** Landing Page publik (`app/page.jsx` / `.public-*`) menggunakan tata letak & palet terpisah (`Space Grotesk` + `DM Sans`) dan **tidak boleh diubah** secara visual kecuali sinkronisasi skala font `--fs-*`.

---

## 1. Visual Theme & Prinsip Utama

- **Chrome & Navigasi Gelap (`Forest Cream`):** Sidebar kiri, header institusi, kepala tabel (`thead`), header Drawer/Modal, dan CTA primer memakai hijau hutan gelap (`#0F2A24` / `#1F4E42`) dengan teks krem gading (`#F2EEE3`) dan aksen emas lembut (`#D8C28A`).
- **Area Kerja Terang (`Warm Cream`):** Kanvas utama portal memakai krem hangat (`#F6EFE6`), kartu putih bersih (`#FFFFFF`), dan permukaan sekunder hangat (`#FAF6F0` / `#FAF8F2` / `#E9DCCB`).
- **Prinsip `unslop` + `ui-ux-pro-max` (*Data-Dense Legal Case Dashboard*):**
  - *Quiet chrome, high contrast*: Tidak ada gradien neon/ungu, tidak ada *glow*, tidak ada emoji sebagai ikon, tidak ada teks abu-abu pudar di atas latar terang/krem.
  - *Aksesibel untuk Pengguna Senior*: Dilengkapi tombol pengaturan ukuran teks mengapung **`⚙️` (`DisplayScaleButton`)** (`Kecil` / `Sedang` / `Besar`) yang hanya menskalakan ukuran font tanpa merusak resolusi/layout halaman.
  - *Zero Business Logic Regressions*: Perubahan UI tidak boleh mengubah kontrak API, skema Prisma, `inputSanitizer.js`, atau *workflow guard* SOP.

---

## 2. Sistem Warna (Color Palette & 11-Token Text System)

Sumber kebenaran tunggal berada di `:root` pada `src/styles.css`.

### A. Permukaan & Struktur (Surface & Chrome)

| Token CSS | Hex | Peran Fungsional |
| :--- | :--- | :--- |
| `--forest-deep` | `#0F2A24` | Latar utama sidebar & jangkar navigasi paling gelap. |
| `--forest-surface` | `#173B32` | Item aktif/hover sidebar, header tabel (`thead`), dan elemen gelap sekunder. |
| `#1F4E42` | `#1F4E42` | Hijau primer area konten: tombol `.btn-primary`, header Drawer/Modal, tab pill aktif, avatar grup, dan `.ui-task-icon-box`. *(Wajib ditulis eksplisit pada komponen yang di-portal ke `document.body`!)* |
| `--forest-darker` | `#0B201B` | Footer akun di bagian bawah sidebar. |
| `--gold-cream` | `#D8C28A` | Aksen kehormatan: garis aktif sidebar `3px`, underline label grup sidebar, dan garis bawah header modal/drawer. |
| `--canvas-portal` | `#F6EFE6` | Latar utama kanvas kerja seluruh 11 portal peran. |
| `--paper` | `#FFFFFF` | Permukaan kartu utama, tabel, input form, dan modal. |
| `--surface-subtle` | `#FAF6F0` | Permukaan kartu sekunder, zebra row genap, dan kartu timeline embedded. |
| `#FAF8F2` | `#FAF8F2` | Latar header grup Pemohon, area dropzone kosong, dan panel rename file. |
| `#EBF3EF` / `#E6F0EC` | — | Latar `.ui-task-tray` & `.ui-task-card-head` (highlight tugas utama). |
| `--line` | `#E5DDD0` | Hairline border kartu, tabel, dan pembatas seksi. |
| `--line-strong` | `#CFC4B2` | Border tegas untuk input form dan tombol sekunder. |

### B. 11-Token High-Contrast Text Color System (WAJIB DIPAKAI)

Seluruh warna teks wajib memakai 11 token berikut (kontras minimal WCAG AA/AAA):

| Token CSS | Hex | Peran & Lokasi Penggunaan |
| :--- | :--- | :--- |
| `--txt-primary` | `#0F2A24` | Teks utama di latar terang/putih/krem (judul halaman, nama perkara, nilai KPI). |
| `--txt-secondary` | `#1B2E28` | Paragraf, kronologi, deskripsi panjang, isi sel tabel. |
| `--txt-muted` | `#364942` | **Warna paling terang yang diizinkan di latar terang/krem** (~8.5:1 WCAG AAA): subjudul, tanggal, label metadata, catatan kecil. |
| `--txt-on-dark` | `#F2EEE3` | Teks utama di atas latar gelap (`#0F2A24` / `#173B32` / `#1F4E42` / `#1E3A5F` / `#991B1B`). |
| `--txt-on-dark-muted` | `#C8D6CF` | Teks sekunder/subjudul di atas latar gelap (drawer header, sidebar). |
| `--txt-brand` | `#1F4E42` | Teks tautan, nomor urut grup, aksen judul seksi di latar terang. |
| `--txt-success` | `#166534` | Status selesai, terverifikasi, lolos SOP, aktif ditugaskan. |
| `--txt-warning` | `#7A5312` | Status diajukan, terjadwal, menunggu, peringatan moderat. |
| `--txt-danger` | `#991B1B` | Error, revisi, ditolak, `Perlu Aksi`, tombol hapus/batal. |
| `--txt-info` | `#1E3A5F` | Status proses/litigasi, serta **seluruh kartu/banner file dipilih & file ter-upload (Slate Blue)**. |
| `--txt-gold-accent` | `#D8C28A` | Label grup sidebar, ikon aksen di latar gelap. |

> **Larangan Warna Teks:** Dilarang menggunakan warna abu-abu/sage tipis (`#64746C`, `#8FA39B`, `#94A3B8`, `#64748B`, `#9CA3AF`) untuk teks di atas latar putih atau krem karena menyatu dengan latar dan sulit dibaca.

### C. Semantic Status & Upload State Tokens

| Makna | Text | Background | Border | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| **Sukses / Selesai** | `var(--txt-success)` (`#166534`) | `#ECFDF3` | `1px solid #A7D7B8` | Status `SELESAI`, `Ditugaskan`, `Lolos SOP`. |
| **Menunggu / Terjadwal** | `var(--txt-warning)` (`#7A5312`) | `#FDF8EC` | `1px solid #E5D2A3` | Status `DIAJUKAN`, `Terjadwal`, `Verifikasi Akhir`. |
| **Perlu Aksi / Error / Revisi** | `var(--txt-danger)` (`#991B1B`) | `#FEF2F2` | `1px solid #FCA5A5` | Status `DITOLAK`, `MENUNGGU_DOKUMEN`, `.portal-action-pill`. |
| **File Dipilih (Pra-Upload)** | `var(--txt-info)` (`#1E3A5F`) | `#EFF6FF` | `1.5px solid #93C5FD` | `.ui-file-picked-card`, `PdfDropzoneInput`, `.cust-file-chip`. |
| **File Sudah Ter-upload / Terkirim** | `var(--txt-info)` (`#1E3A5F`) | `#EFF6FF` | `1.5px solid #93C5FD` + **`border-left: 4px solid #1E3A5F`** | `.ui-file-uploaded-banner` + pill solid `.ui-file-uploaded-badge` (`#1E3A5F` teks `#F2EEE3`). Kontras tegas di dalam tray hijau! |

---

## 3. Sistem Tipografi (8-Token Text-Only Scale)

- **Font Utama Portal:** `'Poppins', sans-serif` (weights `400`, `500`, `600`, `700`).
- **Angka & Kode:** Selalu gunakan `font-variant-numeric: tabular-nums` pada angka KPI, nominal Rupiah, jumlah perkara, jam, dan tanggal.
- **Pengaturan Ukuran Teks (`DisplayScaleButton`):**
  - Tombol mengapung **`⚙️`** di kanan bawah (`app/layout.jsx`), menyimpan preferensi di `localStorage` (`lbh_font_scale`) pada atribut `html[data-font-scale="sm" | "md" | "lg"]`.
  - **Hanya mengubah ukuran teks** (bukan zoom resolusi) dan otomatis menyinkronkan ukuran label `Chart.js` di `DashboardChartSection.jsx`.

| Token CSS | Kecil (`sm`) | Sedang (`md` / Default) | Besar (`lg`) | Penggunaan Standar |
| :--- | :--- | :--- | :--- | :--- |
| `--fs-2xs` | `10px` | `11px` | `12.5px` | Badge mikro, pill kecil (`Dipilih`, `✓ Terkirim`), label grup sidebar. |
| `--fs-xs` | `11px` | `12px` | `14px` | Label form, metadata, tombol aksi kompak, subteks tabel. |
| `--fs-sm` | `12px` | `13px` | `15px` | Isi sel tabel, item navigasi sidebar, tombol standar, deskripsi ringkas. |
| `--fs-base` | `13px` | `14px` | `16px` | Paragraf utama, input form, judul kartu standar. |
| `--fs-md` | `14.5px` | `16px` | `18px` | Judul seksi/kartu H2/H3, nama grup Pemohon. |
| `--fs-lg` | `16.5px` | `18px` | `20px` | Judul drawer/modal, sub-heading besar. |
| `--fs-xl` | `22px` | `24px` | `26px` | Judul halaman H1 portal, nilai KPI menengah. |
| `--fs-2xl` | `24px` | `27px` | `30px` | Nilai KPI utama / headline besar. |

> **Aturan Ketat:** Dilarang menulis ukuran font hardcoded (`fontSize: 12`, `14px`, dll.) pada komponen portal baru — selalu gunakan salah satu dari 8 token `var(--fs-*)`.

---

## 4. Aturan Komponen & Pola Interaksi

### A. Sidebar Navigasi Berkelompok (`TopNavbar.jsx`)
- Lebar desktop `272px`, latar `--forest-deep` (`#0F2A24`), footer akun `--forest-darker` (`#0B201B`).
- Menu dikelompokkan secara semantik (`Utama`, `Operasional` / `Administrasi`, `Koordinasi`, `Arsip & Data`) dengan `.sidebar-group-label` berwarna `--txt-gold-accent` (`#D8C28A`) dan **garis bawah tipis emas** agar jelas dibedakan dari item menu.
- **Anti-Terpotong (`...`):** Label navigasi menggunakan 2-line wrap aman (tidak terpotong `ellipsis`) bahkan pada skala teks `Besar (A+)`.
- **Anti-Berkedip Badge:** `TopNavbar.jsx` menggunakan `cachedBadgesByRole` in-memory agar badge angka tidak hilang/berkedip saat berpindah antar-layout.
- **Logout Bersih:** Menggunakan `window.location.replace('/login')` (dipasangkan dengan listener `pageshow` di `app/login/page.jsx` untuk mencegah *stuck loading* akibat browser bfcache).

### B. Tabel Data (`.ui-table` & `.ui-table-card`)
- Header (`thead`) latar `--forest-surface` / `#1F4E42`, teks `--txt-on-dark`.
- **ATURAN KERAS — ZERO HOVER TINT:** Baris tabel (`tbody tr`) **tidak boleh berubah warna saat di-hover** (agar pengguna tidak pusing saat memindai daftar perkara panjang).
- **Click-to-Select (`.is-selected`):** Baris hanya berubah warna saat **diklik** atau saat **Slide-Over Drawer-nya sedang terbuka**:
  - Latar `#EDF5F2` + `box-shadow: inset 3.5px 0 0 #1F4E42` + pill `.ui-row-selected-pill` bertuliskan **`Dipilih`** tepat di sebelah kode perkara.
- **Tabel Multi-Baris per Perkara (`.ui-table-no-zebra`):** Digunakan pada tabel yang menyematkan kartu timeline di bawah baris data (seperti Dashboard Klien dengan `rowSpan={2}` pada kolom `No`, kartu `<CaseStepper>` `#FAF6F0` mulai kolom ke-2, dan garis pemisah horizontal `2.5px #1F4E42` antar-perkara) untuk mencegah efek zebra belang.

### C. Sistem Upload File & Dropzone (`PdfDropzoneInput.jsx`)
- **Dilarang memakai `<input type="file">` bawaan browser** (`Choose File | No file chosen`) pada portal — gunakan `<PdfDropzoneInput />` (mendukung klik & drag-and-drop).
- **Pembedaan Visual 2-Tahap (Biru Slate):**
  1. **Baru Dipilih (Pra-Upload):** `.ui-file-picked-card` (`#EFF6FF`, border `1.5px solid #93C5FD`, kotak ikon `#1E3A5F`, tombol batal `X` merah) + `UploadFileNameInput` (opsional edit nama file) + tombol `Preview Sebelum Unggah`.
  2. **Sudah Ter-upload / Terkirim:** `.ui-file-uploaded-banner` (`#EFF6FF`, border `1.5px solid #93C5FD`, **`border-left: 4px solid #1E3A5F`**) + `.ui-file-uploaded-badge` (`✓ Terkirim` / `✓ Terunggah`) + `FileActionButtons` (`Preview` & `Unduh PDF`).
- **Collapsible Re-Upload (`.ui-file-replace-box`):** Setelah dokumen utama (Draf LO, LO TTD, SPRIN) sudah ter-upload, dropzone besar *"Jelajah"* **otomatis terlipat** menjadi 1 tombol ringkas `Ganti / Perbarui File PDF` (baru membuka dropzone jika diklik, disertai tombol `Batal`).

### D. Kartu Tugas (`.ui-task-tray` & `.ui-task-card`)
- Tugas aktif utama di dalam Drawer / Detail Perkara dibungkus `.ui-task-tray` (`#EBF3EF`) + `.ui-task-card` dengan header `.ui-task-card-head` (`#E6F0EC`), ikon kotak `.ui-task-icon-box`, dan `<TaskStatusBadge />` (`• Perlu Aksi` / `✓ Selesai`).
- Tombol aksi utama di kartu multi-kolom (seperti Kartu 1–3 Kepala LKBH) disatukan di dasar kartu dengan `marginTop: 'auto'` dan **tidak dihilangkan** setelah submit (cukup nonaktif dengan label status selesai agar tinggi kartu tetap sejajar).

### E. Tab Pill Beranimasi (`.cust-tabs-bar`)
- Seluruh navigasi tab internal menggunakan `.cust-tabs-bar` + `.cust-tab-btn` dengan pill aktif `#1F4E42` yang bergeser menggunakan Framer Motion `layoutId` (`type: 'spring', stiffness: 460, damping: 36`) dan menghormati `useReducedMotion()`.
- Untuk modal dengan 2 opsi preview (seperti `SuratUndanganPreviewModal`), letakkan tab pill di sub-toolbar Warm Cream `1fr auto 1fr` (tab di tengah, tombol `Cetak Surat` di kanan) agar tidak pernah turun baris (*wrap*).

### F. Slide-Over Drawer & Modal (`createPortal`)
- Semua Slide-Over Drawer dan Modal (termasuk yang dipicu dari dalam sel tabel `<td>`) **wajib di-portal ke `document.body`** via `createPortal` agar tidak terpotong `overflow` tabel/kartu.
- **Guardrail Warna Portal:** Karena `document.body` berada di luar scope `.portal-content`, header hijau dan pill aktif pada komponen portaled wajib memakai `#1F4E42` secara eksplisit.
- Drawer daftar perkara menyertakan `DrawerQuickNav` (navigasi atas/bawah antar-perkara) serta mendukung tutup dengan tombol `Esc` dan mengunci scroll `body`.

### G. Sinkronisasi Notifikasi 1:1 (Angka Sidebar ↔ Dot Aksi)
- **Aturan Mutlak:** Angka merah di sidebar (`/api/nav-badges`) **WAJIB 100% sinkron 1:1** dengan:
  1. Dot merah berdenyut (`.ui-btn-action-dot`) pada tombol kolom Aksi (`Detail` / `Validasi` / `Kelola`),
  2. Pill `.portal-action-pill` (`• N Perlu Aksi` / `• N Terjadwal`) pada header grup Pemohon, dan
  3. Counter tombol filter `Perlu Aksi Saja (N)` / `Terjadwal Saja (N)`.
- **Tanpa Notif Hantu:** Role yang hanya menunggu aksi role lain (misalnya Sekretaris saat stage `GELAR_KASUS_LO_SIGNED`, atau role non-pengelola LO saat rapat sudah masuk tahap LO) tidak boleh memunculkan angka maupun dot.
- **Event Refresh:** Setiap mutasi status/upload/penugasan wajib memicu `window.dispatchEvent(new Event('lbh:refresh-badges'))` agar angka sidebar langsung ter-update tanpa reload manual.

### H. Grafik & Loading State
- **Grafik Dashboard (`DashboardChartSection.jsx`):** Layout 3-panel responsif (Bar Chart + Doughnut Chart dengan angka tengah + panel Highlight KPI) yang tersinkronisasi dengan skala font `DisplayScaleButton`.
- **Skeleton Loading (`.ui-skel`):** Menggunakan animasi shimmer Warm Cream (`#EAE0D0` → `#F9F4EC`), bukan abu-abu dingin.

---

## 5. Layout, Skala Laptop & Motion

- **Grid Spasi:** Kelipatan `4px` (`4, 8, 12, 16, 20, 24, 32`).
- **Max Content Width:** `1440px` dengan padding `24px 28px 64px` (desktop) dan `16px 16px 56px` (mobile `≤ 900px`).
- **Responsive Laptop Baseline (`901px–1480px`):** `.portal-shell` memakai `zoom: 0.84` dengan tinggi kompensasi `calc(100vh / 0.84)` agar proporsi di layar laptop 100% langsung pas tanpa user perlu zoom out browser ke 80%.
- **Motion:** Kurva standar `cubic-bezier(0.22, 1, 0.36, 1)`, durasi `150ms–200ms`. Animasi ping sonar (`actionDotPing`) hanya diperbolehkan untuk indikator `.portal-action-pill-dot`, `.ui-btn-action-dot`, dan node aktif `<CaseStepper>` (`.ui-stepper-node-current`).

---

## 6. Do & Don't (Guardrails Anti-Regresi)

| ✅ DO (Wajib) | ❌ DON'T (Dilarang) |
| :--- | :--- |
| Gunakan 8 token `var(--fs-*)` untuk semua ukuran font. | Menulis `fontSize: 12` / `14px` hardcoded di komponen portal. |
| Gunakan 11 token `var(--txt-*)` (paling terang `--txt-muted: #364942`). | Memakai abu-abu/sage tipis (`#64746C`, `#8FA39B`, `#94A3B8`, `#64748B`) di atas latar terang/krem. |
| Gunakan `.is-selected` + pill `Dipilih` pada klik baris tabel. | Menambahkan warna hover background pada baris tabel (`.ui-table tbody tr:hover`). |
| Gunakan `PdfDropzoneInput` + tema **Biru Slate** untuk file dipilih/ter-upload + collapse re-upload. | Memakai `<input type="file">` bawaan browser atau banner hijau `#ECFDF3` di dalam tray hijau. |
| Portal semua Modal & Slide-Over Drawer ke `document.body` dengan `#1F4E42` eksplisit. | Merender modal di dalam `<td>` atau container `overflow: hidden`. |
| Sinkronkan `/api/nav-badges` 1:1 dengan dot kolom Aksi & grup Pemohon. | Membiarkan angka sidebar muncul saat jumlah baris ber-dot di tabel `0` (atau sebaliknya). |
| Biarkan Landing Page (`app/page.jsx` / `.public-*`) utuh secara visual. | Mengubah layout/warna Landing Page saat mengerjakan portal internal. |
| Verifikasi build dengan `npx next build --webpack` (`turbopackFileSystemCacheForDev: false` di `next.config.mjs`). | Menjalankan dev/build tanpa memastikan tidak ada regresi kompilasi. |
