'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FileText,
  CheckCircle2,
  AlertCircle,
  UploadCloud,
  FileCheck,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Clock,
  Info,
  Scale,
  ShieldCheck,
  HeartHandshake,
  Briefcase,
  Check,
  FileSpreadsheet,
  Eye,
  Download
} from 'lucide-react';
import FilePreviewModal from '../../../src/components/FilePreviewModal';
import DocxToPdfButton from '../../../src/components/DocxToPdfButton';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import { showToast } from '../../../src/components/GlobalToast';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';
import { MAX_DOCUMENT_SIZE_BYTES, MAX_DOCUMENT_SIZE_MB, MAX_IMAGE_SIZE_BYTES, MAX_IMAGE_SIZE_MB } from '../../../lib/fileLimits';

const isPdfFile = (file) =>
  Boolean(file && (file.type === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf')));

const isImageFile = (file) =>
  Boolean(
    file &&
      ((file.type && file.type.startsWith('image/')) ||
        /\.(png|jpe?g|webp)$/i.test(file.name || ''))
  );

const isPdfOrImageFile = (file) => isPdfFile(file) || isImageFile(file);

const MAX_SUPPORTING_FILES = 5;
const MAX_FILE_SIZE = MAX_DOCUMENT_SIZE_BYTES; // 5 MB per file

export default function WizardClient({ user }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState({ text: '', type: 'info' });

  // Seluruh permohonan bantuan hukum LKBH STHM bersifat Pro Bono (Cuma-Cuma) sesuai AD/ART
  // 1. Kronologi & Pokok Masalah
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  // 3. Berkas Persyaratan Terpisah
  const [formulirFile, setFormulirFile] = useState(null);
  const [ktpFile, setKtpFile] = useState(null);
  const [sktmFile, setSktmFile] = useState(null);
  const [supportingFiles, setSupportingFiles] = useState([]); // Max 5 supporting files
  const [previewBlob, setPreviewBlob] = useState(null);

  const openLocalPreview = (file) => {
    if (!file) return;
    if (previewBlob?.url) URL.revokeObjectURL(previewBlob.url);
    setPreviewBlob({ url: URL.createObjectURL(file), name: file.name });
  };

  const closeLocalPreview = () => {
    if (previewBlob?.url) URL.revokeObjectURL(previewBlob.url);
    setPreviewBlob(null);
  };

  const notify = (text, type = 'info') => {
    showToast(text, type, 4500);
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const handleFormulirChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isPdfFile(file)) {
      notify('Ketentuan sistem: berkas Formulir Bantuan Hukum wajib berformat PDF (.pdf).', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      notify(`Berkas Formulir Bantuan Hukum melebihi batas maksimal ${MAX_DOCUMENT_SIZE_MB} MB.`, 'error');
      e.target.value = '';
      return;
    }
    setFormulirFile(file);
    e.target.value = '';
  };

  const handleKtpChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isPdfOrImageFile(file)) {
      notify('Ketentuan sistem: berkas KTP dapat berformat PDF atau gambar (PNG, JPG, JPEG, WEBP).', 'error');
      e.target.value = '';
      return;
    }
    const maxBytes = isImageFile(file) ? MAX_IMAGE_SIZE_BYTES : MAX_FILE_SIZE;
    const maxLabel = isImageFile(file) ? MAX_IMAGE_SIZE_MB : MAX_DOCUMENT_SIZE_MB;
    if (file.size > maxBytes) {
      notify(`Berkas KTP melebihi batas maksimal ${maxLabel} MB.`, 'error');
      e.target.value = '';
      return;
    }
    setKtpFile(file);
    e.target.value = '';
  };

  const handleSktmChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isPdfOrImageFile(file)) {
      notify('Ketentuan sistem: berkas SKTM dapat berformat PDF atau gambar (PNG, JPG, JPEG, WEBP).', 'error');
      e.target.value = '';
      return;
    }
    const maxBytes = isImageFile(file) ? MAX_IMAGE_SIZE_BYTES : MAX_FILE_SIZE;
    const maxLabel = isImageFile(file) ? MAX_IMAGE_SIZE_MB : MAX_DOCUMENT_SIZE_MB;
    if (file.size > maxBytes) {
      notify(`Berkas SKTM melebihi batas maksimal ${maxLabel} MB.`, 'error');
      e.target.value = '';
      return;
    }
    setSktmFile(file);
    e.target.value = '';
  };

  const handleSupportingChange = (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;

    if (supportingFiles.length + selected.length > MAX_SUPPORTING_FILES) {
      notify(`Maksimal ${MAX_SUPPORTING_FILES} berkas dokumen pendukung perkara.`, 'error');
      return;
    }

    const valid = [];
    for (const f of selected) {
      if (!isPdfFile(f)) {
        notify(`Berkas "${f.name}" ditolak — ketentuan sistem wajib berformat PDF (.pdf).`, 'error');
        continue;
      }
      if (f.size > MAX_FILE_SIZE) {
        notify(`Berkas "${f.name}" melebihi batas 25MB.`, 'error');
        continue;
      }
      if (!supportingFiles.some((ex) => ex.name === f.name && ex.size === f.size)) {
        valid.push(f);
      }
    }

    setSupportingFiles((prev) => [...prev, ...valid]);
    e.target.value = '';
  };

  const removeSupportingFile = (index) => {
    setSupportingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const canProceed = () => {
    if (step === 1) return title.trim().length >= 5 && description.trim().length >= 20;
    if (step === 2) return Boolean(formulirFile && ktpFile && sktmFile);
    return true;
  };

  const handleNextStep = () => {
    if (step === 1) {
      const titleErr = validateSafeText(title, { label: 'Judul Perkara', minLength: 5 });
      if (titleErr) {
        showValidationAlert(titleErr);
        notify(titleErr, 'error');
        return;
      }
      const descErr = validateSafeText(description, { label: 'Kronologi Perkara', minLength: 20 });
      if (descErr) {
        showValidationAlert(descErr);
        notify(descErr, 'error');
        return;
      }
    }
    if (step === 2) {
      if (!formulirFile) {
        const msg = 'Formulir Bantuan Hukum (Lampiran E — Formulir 1) berformat PDF wajib diunggah sebelum melanjutkan.';
        showValidationAlert(msg);
        notify(msg, 'error');
        return;
      }
      if (!ktpFile) {
        const msg = 'Kartu Tanda Penduduk (KTP) berformat PDF atau gambar (PNG/JPG/WEBP) wajib diunggah sebelum melanjutkan.';
        showValidationAlert(msg);
        notify(msg, 'error');
        return;
      }
      if (!sktmFile) {
        const msg = 'Surat Keterangan Tidak Mampu (SKTM) berformat PDF atau gambar (PNG/JPG/WEBP) wajib diunggah sebelum melanjutkan.';
        showValidationAlert(msg);
        notify(msg, 'error');
        return;
      }
    }
    setStep((s) => s + 1);
  };

  const handleSubmit = async () => {
    const titleErr = validateSafeText(title, { label: 'Judul Perkara', minLength: 5 });
    if (titleErr) {
      showValidationAlert(titleErr);
      notify(titleErr, 'error');
      return;
    }
    const descErr = validateSafeText(description, { label: 'Kronologi Perkara', minLength: 20 });
    if (descErr) {
      showValidationAlert(descErr);
      notify(descErr, 'error');
      return;
    }
    if (!formulirFile) {
      const msg = 'Formulir Bantuan Hukum (Lampiran E — Formulir 1) wajib diunggah.';
      showValidationAlert(msg);
      notify(msg, 'error');
      return;
    }
    if (!ktpFile) {
      const msg = 'Kartu Tanda Penduduk (KTP) wajib diunggah.';
      showValidationAlert(msg);
      notify(msg, 'error');
      return;
    }
    if (!sktmFile) {
      const msg = 'Surat Keterangan Tidak Mampu (SKTM) wajib diunggah untuk permohonan Pro Bono.';
      showValidationAlert(msg);
      notify(msg, 'error');
      return;
    }

    setSubmitting(true);
    setNotice({ text: 'Sedang mendaftarkan permohonan bantuan hukum Pro Bono...', type: 'info' });

    try {
      // 1. Buat Kasus Baru (seluruh layanan Pro Bono sesuai AD/ART)
      const isProBono = true;
      const caseRes = await fetch('/api/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          isProBono,
        }),
      });

      const caseData = await caseRes.json();
      if (!caseRes.ok) {
        throw new Error(caseData.error || 'Gagal mengirimkan permohonan kasus.');
      }

      const caseId = caseData.case.id;

      // 2. Siapkan Berkas-berkas untuk Diunggah
      const filesToUpload = [];

      // 0. Formulir Bantuan Hukum (Lampiran E — Formulir 1)
      filesToUpload.push({
        file: new File([formulirFile], `[Formulir Bantuan Hukum] ${formulirFile.name}`, { type: formulirFile.type }),
        label: 'Formulir Bantuan Hukum',
      });

      // A. KTP
      filesToUpload.push({
        file: new File([ktpFile], `[KTP] ${ktpFile.name}`, { type: ktpFile.type }),
        label: 'KTP',
      });

      // B. SKTM (khusus Pro Bono)
      if (isProBono && sktmFile) {
        filesToUpload.push({
          file: new File([sktmFile], `[SKTM] ${sktmFile.name}`, { type: sktmFile.type }),
          label: 'SKTM',
        });
      }

      // C. Dokumen Pendukung Lainnya
      for (const sup of supportingFiles) {
        filesToUpload.push({
          file: new File([sup], `[Pendukung] ${sup.name}`, { type: sup.type }),
          label: 'Dokumen Pendukung',
        });
      }

      // 3. Unggah Seluruh Berkas
      setNotice({ text: `Mengunggah ${filesToUpload.length} berkas kelayakan & pendukung...`, type: 'info' });

      for (let i = 0; i < filesToUpload.length; i++) {
        const item = filesToUpload[i];
        const formData = new FormData();
        formData.append('file', item.file);
        formData.append('source', 'CLIENT');

        try {
          await fetch(`/api/cases/${caseId}/documents`, {
            method: 'POST',
            body: formData,
          });
        } catch (uploadErr) {
          console.error(`Upload failed for ${item.label}:`, uploadErr);
        }
      }

      notify('Permohonan bantuan hukum berhasil dikirimkan ke LBH STHM!', 'success');
      setTimeout(() => {
        router.push(`/customer/kasus/${caseId}`);
      }, 1500);
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan saat pengajuan permohonan.', 'error');
      setSubmitting(false);
    }
  };

  const STEPS = [
    { num: 1, label: 'Kronologi Kasus' },
    { num: 2, label: 'Unggah Berkas (Formulir, KTP & SKTM)' },
    { num: 3, label: 'Konfirmasi' },
  ];

  return (
    <div style={{ maxWidth: 880, margin: '0 auto', padding: '32px 20px 80px' }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <p className="eyebrow" style={{ color: 'var(--olive, #3b4a2e)', margin: 0, fontWeight: 700 }}>
          PENGAJUAN BANTUAN HUKUM PRO BONO (CUMA-CUMA) — LKBH STHM
        </p>
        <h1 style={{ fontSize: 26, fontWeight: 700, margin: '6px 0', fontFamily: 'Space Grotesk, sans-serif' }}>
          Formulir Permohonan Bantuan Hukum Pro Bono
        </h1>
        <p style={{ color: '#657068', fontSize: 14, margin: 0 }}>
          Sesuai AD/ART LKBH STHM, seluruh layanan bantuan hukum bersifat <strong>Pro Bono (Cuma-Cuma / Bebas Biaya)</strong>. Sampaikan kronologi perkara dan lampirkan KTP serta SKTM Anda.
        </p>
      </div>

      {/* Stepper Indicator */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 30,
          background: '#fff',
          padding: '16px 24px',
          borderRadius: 12,
          border: '1px solid var(--line, #e4e7df)',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        {STEPS.map((s, idx) => {
          const isActive = step === s.num;
          const isDone = step > s.num;
          return (
            <div
              key={s.num}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                opacity: isDone || isActive ? 1 : 0.5,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  background: isDone ? '#16a34a' : isActive ? 'var(--olive-deep, #22352b)' : '#f3f4f6',
                  color: isDone || isActive ? '#fff' : '#6b7280',
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                {isDone ? <Check size={18} /> : s.num}
              </div>
              <span style={{ fontSize: 13, fontWeight: isActive ? 700 : 500, color: '#1f2937' }}>
                {s.label}
              </span>
              {idx < STEPS.length - 1 && (
                <div style={{ width: 40, height: 2, background: isDone ? '#16a34a' : '#e5e7eb', margin: '0 4px' }} />
              )}
            </div>
          );
        })}
      </div>

      {/* Notice Alert */}
      {notice.text && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 8,
            marginBottom: 24,
            fontSize: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: notice.type === 'error' ? '#fee2e2' : notice.type === 'success' ? '#dcfce7' : '#e0f2fe',
            color: notice.type === 'error' ? '#991b1b' : notice.type === 'success' ? '#166534' : '#0369a1',
            border: `1px solid ${
              notice.type === 'error' ? '#fca5a5' : notice.type === 'success' ? '#86efac' : '#7dd3fc'
            }`,
          }}
        >
          {notice.type === 'error' ? <AlertCircle size={18} /> : <Info size={18} />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* STEP 1: Kronologi Kasus (Khusus Pro Bono) */}
      {step === 1 && (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 28 }}>
          <div style={{ marginBottom: 20 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Langkah 1 dari 3 · Layanan Bantuan Hukum Pro Bono (Cuma-Cuma)
            </span>
            <h2 style={{ fontSize: 20, fontWeight: 700, margin: '4px 0 6px', fontFamily: 'Space Grotesk' }}>
              Kronologi & Uraian Permasalahan Hukum
            </h2>
            <p style={{ color: '#657068', fontSize: 14, margin: 0 }}>
              Jelaskan pokok permasalahan perkara Anda secara runtut agar dapat ditelaah dalam rapat kelayakan tim LBH STHM.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                Pokok Masalah / Judul Perkara <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(filterSafeTextInput(e.target.value, (m) => notify(m, 'error')))}
                placeholder="Contoh: Sengketa Batas Tanah Waris Keluarga di Jakarta Timur"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  fontSize: 14,
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
              <span style={{ fontSize: 12, color: title.trim().length < 5 ? '#dc2626' : '#16a34a', marginTop: 4, display: 'block' }}>
                Minimal 5 karakter ({title.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
              </span>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                Kronologi Terperinci Perkara <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(filterSafeTextInput(e.target.value, (m) => notify(m, 'error')))}
                rows={8}
                placeholder="Ceritakan secara runtut: awal mula permasalahan, pihak terkait, dokumen yang Anda miliki, dan bentuk bantuan hukum yang diharapkan dari LBH STHM."
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  fontSize: 14,
                  lineHeight: 1.6,
                  outline: 'none',
                  resize: 'vertical',
                  boxSizing: 'border-box'
                }}
              />
              <span style={{ fontSize: 12, color: description.trim().length < 20 ? '#dc2626' : '#16a34a', marginTop: 4, display: 'block' }}>
                Minimal 20 karakter ({description.trim().length} karakter dimasukkan) · Hanya huruf, angka, titik (.), dan koma (,).
              </span>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Unggah Berkas Persyaratan Pro Bono */}
      {step === 2 && (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 28 }}>
          <div style={{ marginBottom: 24 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Langkah 2 dari 3 · Kategori: Pro Bono (Cuma-Cuma)
            </span>
            <h2 style={{ fontSize: 20, fontWeight: 700, margin: '4px 0 6px', fontFamily: 'Space Grotesk' }}>
              Unggah Berkas Persyaratan Permohonan
            </h2>
            <p style={{ color: '#657068', fontSize: 14, margin: 0 }}>
              Unduh dan isi <strong>Formulir Bantuan Hukum (Lampiran E — Formulir 1)</strong>, lalu unggah dalam format PDF bersamaan dengan KTP dan SKTM Anda. <strong>Ketentuan sistem: seluruh berkas wajib berformat PDF (.pdf)</strong>, maksimal {MAX_DOCUMENT_SIZE_MB} MB per berkas.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* SLOT 0: Unduh & Unggah Formulir Bantuan Hukum (Lampiran E — Formulir 1) */}
            <div style={{
              background: '#eff6ff', borderRadius: 10, padding: '18px 20px',
              border: formulirFile ? '1px solid #bbf7d0' : '1px dashed #60a5fa'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileSpreadsheet size={18} color="#1d4ed8" />
                  <strong style={{ fontSize: 14, color: '#1e3a8a' }}>
                    1. Formulir Bantuan Hukum (Lampiran E — Formulir 1)
                  </strong>
                </div>
                <span style={{
                  fontSize: 11, fontWeight: 700, background: '#fee2e2', color: '#991b1b',
                  padding: '2px 8px', borderRadius: 4
                }}>
                  Wajib Diunggah
                </span>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 12, color: '#1e40af', lineHeight: 1.5 }}>
                Unduh format resmi Formulir Bantuan Hukum (.docx), lengkapi identitas, jenis kasus, kronologi, saran yang diminta, serta pilih jenis bantuan hukum (<strong>Konsultasi Hukum</strong> atau <strong>Membutuhkan Pendampingan Hukum</strong>), lalu simpan/ekspor ke PDF dan unggah di bawah ini.
              </p>

              <div style={{ marginBottom: 12, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <a
                  href="/templates/Template_Formulir_Bantuan_Hukum_LKBH_STHM.docx"
                  download
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    background: '#1d4ed8', color: '#fff', padding: '8px 14px',
                    borderRadius: 6, fontSize: 12.5, fontWeight: 700, textDecoration: 'none'
                  }}
                >
                  <Download size={15} /> Unduh Format Formulir Bantuan Hukum (.docx)
                </a>
                <DocxToPdfButton
                  label="Convert DOCX → PDF & Lampirkan"
                  onConvertedFile={(pdf) => setFormulirFile(pdf)}
                  autoDownload={true}
                />
              </div>

              {formulirFile ? (
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  background: '#f0fdf4', padding: '10px 14px', borderRadius: 6, border: '1px solid #86efac'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <CheckCircle2 size={18} color="#16a34a" />
                    <div>
                      <strong style={{ fontSize: 13, color: '#166534' }}>{formulirFile.name}</strong>
                      <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>{formatFileSize(formulirFile.size)}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => openLocalPreview(formulirFile)}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        padding: '5px 10px', borderRadius: 6, border: '1px solid #bfdbfe',
                        background: '#eff6ff', color: '#1d4ed8', fontSize: 12, fontWeight: 600, cursor: 'pointer'
                      }}
                    >
                      <Eye size={14} /> Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormulirFile(null)}
                      style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
                      title="Hapus Formulir Bantuan Hukum"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <button
                    type="button"
                    onClick={() => document.getElementById('formulir-input-file')?.click()}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      background: '#fff', border: '1px solid #93c5fd', padding: '8px 14px',
                      borderRadius: 6, fontSize: 13, fontWeight: 600, color: '#1e40af', cursor: 'pointer'
                    }}
                  >
                    <UploadCloud size={16} /> Pilih Berkas Formulir Bantuan Hukum (PDF)
                  </button>
                  <input
                    id="formulir-input-file"
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFormulirChange}
                    style={{ display: 'none' }}
                  />
                </div>
              )}
            </div>

            {/* SLOT 1: KTP (Wajib untuk semua pemohon) */}
            <div style={{
              background: '#f8fafc', borderRadius: 10, padding: '18px 20px',
              border: ktpFile ? '1px solid #bbf7d0' : '1px dashed #cbd5e1'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileText size={18} color="#0f172a" />
                  <strong style={{ fontSize: 14, color: '#0f172a' }}>
                    2. Kartu Tanda Penduduk (KTP / Identitas Diri Pemohon)
                  </strong>
                </div>
                <span style={{
                  fontSize: 11, fontWeight: 700, background: '#fee2e2', color: '#991b1b',
                  padding: '2px 8px', borderRadius: 4
                }}>
                  Wajib Diunggah
                </span>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 12, color: '#64748b' }}>
                KTP asli atau scan foto identitas pemohon bantuan hukum yang sah dan masih berlaku.
              </p>

              {ktpFile ? (
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  background: '#f0fdf4', padding: '10px 14px', borderRadius: 6, border: '1px solid #86efac'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <CheckCircle2 size={18} color="#16a34a" />
                    <div>
                      <strong style={{ fontSize: 13, color: '#166534' }}>{ktpFile.name}</strong>
                      <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>{formatFileSize(ktpFile.size)}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => openLocalPreview(ktpFile)}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        padding: '5px 10px', borderRadius: 6, border: '1px solid #bfdbfe',
                        background: '#eff6ff', color: '#1d4ed8', fontSize: 12, fontWeight: 600, cursor: 'pointer'
                      }}
                    >
                      <Eye size={14} /> Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setKtpFile(null)}
                      style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
                      title="Hapus KTP"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <button
                    type="button"
                    onClick={() => document.getElementById('ktp-input-file')?.click()}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      background: '#fff', border: '1px solid #cbd5e1', padding: '8px 14px',
                      borderRadius: 6, fontSize: 13, fontWeight: 600, color: '#334155', cursor: 'pointer'
                    }}
                  >
                    <UploadCloud size={16} /> Pilih Berkas KTP (PDF / PNG / JPG)
                  </button>
                  <input
                    id="ktp-input-file"
                    type="file"
                    accept="application/pdf,.pdf,image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                    onChange={handleKtpChange}
                    style={{ display: 'none' }}
                  />
                </div>
              )}
            </div>

            {/* SLOT 2: SKTM (Wajib Pro Bono) */}
            {true && (
              <div style={{
                background: '#fefce8', borderRadius: 10, padding: '18px 20px',
                border: sktmFile ? '1px solid #bbf7d0' : '1px dashed #facc15'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Scale size={18} color="#854d0e" />
                    <strong style={{ fontSize: 14, color: '#713f12' }}>
                      3. Surat Keterangan Tidak Mampu (SKTM) dari Kelurahan / Desa
                    </strong>
                  </div>
                  <span style={{
                    fontSize: 11, fontWeight: 700, background: '#fee2e2', color: '#991b1b',
                    padding: '2px 8px', borderRadius: 4
                  }}>
                    Wajib Pro Bono
                  </span>
                </div>
                <p style={{ margin: '0 0 12px', fontSize: 12, color: '#854d0e' }}>
                  Surat keterangan resmi dari Kelurahan/Desa domisili pemohon yang menyatakan kurang mampu, atau kartu jaminan perlindungan sosial (PKH, KPS, KIS/Jamkesmas).
                </p>

                {sktmFile ? (
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    background: '#f0fdf4', padding: '10px 14px', borderRadius: 6, border: '1px solid #86efac'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <CheckCircle2 size={18} color="#16a34a" />
                      <div>
                        <strong style={{ fontSize: 13, color: '#166534' }}>{sktmFile.name}</strong>
                        <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>{formatFileSize(sktmFile.size)}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => openLocalPreview(sktmFile)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '5px 10px', borderRadius: 6, border: '1px solid #bfdbfe',
                          background: '#eff6ff', color: '#1d4ed8', fontSize: 12, fontWeight: 600, cursor: 'pointer'
                        }}
                      >
                        <Eye size={14} /> Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => setSktmFile(null)}
                        style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
                        title="Hapus SKTM"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <button
                      type="button"
                      onClick={() => document.getElementById('sktm-input-file')?.click()}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        background: '#fff', border: '1px solid #facc15', padding: '8px 14px',
                        borderRadius: 6, fontSize: 13, fontWeight: 600, color: '#854d0e', cursor: 'pointer'
                      }}
                    >
                      <UploadCloud size={16} /> Pilih Berkas SKTM (PDF / PNG / JPG)
                    </button>
                    <input
                      id="sktm-input-file"
                      type="file"
                      accept="application/pdf,.pdf,image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                      onChange={handleSktmChange}
                      style={{ display: 'none' }}
                    />
                  </div>
                )}
              </div>
            )}

            {/* SLOT 3: DOKUMEN PENDUKUNG (OPSIONAL / MULTI-FILE) */}
            <div style={{
              background: '#f8fafc', borderRadius: 10, padding: '18px 20px',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileSpreadsheet size={18} color="#0f172a" />
                  <strong style={{ fontSize: 14, color: '#0f172a' }}>
                    3. Dokumen Pendukung Perkara (Opsional)
                  </strong>
                </div>
                <span style={{
                  fontSize: 11, fontWeight: 600, background: '#f1f5f9', color: '#475569',
                  padding: '2px 8px', borderRadius: 4
                }}>
                  Maksimal {MAX_SUPPORTING_FILES} Berkas
                </span>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 12, color: '#64748b' }}>
                Lampirkan bukti surat, akta, sertifikat tanah, kwitansi, surat perjanjian, surat somasi, atau bukti relevan lainnya untuk memperkuat perkara Anda saat rapat LBH STHM.
              </p>

              {supportingFiles.length < MAX_SUPPORTING_FILES && (
                <div style={{ marginBottom: 12 }}>
                  <button
                    type="button"
                    onClick={() => document.getElementById('supporting-input-file')?.click()}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      background: '#fff', border: '1px solid #cbd5e1', padding: '8px 14px',
                      borderRadius: 6, fontSize: 13, fontWeight: 600, color: '#334155', cursor: 'pointer'
                    }}
                  >
                    <UploadCloud size={16} /> Tambah Dokumen Pendukung (PDF)
                  </button>
                  <input
                    id="supporting-input-file"
                    type="file"
                    multiple
                    accept="application/pdf,.pdf"
                    onChange={handleSupportingChange}
                    style={{ display: 'none' }}
                  />
                </div>
              )}

              {supportingFiles.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {supportingFiles.map((f, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        background: '#fff', padding: '8px 12px', borderRadius: 6, border: '1px solid #e2e8f0'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FileCheck size={16} color="#0284c7" />
                        <div>
                          <strong style={{ fontSize: 13, color: '#1e293b' }}>{f.name}</strong>
                          <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>{formatFileSize(f.size)}</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => openLocalPreview(f)}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '5px 10px', borderRadius: 6, border: '1px solid #bfdbfe',
                            background: '#eff6ff', color: '#1d4ed8', fontSize: 12, fontWeight: 600, cursor: 'pointer'
                          }}
                        >
                          <Eye size={14} /> Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSupportingFile(i)}
                          style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
                          title="Hapus berkas"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Konfirmasi */}
      {step === 3 && (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 28 }}>
          <div style={{ marginBottom: 20 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Langkah 3 dari 3
            </span>
            <h2 style={{ fontSize: 20, fontWeight: 700, margin: '4px 0 6px', fontFamily: 'Space Grotesk' }}>
              Konfirmasi & Pengiriman Permohonan Pro Bono
            </h2>
            <p style={{ color: '#657068', fontSize: 14, margin: 0 }}>
              Periksa kembali kelengkapan kronologi kasus dan berkas kelayakan Pro Bono (KTP & SKTM) sebelum dikirim ke tim LKBH STHM.
            </p>
          </div>

          <div style={{ background: '#f8fafc', borderRadius: 10, padding: 20, marginBottom: 24, border: '1px solid #e2e8f0' }}>
            <div style={{ marginBottom: 16 }}>
              <span style={{ fontSize: 11, color: '#64748b', display: 'block', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Kategori Permohonan
              </span>
              <strong style={{
                fontSize: 15,
                color: '#16a34a',
                background: '#f0fdf4',
                padding: '4px 10px', borderRadius: 6, display: 'inline-block', marginTop: 4,
                border: '1px solid #bbf7d0'
              }}>
                Bantuan Hukum Pro Bono (Cuma-Cuma / Bebas Biaya)
              </strong>
            </div>

            <div style={{ marginBottom: 16 }}>
              <span style={{ fontSize: 11, color: '#64748b', display: 'block', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Pokok Permasalahan
              </span>
              <strong style={{ fontSize: 16, color: '#0f172a' }}>{title}</strong>
            </div>

            <div style={{ marginBottom: 16 }}>
              <span style={{ fontSize: 11, color: '#64748b', display: 'block', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Uraian Kronologi Kasus
              </span>
              <p style={{ fontSize: 13, color: '#334155', margin: '4px 0 0', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {description}
              </p>
            </div>

            <div>
              <span style={{ fontSize: 11, color: '#64748b', display: 'block', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>
                Berkas Kelayakan yang Akan Diunggah:
              </span>
              <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, color: '#334155', lineHeight: 1.6 }}>
                <li><strong>Formulir Bantuan Hukum:</strong> {formulirFile?.name} ({formatFileSize(formulirFile?.size)})</li>
                <li><strong>KTP:</strong> {ktpFile?.name} ({formatFileSize(ktpFile?.size)})</li>
                <li><strong>SKTM:</strong> {sktmFile?.name} ({formatFileSize(sktmFile?.size)})</li>
                {supportingFiles.map((f, i) => (
                  <li key={i}><strong>Dokumen Pendukung:</strong> {f.name} ({formatFileSize(f.size)})</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Alur Informasi Rapat */}
          <div
            style={{
              display: 'flex', gap: 12, background: '#eff6ff', border: '1px solid #bfdbfe',
              borderRadius: 8, padding: 16, color: '#1e40af', fontSize: 13, lineHeight: 1.5,
            }}
          >
            <Clock size={22} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Alur evaluasi setelah permohonan dikirim:</strong>
              <ol style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                <li>Status awal adalah <strong>DIAJUKAN</strong> (menunggu rapat evaluasi kelayakan oleh tim LBH STHM).</li>
                <li>Setelah rapat LBH menyatakan perkara Anda layak, Admin akan meng-ACC permohonan dan menerbitkan dokumen <strong>Legal Opinion</strong> resmi.</li>
                <li>Kepala LKBH menunjuk <strong>Petugas / Advokat Publik</strong> melalui Surat Perintah (SPRIN) untuk menangani perkara Anda.</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 24 }}>
        {step > 1 ? (
          <button
            type="button"
            className="button secondary"
            onClick={() => setStep((s) => s - 1)}
            disabled={submitting}
          >
            <ArrowLeft size={16} /> Kembali
          </button>
        ) : (
          <div />
        )}

        {step < 3 ? (
          <button
            type="button"
            className="button primary"
            onClick={handleNextStep}
            disabled={submitting}
            style={{ background: 'var(--primary, #3b4a2e)' }}
          >
            Lanjut <ArrowRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            className="button primary"
            onClick={handleSubmit}
            disabled={submitting}
            style={{ background: '#16a34a', borderColor: '#16a34a' }}
          >
            {submitting ? 'Mengirimkan Permohonan...' : 'Kirim Permohonan Pro Bono'} <CheckCircle2 size={16} />
          </button>
        )}
      </div>

      <FilePreviewModal
        open={Boolean(previewBlob)}
        onClose={closeLocalPreview}
        fileUrl={previewBlob?.url}
        fileName={previewBlob?.name || 'Pratinjau.pdf'}
      />
    </div>
  );
}
