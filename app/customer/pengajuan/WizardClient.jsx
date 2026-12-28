'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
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
  Check,
  FileSpreadsheet,
  Eye,
  Download,
  Pencil,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import FilePreviewModal from '../../../src/components/FilePreviewModal';
import DocxToPdfButton from '../../../src/components/DocxToPdfButton';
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
  const prefersReducedMotion = useReducedMotion();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState({ text: '', type: 'info' });

  // 1. Kronologi & Pokok Masalah
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  // 2. Berkas Persyaratan Terpisah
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
      notify('Berkas Formulir Bantuan Hukum wajib berformat PDF (.pdf).', 'error');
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
      notify('Berkas KTP dapat berformat PDF atau gambar (PNG, JPG, JPEG, WEBP).', 'error');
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
      notify('Berkas SKTM dapat berformat PDF atau gambar (PNG, JPG, JPEG, WEBP).', 'error');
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
        notify(`Berkas "${f.name}" ditolak — berkas wajib berformat PDF (.pdf).`, 'error');
        continue;
      }
      if (f.size > MAX_FILE_SIZE) {
        notify(`Berkas "${f.name}" melebihi batas ${MAX_DOCUMENT_SIZE_MB} MB.`, 'error');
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
    setNotice({ text: 'Mendaftarkan permohonan bantuan hukum Pro Bono...', type: 'info' });

    try {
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

      const filesToUpload = [
        {
          file: new File([formulirFile], `[Formulir Bantuan Hukum] ${formulirFile.name}`, { type: formulirFile.type }),
          label: 'Formulir Bantuan Hukum',
        },
        {
          file: new File([ktpFile], `[KTP] ${ktpFile.name}`, { type: ktpFile.type }),
          label: 'KTP',
        },
      ];

      if (isProBono && sktmFile) {
        filesToUpload.push({
          file: new File([sktmFile], `[SKTM] ${sktmFile.name}`, { type: sktmFile.type }),
          label: 'SKTM',
        });
      }

      for (const sup of supportingFiles) {
        filesToUpload.push({
          file: new File([sup], `[Pendukung] ${sup.name}`, { type: sup.type }),
          label: 'Dokumen Pendukung',
        });
      }

      setNotice({ text: `Mengunggah ${filesToUpload.length} berkas persyaratan...`, type: 'info' });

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

      notify('Permohonan bantuan hukum berhasil dikirim ke LKBH STHM!', 'success');
      setTimeout(() => {
        router.push(`/customer/kasus/${caseId}`);
      }, 1200);
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan saat pengajuan permohonan.', 'error');
      setSubmitting(false);
    }
  };

  const STEPS = [
    { num: 1, label: 'Kronologi Kasus', hint: 'Judul & uraian singkat' },
    { num: 2, label: 'Unggah Berkas', hint: 'Formulir, KTP, SKTM' },
    { num: 3, label: 'Konfirmasi', hint: 'Periksa lalu kirim' },
  ];

  const motionTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: [0.22, 1, 0.36, 1] };

  return (
    <div className="cust-page" style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
      {/* Clean Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Ajukan Bantuan Hukum</h1>
          <p className="cust-page-sub">
            Isi kronologi perkara Anda dan unggah berkas persyaratan layanan pro bono dalam 3 langkah mudah.
          </p>
        </div>
        <Link href="/customer/dashboard" className="btn-secondary">
          <ArrowLeft size={15} /> Kembali ke Kasus Saya
        </Link>
      </div>

      {/* 3-Column Elevated Stepper */}
      <div className="cust-wizard-stepper">
        {STEPS.map((s) => {
          const isActive = step === s.num;
          const isDone = step > s.num;
          return (
            <div
              key={s.num}
              className={`cust-wizard-step${isActive ? ' is-active' : ''}${isDone ? ' is-done' : ''}`}
            >
              <div className="cust-wizard-num">
                {isDone ? <Check size={16} strokeWidth={2} /> : s.num}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', lineHeight: 1.3 }}>
                  {s.label}
                </div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.3 }}>{s.hint}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Notice Alert */}
      {notice.text && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 10,
            marginBottom: 20,
            fontSize: 'var(--fs-sm)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: notice.type === 'error' ? 'var(--status-danger-bg)' : notice.type === 'success' ? 'var(--bg-tint-green)' : 'var(--status-info-bg)',
            color: notice.type === 'error' ? 'var(--txt-danger)' : notice.type === 'success' ? 'var(--txt-primary)' : 'var(--txt-info)',
            border: `1.5px solid ${
              notice.type === 'error' ? '#FCA5A5' : notice.type === 'success' ? '#9CC5AE' : '#BDD6EE'
            }`,
          }}
        >
          {notice.type === 'error' ? <AlertCircle size={18} strokeWidth={1.75} /> : <Info size={18} strokeWidth={1.75} />}
          <span>{notice.text}</span>
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* STEP 1: Kronologi Kasus (2-Column Form + Guide) */}
        {step === 1 && (
          <motion.div
            key="step-1"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={motionTransition}
            className="ui-card"
          >
            <div style={{ marginBottom: 20 }}>
              <span className="cust-eyebrow" style={{ display: 'block' }}>Langkah 1 dari 3</span>
              <h2 style={{ fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-lg)', fontWeight: 600, margin: '2px 0 6px', color: 'var(--txt-primary)' }}>
                Ceritakan Pokok Permasalahan Anda
              </h2>
              <p style={{ color: 'var(--txt-muted)', fontSize: 'var(--fs-base)', margin: 0 }}>
                Tuliskan judul singkat dan kronologi kejadian agar tim LKBH STHM cepat memahami perkara Anda.
              </p>
            </div>

            <div className="cust-step1-grid">
              {/* Left: Form Inputs */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                    <label htmlFor="wizard-title" style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                      Judul Perkara <span style={{ color: 'var(--txt-danger)' }}>*</span>
                    </label>
                    <span className={`cust-char-pill ${title.trim().length >= 5 ? 'is-valid' : 'is-pending'}`}>
                      {title.trim().length >= 5 ? (
                        <>
                          <Check size={12} strokeWidth={2.5} /> Siap ({title.trim().length} karakter)
                        </>
                      ) : (
                        <>Min. 5 karakter ({title.trim().length}/5)</>
                      )}
                    </span>
                  </div>
                  <input
                    id="wizard-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(filterSafeTextInput(e.target.value, (m) => notify(m, 'error')))}
                    placeholder="Contoh: Sengketa Batas Tanah Waris Keluarga di Jakarta Timur"
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: '1.5px solid var(--card-border)',
                      fontSize: 'var(--fs-base)',
                      background: 'var(--bg-card)',
                      color: 'var(--txt-primary)',
                      boxSizing: 'border-box',
                    }}
                  />
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 6, display: 'block' }}>
                    Gunakan huruf, angka, titik (.), dan koma (,)
                  </span>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                    <label htmlFor="wizard-desc" style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                      Kronologi Kejadian <span style={{ color: 'var(--txt-danger)' }}>*</span>
                    </label>
                    <span className={`cust-char-pill ${description.trim().length >= 20 ? 'is-valid' : 'is-pending'}`}>
                      {description.trim().length >= 20 ? (
                        <>
                          <Check size={12} strokeWidth={2.5} /> Siap ({description.trim().length} karakter)
                        </>
                      ) : (
                        <>Min. 20 karakter ({description.trim().length}/20)</>
                      )}
                    </span>
                  </div>
                  <textarea
                    id="wizard-desc"
                    value={description}
                    onChange={(e) => setDescription(filterSafeTextInput(e.target.value, (m) => notify(m, 'error')))}
                    rows={7}
                    placeholder="Jelaskan awal mula kejadian, pihak yang terlibat, dokumen yang dimiliki, dan bantuan hukum yang diharapkan."
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: '1.5px solid var(--card-border)',
                      fontSize: 'var(--fs-base)',
                      lineHeight: 1.65,
                      resize: 'vertical',
                      background: 'var(--bg-card)',
                      color: 'var(--txt-primary)',
                      boxSizing: 'border-box',
                    }}
                  />
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 6, display: 'block' }}>
                    Gunakan huruf, angka, titik (.), dan koma (,)
                  </span>
                </div>
              </div>

              {/* Right: Writing Guide Card */}
              <aside className="cust-guide-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Sparkles size={16} color="var(--forest-deep)" />
                  <strong style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Panduan Menulis Kronologi
                  </strong>
                </div>
                <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.5 }}>
                  Agar telaah hukum lebih cepat, coba cantumkan 4 hal berikut:
                </p>
                <ul className="cust-guide-list">
                  <li>
                    <span className="cust-guide-num">1</span>
                    <span><strong>Kapan &amp; di mana</strong> peristiwa mulai terjadi.</span>
                  </li>
                  <li>
                    <span className="cust-guide-num">2</span>
                    <span><strong>Pihak terkait</strong> yang terlibat dalam permasalahan.</span>
                  </li>
                  <li>
                    <span className="cust-guide-num">3</span>
                    <span><strong>Bukti / surat</strong> yang sudah Anda pegang saat ini.</span>
                  </li>
                  <li>
                    <span className="cust-guide-num">4</span>
                    <span><strong>Harapan bantuan</strong> yang diinginkan dari LKBH STHM.</span>
                  </li>
                </ul>
                <div
                  style={{
                    marginTop: 4,
                    paddingTop: 10,
                    borderTop: '1px solid var(--line)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 600,
                    color: 'var(--txt-brand)',
                  }}
                >
                  <ShieldCheck size={15} /> Kerahasiaan data &amp; layanan 100% gratis
                </div>
              </aside>
            </div>
          </motion.div>
        )}

        {/* STEP 2: 2x2 Highlighted Upload Dropzone Grid + Live Completeness Banner */}
        {step === 2 && (
          <motion.div
            key="step-2"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={motionTransition}
            className="ui-card"
          >
            <div style={{ marginBottom: 16 }}>
              <span className="cust-eyebrow" style={{ display: 'block' }}>Langkah 2 dari 3</span>
              <h2 style={{ fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-lg)', fontWeight: 600, margin: '2px 0 4px', color: 'var(--txt-primary)' }}>
                Unggah Berkas Persyaratan
              </h2>
              <p style={{ color: 'var(--txt-muted)', fontSize: 'var(--fs-sm)', margin: 0 }}>
                Lengkapi 3 berkas wajib di bawah ini (PDF maks. {MAX_DOCUMENT_SIZE_MB} MB, gambar KTP/SKTM maks. {MAX_IMAGE_SIZE_MB} MB).
              </p>
            </div>

            {/* Live Completeness Highlight Strip (Forest Cream) */}
            {(() => {
              const requiredDone = [formulirFile, ktpFile, sktmFile].filter(Boolean).length;
              return (
                <div className="cust-upload-progress">
                  <div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontWeight: 500 }}>
                      Status Kelengkapan Berkas Wajib
                    </div>
                    <div style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--txt-on-dark)', marginTop: 2 }}>
                      {requiredDone === 3
                        ? 'Semua berkas wajib sudah lengkap — siap lanjut!'
                        : `${requiredDone} dari 3 berkas wajib sudah diunggah`}
                    </div>
                  </div>
                  <div className="cust-upload-checklist">
                    <span className={`cust-upload-pill${formulirFile ? ' is-done' : ''}`}>
                      {formulirFile ? <Check size={13} strokeWidth={2.5} /> : null} Formulir
                    </span>
                    <span className={`cust-upload-pill${ktpFile ? ' is-done' : ''}`}>
                      {ktpFile ? <Check size={13} strokeWidth={2.5} /> : null} KTP
                    </span>
                    <span className={`cust-upload-pill${sktmFile ? ' is-done' : ''}`}>
                      {sktmFile ? <Check size={13} strokeWidth={2.5} /> : null} SKTM
                    </span>
                    <span className={`cust-upload-pill${supportingFiles.length > 0 ? ' is-done' : ''}`}>
                      Pendukung ({supportingFiles.length})
                    </span>
                  </div>
                </div>
              );
            })()}

            <div className="cust-upload-grid">
              {/* 1. Formulir Bantuan Hukum */}
              <div className={`cust-upload-card${formulirFile ? ' is-filled' : ''}`}>
                <div className="cust-upload-card-head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="cust-upload-num">
                      {formulirFile ? <Check size={14} strokeWidth={2.5} /> : '1'}
                    </span>
                    <div>
                      <strong style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)', display: 'block', lineHeight: 1.3 }}>
                        Formulir Bantuan Hukum
                      </strong>
                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>Format wajib PDF</span>
                    </div>
                  </div>
                  {formulirFile ? (
                    <span className="cust-upload-badge-done">
                      <Check size={12} strokeWidth={2.5} /> Terunggah
                    </span>
                  ) : (
                    <span className="portal-action-pill">Wajib · PDF</span>
                  )}
                </div>

                <div className="cust-upload-helper-strip">
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', lineHeight: 1.45 }}>
                    <strong>Belum punya formulir?</strong> Unduh template (.docx), isi data Anda, lalu konversi ke PDF:
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <a
                      href="/templates/Template_Formulir_Bantuan_Hukum_LKBH_STHM.docx"
                      download
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: 'var(--forest-deep)',
                        color: 'var(--txt-on-dark)',
                        padding: '7px 12px',
                        borderRadius: 8,
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        textDecoration: 'none',
                      }}
                    >
                      <Download size={14} strokeWidth={1.75} /> Unduh Template (.docx)
                    </a>
                    <DocxToPdfButton
                      label="Convert DOCX → PDF"
                      onConvertedFile={(pdf) => setFormulirFile(pdf)}
                      autoDownload={true}
                    />
                  </div>
                </div>

                {formulirFile ? (
                  <div className="cust-file-chip" style={{ marginTop: 'auto' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <CheckCircle2 size={18} strokeWidth={1.75} color="var(--forest-surface)" style={{ flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {formulirFile.name}
                        </div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>{formatFileSize(formulirFile.size)}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <button type="button" onClick={() => openLocalPreview(formulirFile)} className="portal-back-btn" style={{ padding: '5px 8px', fontSize: 'var(--fs-xs)' }}>
                        <Eye size={13} /> Preview
                      </button>
                      <button type="button" onClick={() => setFormulirFile(null)} aria-label="Hapus Formulir" style={{ background: 'none', border: 'none', color: 'var(--txt-danger)', cursor: 'pointer', padding: 4 }}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="cust-dropzone-btn" style={{ marginTop: 'auto' }} onClick={() => document.getElementById('formulir-input-file')?.click()}>
                    <span className="cust-dropzone-icon">
                      <UploadCloud size={19} strokeWidth={1.8} />
                    </span>
                    <span>Pilih File Formulir (PDF)</span>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 400, color: 'var(--txt-muted)' }}>Format .pdf · Maks. {MAX_DOCUMENT_SIZE_MB} MB</span>
                  </button>
                )}
                <input id="formulir-input-file" type="file" accept="application/pdf,.pdf" onChange={handleFormulirChange} style={{ display: 'none' }} />
              </div>

              {/* 2. KTP */}
              <div className={`cust-upload-card${ktpFile ? ' is-filled' : ''}`}>
                <div className="cust-upload-card-head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="cust-upload-num">
                      {ktpFile ? <Check size={14} strokeWidth={2.5} /> : '2'}
                    </span>
                    <div>
                      <strong style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)', display: 'block', lineHeight: 1.3 }}>
                        Kartu Tanda Penduduk (KTP)
                      </strong>
                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>PDF atau foto JPG/PNG</span>
                    </div>
                  </div>
                  {ktpFile ? (
                    <span className="cust-upload-badge-done">
                      <Check size={12} strokeWidth={2.5} /> Terunggah
                    </span>
                  ) : (
                    <span className="portal-action-pill">Wajib</span>
                  )}
                </div>
                <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', lineHeight: 1.5 }}>
                  Foto atau hasil pindai KTP pemohon yang jelas, tidak buram, dan seluruh teks terbaca.
                </p>

                {ktpFile ? (
                  <div className="cust-file-chip" style={{ marginTop: 'auto' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <CheckCircle2 size={18} strokeWidth={1.75} color="var(--forest-surface)" style={{ flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ktpFile.name}
                        </div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>{formatFileSize(ktpFile.size)}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <button type="button" onClick={() => openLocalPreview(ktpFile)} className="portal-back-btn" style={{ padding: '5px 8px', fontSize: 'var(--fs-xs)' }}>
                        <Eye size={13} /> Preview
                      </button>
                      <button type="button" onClick={() => setKtpFile(null)} aria-label="Hapus KTP" style={{ background: 'none', border: 'none', color: 'var(--txt-danger)', cursor: 'pointer', padding: 4 }}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="cust-dropzone-btn" style={{ marginTop: 'auto' }} onClick={() => document.getElementById('ktp-input-file')?.click()}>
                    <span className="cust-dropzone-icon">
                      <UploadCloud size={19} strokeWidth={1.8} />
                    </span>
                    <span>Pilih File KTP</span>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 400, color: 'var(--txt-muted)' }}>PDF (maks. {MAX_DOCUMENT_SIZE_MB} MB) atau PNG/JPG (maks. {MAX_IMAGE_SIZE_MB} MB)</span>
                  </button>
                )}
                <input id="ktp-input-file" type="file" accept="application/pdf,.pdf,image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onChange={handleKtpChange} style={{ display: 'none' }} />
              </div>

              {/* 3. SKTM */}
              <div className={`cust-upload-card${sktmFile ? ' is-filled' : ''}`}>
                <div className="cust-upload-card-head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="cust-upload-num">
                      {sktmFile ? <Check size={14} strokeWidth={2.5} /> : '3'}
                    </span>
                    <div>
                      <strong style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)', display: 'block', lineHeight: 1.3 }}>
                        SKTM / Bukti Tidak Mampu
                      </strong>
                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>Syarat layanan gratis Pro Bono</span>
                    </div>
                  </div>
                  {sktmFile ? (
                    <span className="cust-upload-badge-done">
                      <Check size={12} strokeWidth={2.5} /> Terunggah
                    </span>
                  ) : (
                    <span className="portal-action-pill">Wajib Pro Bono</span>
                  )}
                </div>
                <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', lineHeight: 1.5 }}>
                  SKTM dari Kelurahan/Desa, atau kartu bantuan sosial resmi (PKH, KPS, KIS/Jamkesmas).
                </p>

                {sktmFile ? (
                  <div className="cust-file-chip" style={{ marginTop: 'auto' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <CheckCircle2 size={18} strokeWidth={1.75} color="var(--forest-surface)" style={{ flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {sktmFile.name}
                        </div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>{formatFileSize(sktmFile.size)}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <button type="button" onClick={() => openLocalPreview(sktmFile)} className="portal-back-btn" style={{ padding: '5px 8px', fontSize: 'var(--fs-xs)' }}>
                        <Eye size={13} /> Preview
                      </button>
                      <button type="button" onClick={() => setSktmFile(null)} aria-label="Hapus SKTM" style={{ background: 'none', border: 'none', color: 'var(--txt-danger)', cursor: 'pointer', padding: 4 }}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="cust-dropzone-btn" style={{ marginTop: 'auto' }} onClick={() => document.getElementById('sktm-input-file')?.click()}>
                    <span className="cust-dropzone-icon">
                      <UploadCloud size={19} strokeWidth={1.8} />
                    </span>
                    <span>Pilih File SKTM</span>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 400, color: 'var(--txt-muted)' }}>PDF (maks. {MAX_DOCUMENT_SIZE_MB} MB) atau PNG/JPG (maks. {MAX_IMAGE_SIZE_MB} MB)</span>
                  </button>
                )}
                <input id="sktm-input-file" type="file" accept="application/pdf,.pdf,image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onChange={handleSktmChange} style={{ display: 'none' }} />
              </div>

              {/* 4. Dokumen Pendukung (Opsional) */}
              <div className={`cust-upload-card is-optional${supportingFiles.length > 0 ? ' is-filled' : ''}`}>
                <div className="cust-upload-card-head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="cust-upload-num">
                      {supportingFiles.length > 0 ? <Check size={14} strokeWidth={2.5} /> : '4'}
                    </span>
                    <div>
                      <strong style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)', display: 'block', lineHeight: 1.3 }}>
                        Dokumen Pendukung
                      </strong>
                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>Opsional · Maks. {MAX_SUPPORTING_FILES} PDF</span>
                    </div>
                  </div>
                  {supportingFiles.length > 0 ? (
                    <span className="cust-upload-badge-done">
                      <Check size={12} strokeWidth={2.5} /> {supportingFiles.length} File
                    </span>
                  ) : (
                    <span className="portal-count-pill">Opsional</span>
                  )}
                </div>
                <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', lineHeight: 1.5 }}>
                  Bukti surat, sertifikat, akta, perjanjian, atau kwitansi yang memperkuat kronologi perkara (format PDF).
                </p>

                {supportingFiles.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {supportingFiles.map((f, i) => (
                      <div key={i} className="cust-file-chip">
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {f.name}
                          </div>
                          <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)' }}>{formatFileSize(f.size)}</div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                          <button type="button" onClick={() => openLocalPreview(f)} className="portal-back-btn" style={{ padding: '4px 8px', fontSize: 'var(--fs-xs)' }}>
                            <Eye size={13} /> Preview
                          </button>
                          <button type="button" onClick={() => removeSupportingFile(i)} aria-label="Hapus berkas" style={{ background: 'none', border: 'none', color: 'var(--txt-danger)', cursor: 'pointer', padding: 4 }}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {supportingFiles.length < MAX_SUPPORTING_FILES && (
                  <button type="button" className="cust-dropzone-btn" style={{ marginTop: 'auto' }} onClick={() => document.getElementById('supporting-input-file')?.click()}>
                    <span className="cust-dropzone-icon">
                      <UploadCloud size={19} strokeWidth={1.8} />
                    </span>
                    <span>Tambah Dokumen Pendukung (PDF)</span>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 400, color: 'var(--txt-muted)' }}>Bisa pilih lebih dari 1 file · Maks. {MAX_DOCUMENT_SIZE_MB} MB/file</span>
                  </button>
                )}
                <input id="supporting-input-file" type="file" multiple accept="application/pdf,.pdf" onChange={handleSupportingChange} style={{ display: 'none' }} />
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 3: Konfirmasi (2-Column Dossier Preview + 3-Step Horizontal Timeline) */}
        {step === 3 && (
          <motion.div
            key="step-3"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={motionTransition}
            style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
          >
            {/* Header Strip */}
            <div className="ui-card" style={{ padding: '18px 22px' }}>
              <span className="cust-eyebrow" style={{ display: 'block' }}>Langkah 3 dari 3</span>
              <h2 style={{ fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-lg)', fontWeight: 600, margin: '2px 0 4px', color: 'var(--txt-primary)' }}>
                Periksa &amp; Kirim Permohonan
              </h2>
              <p style={{ color: 'var(--txt-muted)', fontSize: 'var(--fs-sm)', margin: 0 }}>
                Pastikan ringkasan perkara dan seluruh berkas persyaratan sudah sesuai. Anda dapat langsung meninjau file atau mengubah bagian mana pun sebelum dikirim.
              </p>
            </div>

            {/* 2-Column Dossier Summary */}
            <div className="cust-confirm-grid" style={{ marginBottom: 0 }}>
              {/* Left: Highlighted Case Summary (Forest Cream Header + Kronologi) */}
              <div className="cust-confirm-dossier">
                <div className="cust-confirm-dossier-head">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: 'rgba(216,194,138,0.18)',
                        border: '1px solid rgba(216,194,138,0.45)',
                        color: 'var(--txt-on-dark)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                      }}
                    >
                      <Scale size={13} /> Bantuan Hukum Pro Bono (Gratis)
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="cust-confirm-edit-btn on-dark"
                    >
                      <Pencil size={12} /> Ubah Kronologi
                    </button>
                  </div>

                  <div>
                    <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', display: 'block', marginBottom: 2 }}>
                      Judul Perkara
                    </span>
                    <h3 style={{ margin: 0, fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-lg)', fontWeight: 600, lineHeight: 1.35, color: 'var(--txt-on-dark)' }}>
                      {title}
                    </h3>
                  </div>
                </div>

                <div style={{ padding: '18px 20px', flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                    Uraian Kronologi Kejadian
                  </span>
                  <div
                    style={{
                      background: 'var(--surface-subtle)',
                      border: '1px solid var(--line)',
                      borderRadius: 10,
                      padding: '14px 16px',
                      fontSize: 'var(--fs-sm)',
                      color: 'var(--txt-secondary)',
                      lineHeight: 1.7,
                      whiteSpace: 'pre-wrap',
                      flex: 1,
                    }}
                  >
                    {description}
                  </div>
                </div>
              </div>

              {/* Right: Attached Documents Checklist with Direct Preview */}
              <div className="cust-confirm-files-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingBottom: 12, borderBottom: '1px solid var(--line)' }}>
                  <div>
                    <h3 style={{ margin: 0, fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                      Berkas Terlampir
                    </h3>
                    <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                      {3 + supportingFiles.length} dokumen siap dikirim
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="cust-confirm-edit-btn on-light"
                  >
                    <Pencil size={12} /> Ubah Berkas
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[
                    { label: 'Formulir Bantuan Hukum', file: formulirFile },
                    { label: 'Kartu Tanda Penduduk (KTP)', file: ktpFile },
                    { label: 'SKTM / Bukti Tidak Mampu', file: sktmFile },
                    ...supportingFiles.map((f, idx) => ({
                      label: `Dokumen Pendukung ${idx + 1}`,
                      file: f,
                    })),
                  ].map((item, idx) => (
                    <div key={idx} className="cust-confirm-file-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <CheckCircle2 size={18} color="var(--forest-surface)" style={{ flexShrink: 0 }} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-brand)' }}>
                            {item.label}
                          </div>
                          <div
                            style={{
                              fontSize: 'var(--fs-xs)',
                              color: 'var(--txt-secondary)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.file?.name} · {formatFileSize(item.file?.size)}
                          </div>
                        </div>
                      </div>
                      {item.file && (
                        <button
                          type="button"
                          onClick={() => openLocalPreview(item.file)}
                          className="portal-back-btn"
                          style={{ padding: '5px 9px', fontSize: 'var(--fs-xs)', flexShrink: 0 }}
                        >
                          <Eye size={13} /> Preview
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom: Horizontal 3-Stage Process After Submission */}
            <div className="cust-next-steps-grid">
              <div className="cust-next-step-item">
                <span className="cust-next-step-num">1</span>
                <div>
                  <strong style={{ display: 'block', fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Validasi Berkas
                  </strong>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.45, display: 'block', marginTop: 2 }}>
                    Sekretaris memeriksa kelengkapan dokumen persyaratan Anda.
                  </span>
                </div>
              </div>

              <div className="cust-next-step-item">
                <span className="cust-next-step-num">2</span>
                <div>
                  <strong style={{ display: 'block', fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Gelar Kasus &amp; Legal Opinion
                  </strong>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.45, display: 'block', marginTop: 2 }}>
                    Tim LKBH STHM menelaah pokok perkara &amp; kelayakan bantuan.
                  </span>
                </div>
              </div>

              <div className="cust-next-step-item">
                <span className="cust-next-step-num">3</span>
                <div>
                  <strong style={{ display: 'block', fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Penunjukan Petugas
                  </strong>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.45, display: 'block', marginTop: 2 }}>
                    Kepala LKBH menugaskan pendamping hukum untuk perkara Anda.
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation Buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, gap: 12 }}>
        {step > 1 ? (
          <button
            type="button"
            className="portal-back-btn"
            style={{ height: 44, padding: '0 18px', fontSize: 'var(--fs-base)', fontWeight: 600 }}
            onClick={() => setStep((s) => s - 1)}
            disabled={submitting}
          >
            <ArrowLeft size={16} strokeWidth={1.75} /> Kembali
          </button>
        ) : (
          <div />
        )}

        {step < 3 ? (
          <button
            type="button"
            className="cust-primary-cta"
            style={{ cursor: 'pointer' }}
            onClick={handleNextStep}
            disabled={submitting}
          >
            Lanjut <ArrowRight size={16} strokeWidth={1.75} />
          </button>
        ) : (
          <button
            type="button"
            className="cust-primary-cta"
            style={{ cursor: submitting ? 'wait' : 'pointer' }}
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? 'Mengirim Permohonan...' : 'Kirim Permohonan Pro Bono'} <CheckCircle2 size={16} strokeWidth={1.75} />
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
