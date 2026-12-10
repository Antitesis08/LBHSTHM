'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  FileText,
  ClipboardList,
  Copy,
  Download,
  FileCheck,
  Clock,
  CheckCircle2,
  Calendar,
  Scale,
  Plus,
  Send,
  ShieldAlert,
  Gavel,
  UserCheck,
  X,
  MapPin,
  FileSignature
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import CaseStepper from '../../../../src/components/CaseStepper';
import DocumentList from '../../../../src/components/DocumentList';
import DocumentUploader from '../../../../src/components/DocumentUploader';
import GenerateDocumentModal from '../../../../src/components/GenerateDocumentModal';
import ChatThread from '../../../../src/components/ChatThread';
import FileActionButtons from '../../../../src/components/FileActionButtons';
import { showToast } from '../../../../src/components/GlobalToast';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../../lib/inputSanitizer';
import { parseRevisionInfo } from '../../../../lib/docRevisionHelper';
import {
  COURT_LEVELS,
  CASE_TRACKS,
  getStagesForLevel,
  getCourtLevelLabel,
  getCourtLevelIndex,
  inferDefaultTrack,
} from '../../../../lib/litigationStages';

export default function CaseDetailClient({ caseData, user, role }) {
  const router = useRouter();
  const [currentCase, setCurrentCase] = useState(caseData);
  const [docs, setDocs] = useState(caseData.documents || []);
  const [hearings, setHearings] = useState(caseData.hearings || []);
  const [activeTab, setActiveTab] = useState('layanan');
  const [showGenerate, setShowGenerate] = useState(false);
  const [generateMode, setGenerateMode] = useState('OTHER'); // 'SKK' | 'OTHER'
  const [deletingDocId, setDeletingDocId] = useState(null);
  const [showAddHearing, setShowAddHearing] = useState(false);

  const handleDeleteDoc = async (doc) => {
    if (!doc?.id) return;
    if (!window.confirm(`Batalkan & hapus dokumen "${doc.fileName}" agar bisa diunggah ulang?`)) return;
    setDeletingDocId(doc.id);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus dokumen.');
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
      notify(data.message || 'Dokumen berhasil dibatalkan/dihapus.');
    } catch (err) {
      notify(err.message || 'Gagal menghapus dokumen.');
    } finally {
      setDeletingDocId(null);
    }
  };
  const [notice, setNotice] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);

  const defaultTrack = inferDefaultTrack(caseData.category);
  const defaultStages = getStagesForLevel('TINGKAT_PERTAMA', defaultTrack);

  // Consultant workspace states
  const [notesInput, setNotesInput] = useState(caseData.consultationNotes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [finishingCase, setFinishingCase] = useState(false);
  const [currentStage, setCurrentStage] = useState(caseData.litigationStage || defaultStages[0]);

  // Case completion & submission states
  const [showSubmitCompletionModal, setShowSubmitCompletionModal] = useState(false);
  const [completionNotes, setCompletionNotes] = useState(caseData.closingNotes || caseData.consultationNotes || '');
  const [completionDocSource, setCompletionDocSource] = useState('UPLOAD'); // 'UPLOAD' | 'EXISTING'
  const [selectedExistingDocId, setSelectedExistingDocId] = useState('');
  const [uploadedClosingFiles, setUploadedClosingFiles] = useState([]); // [{ file, previewUrl }]
  const [previewClosingIdx, setPreviewClosingIdx] = useState(0);
  const [submittingCompletion, setSubmittingCompletion] = useState(false);

  const handleAddClosingFiles = (e) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length === 0) return;
    const invalid = picked.find((f) => !(f.type === 'application/pdf' || f.name?.toLowerCase().endsWith('.pdf')));
    if (invalid) {
      const msg = `Ketentuan sistem: berkas "${invalid.name}" wajib berformat PDF (.pdf).`;
      showValidationAlert(msg);
      notify(msg);
      e.target.value = '';
      return;
    }
    const entries = picked.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }));
    setUploadedClosingFiles((prev) => [...prev, ...entries]);
    e.target.value = '';
  };

  const handleRemoveClosingFile = (idx) => {
    setUploadedClosingFiles((prev) => {
      const target = prev[idx];
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((_, i) => i !== idx);
      if (previewClosingIdx >= next.length) setPreviewClosingIdx(Math.max(0, next.length - 1));
      return next;
    });
  };

  const clearClosingFiles = () => {
    uploadedClosingFiles.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setUploadedClosingFiles([]);
    setPreviewClosingIdx(0);
  };

  // New hearing form state
  const [newHearing, setNewHearing] = useState({
    title: '',
    date: new Date().toISOString().split('T')[0],
    courtLevel: 'TINGKAT_PERTAMA',
    caseTrack: defaultTrack,
    stage: defaultStages[0],
    location: 'Pengadilan Negeri Jakarta Timur',
    notes: ''
  });
  const [savingHearing, setSavingHearing] = useState(false);
  const [resubmitting, setResubmitting] = useState(false);

  const litigationHearings = hearings.filter((h) => h.stage !== 'GELAR_KASUS_SELESAI');
  const latestHearingDate = litigationHearings.reduce((latest, h) => {
    const d = new Date(h.date);
    return !latest || d > latest ? d : latest;
  }, null);
  const minNextHearingDate = latestHearingDate
    ? (() => {
        const next = new Date(latestHearingDate);
        next.setDate(next.getDate() + 1);
        return next.toISOString().split('T')[0];
      })()
    : '';
  const highestCourtIdx = litigationHearings.reduce((maxIdx, h) => {
    const idx = getCourtLevelIndex(h.courtLevel || 'TINGKAT_PERTAMA');
    return idx > maxIdx ? idx : maxIdx;
  }, litigationHearings.length > 0 ? 0 : -1);
  const availableStages = getStagesForLevel(newHearing.courtLevel, newHearing.caseTrack);

  const revisionInfo = parseRevisionInfo(currentCase.rejectionReason);

  const handleResubmitRevision = async () => {
    setResubmitting(true);
    try {
      const res = await fetch(`/api/cases/${currentCase.id}/resubmit`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim ulang berkas revisi.');
      setCurrentCase((prev) => ({ ...prev, status: 'DIAJUKAN', rejectionReason: null }));
      notify(data.message || 'Berkas revisi berhasil dikirim ulang ke Sekretaris.');
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      notify(err.message || 'Gagal mengirim ulang berkas revisi.');
    } finally {
      setResubmitting(false);
    }
  };

  const notify = (msg) => {
    showToast(msg, 'info', 4500);
  };

  const serviceLabel = (s) => (s ? s.replaceAll('_', ' ') : 'Menunggu Rapat LBH');

  const handleUploaded = (doc) => {
    setDocs((prev) => [doc, ...prev]);
  };

  const handleGenerated = (doc) => {
    setDocs((prev) => [doc, ...prev]);
    setShowGenerate(false);
    notify(`Dokumen resmi "${doc.fileName}" berhasil dibuat.`);
  };

  const handleDownloadDoc = async (doc) => {
    setDownloadingId(doc.id);
    try {
      const res = await fetch(`/api/documents/${doc.id}/download`);
      const data = await res.json();
      if (res.ok) {
        window.open(data.url, '_blank');
      } else {
        notify(`Gagal: ${data.error}`);
      }
    } catch {
      notify('Gagal mengunduh dokumen.');
    } finally {
      setDownloadingId(null);
    }
  };

  // Save consultation advice / notes (for consultant)
  const handleSaveNotes = async () => {
    const notesErr = validateSafeText(notesInput, {
      label: 'Catatan rekomendasi konsultan',
      minLength: 20,
    });
    if (notesErr) {
      showValidationAlert(notesErr);
      notify(notesErr);
      return;
    }
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/cases/${caseData.id}/process`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consultationNotes: notesInput,
          litigationStage: currentStage
        })
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentCase((prev) => ({
          ...prev,
          consultationNotes: notesInput,
          status: prev.status === 'DITUGASKAN' ? 'PROSES' : prev.status
        }));
        notify('Catatan arahan hukum berhasil disimpan & dikirim ke klien.');
      } else {
        notify(`Gagal: ${data.error}`);
      }
    } catch {
      notify('Gagal menyimpan catatan.');
    } finally {
      setSavingNotes(false);
    }
  };

  // Add Hearing (for consultant)
  const handleAddHearing = async (e) => {
    e.preventDefault();
    const titleErr = validateSafeText(newHearing.title, { label: 'Judul agenda sidang', minLength: 5 });
    if (titleErr) {
      showValidationAlert(titleErr);
      notify(titleErr);
      return;
    }
    if (!newHearing.date) {
      const msg = 'Tanggal agenda wajib diisi.';
      showValidationAlert(msg);
      notify(msg);
      return;
    }
    if (minNextHearingDate && newHearing.date < minNextHearingDate) {
      const msg = `Tanggal agenda baru harus setelah tanggal agenda terakhir (minimal ${minNextHearingDate}).`;
      showValidationAlert(msg);
      notify(msg);
      return;
    }
    const locErr = validateSafeText(newHearing.location, { label: 'Lokasi sidang', minLength: 5, required: false });
    if (locErr) {
      showValidationAlert(locErr);
      notify(locErr);
      return;
    }
    const notesErr = validateSafeText(newHearing.notes, { label: 'Catatan sidang', minLength: 5, required: false });
    if (notesErr) {
      showValidationAlert(notesErr);
      notify(notesErr);
      return;
    }

    setSavingHearing(true);
    try {
      const res = await fetch(`/api/cases/${caseData.id}/hearings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newHearing)
      });
      const data = await res.json();
      if (res.ok) {
        setHearings((prev) => [...prev, data.hearing].sort((a, b) => new Date(a.date) - new Date(b.date)));
        setCurrentCase((prev) => ({
          ...prev,
          status: prev.status === 'DITUGASKAN' ? 'PROSES' : prev.status,
          litigationStage: `${getCourtLevelLabel(newHearing.courtLevel)} — ${newHearing.stage}`,
        }));
        setShowAddHearing(false);
        setNewHearing({
          title: '',
          date: new Date().toISOString().split('T')[0],
          courtLevel: newHearing.courtLevel,
          caseTrack: newHearing.caseTrack,
          stage: getStagesForLevel(newHearing.courtLevel, newHearing.caseTrack)[0],
          location: 'Pengadilan Negeri Jakarta Timur',
          notes: ''
        });
        notify('Agenda sidang/pendampingan berhasil ditambahkan.');
      } else {
        notify(`Gagal: ${data.error}`);
      }
    } catch {
      notify('Gagal menambahkan agenda.');
    } finally {
      setSavingHearing(false);
    }
  };

  // Submit case completion with result document to Sekretaris LKBH
  const handleSubmitCompletion = async (e) => {
    e?.preventDefault();
    const notesErr = validateSafeText(completionNotes, {
      label: 'Ringkasan laporan penyelesaian perkara',
      minLength: 10,
    });
    if (notesErr) {
      showValidationAlert(notesErr);
      notify(notesErr);
      return;
    }
    if (completionDocSource === 'UPLOAD' && uploadedClosingFiles.length === 0) {
      const msg = 'Silakan pilih minimal satu berkas dokumen hasil (PDF) yang akan diunggah.';
      showValidationAlert(msg);
      notify(msg);
      return;
    }
    if (completionDocSource === 'UPLOAD') {
      const invalid = uploadedClosingFiles.find(
        ({ file }) => !(file.type === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf'))
      );
      if (invalid) {
        const msg = `Ketentuan sistem: berkas "${invalid.file.name}" wajib berformat PDF (.pdf).`;
        showValidationAlert(msg);
        notify(msg);
        return;
      }
    }
    if (completionDocSource === 'EXISTING' && !selectedExistingDocId) {
      const msg = 'Silakan pilih salah satu dokumen resmi LKBH dari daftar.';
      showValidationAlert(msg);
      notify(msg);
      return;
    }

    setSubmittingCompletion(true);
    try {
      const formData = new FormData();
      formData.append('closingNotes', completionNotes.trim());
      if (completionDocSource === 'UPLOAD') {
        uploadedClosingFiles.forEach(({ file }) => {
          formData.append('files', file);
        });
      } else {
        formData.append('selectedDocId', selectedExistingDocId);
      }

      const res = await fetch(`/api/cases/${currentCase.id}/submit-completion`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentCase((prev) => ({
          ...prev,
          status: 'MENUNGGU_VERIFIKASI_SEKRETARIS',
          closingNotes: completionNotes.trim(),
          closingDocUrl: data.case?.closingDocUrl || prev.closingDocUrl,
          closingDocName: data.case?.closingDocName || (uploadedClosingFiles[0]?.file?.name || prev.closingDocName),
          closingSubmittedAt: new Date().toISOString(),
          closingRejectionReason: null,
        }));
        if (data.case?.documents) {
          setDocs(data.case.documents);
        }
        clearClosingFiles();
        setShowSubmitCompletionModal(false);
        window.dispatchEvent(new Event('lbh:refresh-badges'));
        notify(`${uploadedClosingFiles.length > 1 ? `${uploadedClosingFiles.length} dokumen hasil` : 'Dokumen hasil'} berhasil diajukan ke Sekretaris LKBH untuk verifikasi.`);
      } else {
        notify(`Gagal: ${data.error}`);
      }
    } catch {
      notify('Terjadi kesalahan jaringan saat mengajukan penyelesaian.');
    } finally {
      setSubmittingCompletion(false);
    }
  };

  // Find Legal Opinion document
  const legalOpinionDoc = docs.find(
    (d) =>
      d.fileName?.toLowerCase().includes('legal_opinion') ||
      (d.source === 'CONSULTANT_GENERATED' && d.isGenerated && d.fileName?.toLowerCase().includes('legal'))
  );

  // Find Surat Kuasa document
  const suratKuasaDoc = docs.find(
    (d) => d.fileName?.toLowerCase().includes('surat_kuasa') || d.fileName?.toLowerCase().includes('skk')
  );

  const isConsultationService =
    currentCase.serviceType === 'KONSULTASI_HUKUM' || currentCase.serviceType === 'LEGAL_OPINION';
  const isLitigationService =
    currentCase.serviceType === 'PENDAMPINGAN_HUKUM' ||
    currentCase.serviceType === 'MEDIASI' ||
    currentCase.serviceType === 'PRO_BONO';

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', paddingBottom: 60 }}>
      {/* Back button */}
      <button
        onClick={() => router.back()}
        style={{
          display: 'flex', alignItems: 'center', gap: 6, background: 'none',
          border: 'none', cursor: 'pointer', fontSize: 13, color: '#657068',
          marginBottom: 16, padding: 0,
        }}
      >
        <ArrowLeft size={16} /> Kembali
      </button>

      {/* Case Header Card */}
      <div style={{
        background: '#fff', borderRadius: 12, padding: '24px 28px',
        border: '1px solid var(--line, #e2e6e3)', marginBottom: 20,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <p style={{ fontSize: 18, color: 'var(--primary, #3b4a2e)', fontWeight: 800, letterSpacing: '0.04em', background: '#f0fdf4', padding: '6px 14px', borderRadius: 8, border: '1px solid #bbf7d0', margin: 0 }}>
                {currentCase.code}
              </p>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(currentCase.code);
                  notify('Kode disalin!');
                }}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 6, border: 'none', background: '#f3f4f6', color: '#6b7280', cursor: 'pointer' }}
                title="Salin Kode"
              >
                <Copy size={16} />
              </button>
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1a1f1b', marginBottom: 8, lineHeight: 1.3 }}>
              {currentCase.title}
            </h1>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{
                display: 'inline-block', fontSize: 12, padding: '4px 10px',
                borderRadius: 6,
                background: currentCase.isProBono ? '#ecfdf5' : '#f8fafc',
                color: currentCase.isProBono ? '#047857' : '#475569',
                border: currentCase.isProBono ? '1px solid #a7f3d0' : '1px solid #cbd5e1',
                fontWeight: 600,
              }}>
                {currentCase.isProBono
                  ? 'Kategori: Pro Bono (Cuma-Cuma / Tidak Mampu)'
                  : 'Kategori: Layanan Umum (Mampu)'}
              </span>
              <span style={{
                display: 'inline-block', fontSize: 12, padding: '4px 10px',
                borderRadius: 6, background: currentCase.serviceType ? '#f0fdf4' : '#fef3c7',
                color: currentCase.serviceType ? '#16a34a' : '#92400e',
                fontWeight: 600,
              }}>
                {currentCase.serviceType ? `Layanan: ${serviceLabel(currentCase.serviceType)}` : 'Layanan: Menunggu Penetapan Rapat LBH'}
              </span>
              {currentCase.litigationStage && isLitigationService && (
                <span style={{
                  display: 'inline-block', fontSize: 12, padding: '4px 10px',
                  borderRadius: 6, background: '#eff6ff', color: '#1d4ed8', fontWeight: 600
                }}>
                  Tahapan: {currentCase.litigationStage}
                </span>
              )}
            </div>
          </div>
          <div style={{ textAlign: 'right', fontSize: 12, color: '#657068' }}>
            <div>Diajukan: {new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(currentCase.createdAt))}</div>
          </div>
        </div>

        {/* Assigned Consultant & Sprin Banner */}
        {currentCase.consultant && (
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap',
            gap: 12, marginTop: 18, padding: '12px 16px', background: '#f8fafc',
            borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#3b4a2e', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 13 }}>
                <UserCheck size={18} />
              </div>
              <div>
                <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>
                  Kuasa Hukum / Petugas Ditunjuk
                </span>
                <div style={{ fontWeight: 700, color: '#0f172a' }}>
                  {currentCase.consultant.name} ({currentCase.consultant.type === 'ADVOKAT' ? 'Petugas' : 'Petugas LKBH'})
                </div>
              </div>
            </div>

            {currentCase.sprinNumber && (
              <div style={{ background: '#fff', padding: '6px 12px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12 }}>
                <span style={{ color: '#64748b' }}>Dasar Penugasan: </span>
                <strong style={{ color: '#1e293b' }}>{currentCase.sprinNumber}</strong>
              </div>
            )}
          </div>
        )}

        {/* Client info when seen by Consultant / Admin */}
        {(role === 'CONSULTANT' || role === 'ADMIN') && currentCase.client && (
          <div style={{
            display: 'flex', gap: 10, alignItems: 'center', marginTop: 12,
            padding: '10px 14px', background: '#f9fafb', borderRadius: 8, fontSize: 13,
          }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#e2e6e3', display: 'grid', placeItems: 'center', fontWeight: 600, fontSize: 12 }}>
              {currentCase.client.name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
            </div>
            <div>
              <strong>Klien: {currentCase.client.name}</strong>
              <span style={{ display: 'block', fontSize: 11, color: '#64748b' }}>{currentCase.client.email} {currentCase.client.phone ? `· ${currentCase.client.phone}` : ''}</span>
            </div>
          </div>
        )}
      </div>

      {/* SPOTLIGHT: Legal Opinion Document */}
      {legalOpinionDoc ? (
        <div style={{
          background: 'linear-gradient(135deg, #f0fdf4 0%, #eff6ff 100%)',
          borderRadius: 12, padding: '20px 24px', border: '1px solid #86efac',
          marginBottom: 20, display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', flexWrap: 'wrap', gap: 16,
          boxShadow: '0 4px 14px rgba(22, 163, 74, 0.08)'
        }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: '#16a34a', color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              <FileCheck size={24} />
            </div>
            <div>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#15803d', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                PERMOHONAN DISETUJUI (ACC OLEH LKBH)
              </span>
              <h3 style={{ margin: '2px 0 4px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                Dokumen Legal Opinion Resmi Tersedia
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: '#334155' }}>
                Perkara Anda telah dinyatakan layak menerima bantuan hukum berupa: <strong>{serviceLabel(currentCase.serviceType)}</strong>.
              </p>
            </div>
          </div>
          <FileActionButtons
            docId={legalOpinionDoc.id}
            fileUrl={legalOpinionDoc.fileUrl}
            fileName={legalOpinionDoc.fileName}
            previewLabel="Preview Legal Opinion"
            downloadLabel="Unduh PDF"
            variant="green"
          />
        </div>
      ) : currentCase.status === 'MENUNGGU_DOKUMEN' ? (
        <div style={{
          background: '#fef2f2', borderRadius: 12, padding: '20px 24px',
          border: '1.5px solid #fca5a5', marginBottom: 20, color: '#991b1b',
        }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 14 }}>
            <ShieldAlert size={24} color="#dc2626" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <strong style={{ fontSize: 15, display: 'block', color: '#991b1b' }}>
                Data / Berkas Pengajuan Tidak Sesuai — Menunggu Revisi Anda
              </strong>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#7f1d1d', lineHeight: 1.5 }}>
                Sekretaris LKBH STHM telah memeriksa berkas pengajuan Anda dan menemukan berkas yang kurang atau tidak sesuai. Permohonan ditahan pada tahap validasi awal sampai Anda mengunggah berkas revisi.
              </p>
            </div>
          </div>

          {revisionInfo.flaggedFiles.length > 0 && (
            <div style={{ background: '#fff', border: '1px solid #fecaca', borderRadius: 8, padding: '12px 14px', marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#991b1b', marginBottom: 6 }}>
                Berkas yang Salah / Kurang / Perlu Direvisi:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {revisionInfo.flaggedFiles.map((f) => (
                  <span key={f} style={{ fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' }}>
                    • {f}
                  </span>
                ))}
              </div>
            </div>
          )}

          {revisionInfo.notes && (
            <div style={{ background: '#fff', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: 13, color: '#7f1d1d' }}>
              <strong>Catatan Sekretaris:</strong> {revisionInfo.notes}
            </div>
          )}

          {role === 'CUSTOMER' && (
            <div style={{ background: '#fff', border: '1px solid #fecaca', borderRadius: 10, padding: '14px 16px' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
                Unggah Berkas Revisi / Kekurangan (Wajib PDF):
              </div>
              <DocumentUploader
                caseId={currentCase.id}
                role={role}
                onUploaded={handleUploaded}
                onNotify={notify}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingTop: 10, borderTop: '1px solid #fee2e2' }}>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Total dokumen terlampir saat ini: <strong>{docs.length} berkas</strong>. Setelah mengunggah berkas revisi, klik tombol di samping agar Sekretaris memvalidasi ulang.
                </span>
                <button
                  type="button"
                  disabled={resubmitting}
                  onClick={handleResubmitRevision}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    padding: '10px 18px', borderRadius: 8, border: 'none',
                    background: '#dc2626', color: '#fff', fontSize: 13, fontWeight: 700,
                    cursor: resubmitting ? 'wait' : 'pointer',
                  }}
                >
                  <Send size={15} /> {resubmitting ? 'Mengirim Ulang...' : 'Kirim Ulang Berkas Revisi ke Sekretaris'}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : currentCase.status === 'DIAJUKAN' ? (
        <div style={{
          background: '#fffbeb', borderRadius: 12, padding: '16px 20px',
          border: '1px solid #fde68a', marginBottom: 20, display: 'flex',
          gap: 12, alignItems: 'center', color: '#92400e'
        }}>
          <Clock size={22} style={{ flexShrink: 0 }} />
          <div style={{ fontSize: 13, lineHeight: 1.5 }}>
            <strong>Status Pengajuan: DIAJUKAN (Menunggu Rapat Tim LBH STHM)</strong>
            <span style={{ display: 'block', marginTop: 2, color: '#b45309' }}>
              Uraian kronologi dan dokumen kelayakan Anda sedang dirapatkan oleh tim LBH STHM. Dokumen <strong>Legal Opinion</strong> akan otomatis muncul di sini setelah rapat selesai disetujui.
            </span>
          </div>
        </div>
      ) : null}

      {/* Case Stepper */}
      <div style={{ background: '#fff', borderRadius: 12, padding: '24px 28px', border: '1px solid var(--line, #e2e6e3)', marginBottom: 20 }}>
        <CaseStepper
          status={currentCase.status}
          consultant={currentCase.consultant}
          hasRating={Boolean(currentCase.hasRating)}
          showRatingPrompt={role === 'CUSTOMER'}
        />
      </div>

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 20, borderBottom: '1px solid var(--line, #e2e6e3)' }}>
        {[
          { key: 'layanan', label: 'Layanan & Pendampingan', icon: Scale },
          { key: 'detail', label: 'Kronologi Kasus', icon: ClipboardList },
          { key: 'dokumen', label: `Dokumen (${docs.length})`, icon: FileText },
          { key: 'pesan', label: 'Pesan / Diskusi', icon: Send },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '12px 20px', fontSize: 13, fontWeight: 500,
              background: 'none', border: 'none', cursor: 'pointer',
              color: activeTab === tab.key ? '#16a34a' : '#657068',
              borderBottom: activeTab === tab.key ? '2px solid #16a34a' : '2px solid transparent',
              transition: 'all 0.2s',
            }}
          >
            <tab.icon size={15} /> {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: LAYANAN & PENDAMPINGAN (The Core Legal Workflow) */}
      {activeTab === 'layanan' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Action header for Consultant */}
          {role === 'CONSULTANT' && (
            <div style={{
              background: '#f8fafc', borderRadius: 12, padding: '18px 24px',
              border: '1px solid #cbd5e1', display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', flexWrap: 'wrap', gap: 12
            }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
                  Aksi Petugas LKBH
                </span>
                <h4 style={{ margin: '2px 0 0', fontSize: 15, color: '#0f172a' }}>
                  Workspace Penanganan: {isLitigationService ? 'Litigasi' : 'Non-Litigasi'} · Layanan: Pro Bono
                </h4>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  onClick={() => { setGenerateMode('OTHER'); setShowGenerate(true); }}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '8px 16px', background: '#16a34a', color: '#fff',
                    border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer'
                  }}
                >
                  <FileSignature size={15} /> Buat Dokumen Resmi
                </button>
                {currentCase.status === 'SELESAI' ? (
                  <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '8px 16px', background: '#dcfce7', border: '1px solid #bbf7d0',
                    color: '#15803d', borderRadius: 8, fontSize: 13, fontWeight: 700
                  }}>
                    <CheckCircle2 size={16} /> Perkara Resmi Selesai (ACC)
                  </div>
                ) : currentCase.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS' ? (
                  <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '8px 16px', background: '#fff7ed', border: '1px solid #fed7aa',
                    color: '#c2410c', borderRadius: 8, fontSize: 13, fontWeight: 700
                  }}>
                    <Clock size={16} /> Menunggu Verifikasi Sekretariat
                  </div>
                ) : (
                  <button
                    onClick={() => setShowSubmitCompletionModal(true)}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '8px 16px', background: 'var(--primary, #3b4a2e)', color: '#fff',
                      border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer'
                    }}
                  >
                    <FileCheck size={15} /> Ajukan Dokumen Hasil (Selesaikan Perkara)
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Alert Status Verifikasi Sekretaris */}
          {currentCase.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS' && (
            <div style={{
              background: '#fff7ed', borderRadius: 12, padding: '18px 24px',
              border: '1px solid #fed7aa', display: 'flex', alignItems: 'flex-start',
              gap: 14, boxShadow: '0 2px 8px rgba(194, 65, 12, 0.06)'
            }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: '#ea580c', color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <Clock size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <h4 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700, color: '#9a3412' }}>
                  Dokumen Hasil Telah Diajukan & Menunggu Verifikasi Sekretaris LKBH
                </h4>
                <p style={{ margin: '0 0 8px', fontSize: 13, color: '#431407', lineHeight: 1.5 }}>
                  Dokumen bukti hasil penanganan: <strong>{currentCase.closingDocName || 'Dokumen Hasil'}</strong> telah dikirimkan ke Sekretaris LKBH. Kasus akan resmi tuntas dan masuk ke Buku Induk Dossier setelah dilakukan ACC oleh Sekretariat.
                </p>
                {currentCase.closingNotes && (
                  <div style={{ background: '#fff', padding: '10px 14px', borderRadius: 8, border: '1px solid #fed7aa', fontSize: 12, color: '#7c2d12', marginBottom: currentCase.closingDocUrl ? 10 : 0 }}>
                    <strong>Ringkasan Penanganan yang Diajukan:</strong> {currentCase.closingNotes}
                  </div>
                )}
                {(() => {
                  const closingDocs = docs.filter(
                    (d) =>
                      d.fileUrl === currentCase.closingDocUrl ||
                      /\[dokumen hasil\]|hasil akhir/i.test(d.fileName || '') ||
                      (d.source === 'CONSULTANT_GENERATED' &&
                        !/legal[\s_]*opinion|surat[\s_]*kuasa|skk|somasi|ringkasan/i.test(d.fileName || ''))
                  );
                  if (closingDocs.length > 0) {
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {closingDocs.map((cd) => (
                          <div key={cd.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, background: '#fff', padding: '8px 12px', borderRadius: 8, border: '1px solid #fed7aa' }}>
                            <span style={{ fontSize: 12.5, fontWeight: 600, color: '#0f172a' }}>{cd.fileName}</span>
                            <FileActionButtons
                              docId={cd.id}
                              fileUrl={cd.fileUrl}
                              fileName={cd.fileName}
                              previewLabel="Preview"
                              downloadLabel="Unduh PDF"
                            />
                          </div>
                        ))}
                      </div>
                    );
                  }
                  return currentCase.closingDocUrl ? (
                    <FileActionButtons
                      fileUrl={currentCase.closingDocUrl}
                      fileName={currentCase.closingDocName || 'Dokumen_Hasil.pdf'}
                      previewLabel="Preview Dokumen Hasil"
                      downloadLabel="Unduh PDF"
                    />
                  ) : null;
                })()}
              </div>
            </div>
          )}

          {/* Banner Dokumen Hasil Akhir (Perkara Selesai / ACC Sekretaris) */}
          {currentCase.status === 'SELESAI' && currentCase.closingDocUrl && (
            <div style={{
              background: '#f0fdf4', borderRadius: 12, padding: '18px 24px',
              border: '1px solid #86efac', display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', flexWrap: 'wrap', gap: 14,
            }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#15803d', textTransform: 'uppercase' }}>
                  PERKARA SELESAI (DI-ACC SEKRETARIAT LKBH)
                </span>
                <h4 style={{ margin: '2px 0 4px', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
                  Dokumen Hasil Akhir: {currentCase.closingDocName || 'Dokumen_Hasil.pdf'}
                </h4>
                {currentCase.closingNotes && (
                  <p style={{ margin: 0, fontSize: 12, color: '#334155' }}>{currentCase.closingNotes}</p>
                )}
              </div>
              <FileActionButtons
                fileUrl={currentCase.closingDocUrl}
                fileName={currentCase.closingDocName || 'Dokumen_Hasil.pdf'}
                previewLabel="Preview Dokumen Hasil"
                downloadLabel="Unduh PDF"
                variant="green"
              />
            </div>
          )}

          {/* Alert Penolakan dari Sekretaris (Revisi Diperlukan) */}
          {currentCase.closingRejectionReason && currentCase.status === 'PROSES' && (
            <div style={{
              background: '#fef2f2', borderRadius: 12, padding: '18px 24px',
              border: '1px solid #fecaca', display: 'flex', alignItems: 'flex-start',
              gap: 14, boxShadow: '0 2px 8px rgba(220, 38, 38, 0.06)'
            }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: '#dc2626', color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <ShieldAlert size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <h4 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700, color: '#991b1b' }}>
                  Permintaan Revisi Dokumen Hasil dari Sekretaris LKBH
                </h4>
                <p style={{ margin: '0 0 10px', fontSize: 13, color: '#7f1d1d', lineHeight: 1.5 }}>
                  Catatan Evaluasi Sekretariat: <strong>"{currentCase.closingRejectionReason}"</strong>
                </p>
                {role === 'CONSULTANT' && (
                  <button
                    onClick={() => setShowSubmitCompletionModal(true)}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '8px 16px', background: '#991b1b', color: '#fff',
                      border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer'
                    }}
                  >
                    <FileCheck size={14} /> Ajukan Ulang Berkas Revisi
                  </button>
                )}
              </div>
            </div>
          )}

          {/* SECTION A: KONSULTASI HUKUM / LEGAL ADVICE */}
          <div style={{ background: '#fff', borderRadius: 12, padding: '24px 28px', border: '1px solid var(--line, #e2e6e3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: '#f0fdf4', color: '#16a34a', display: 'grid', placeItems: 'center' }}>
                  <Scale size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                    Catatan Rekomendasi & Arahan Petugas
                  </h3>
                  <span style={{ fontSize: 12, color: '#64748b' }}>
                    Sesuai SOP-04 Pelayanan Non-Litigasi & Analisis Yuridis LKBH STHM
                  </span>
                </div>
              </div>
            </div>

            {role === 'CONSULTANT' ? (
              <div>
                <textarea
                  value={notesInput}
                  onChange={(e) => setNotesInput(filterSafeTextInput(e.target.value, notify))}
                  placeholder="Tuliskan analisis pokok perkara, dasar regulasi, pertimbangan hukum, dan petunjuk langkah konkret yang harus dilakukan klien."
                  rows={6}
                  style={{
                    width: '100%', padding: '12px 16px', borderRadius: 8,
                    border: '1px solid #cbd5e1', fontSize: 13, lineHeight: 1.6,
                    fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box'
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 11, color: notesInput.trim().length < 20 ? '#dc2626' : '#16a34a' }}>
                    Minimal 20 karakter ({notesInput.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
                  </span>
                  <button
                    onClick={handleSaveNotes}
                    disabled={savingNotes}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '8px 18px', background: '#16a34a', color: '#fff',
                      border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer'
                    }}
                  >
                    <CheckCircle2 size={15} /> {savingNotes ? 'Menyimpan...' : 'Simpan & Publikasikan ke Klien'}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{
                background: currentCase.consultationNotes ? '#f8fafc' : '#f9fafb',
                padding: '16px 20px', borderRadius: 8, border: '1px solid #e2e8f0'
              }}>
                {currentCase.consultationNotes ? (
                  <div style={{ fontSize: 14, color: '#1e293b', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                    {currentCase.consultationNotes}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '20px 0', color: '#64748b' }}>
                    <Clock size={28} style={{ margin: '0 auto 8px', color: '#94a3b8' }} />
                    <p style={{ margin: 0, fontSize: 13 }}>
                      Petugas hukum sedang menyusun catatan telaah yuridis dan arahan resmi untuk perkara Anda.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* SECTION B: PENDAMPINGAN HUKUM / LITIGASI (Surat Kuasa & Timeline Sidang) */}
          {isLitigationService && (
            <>
              {/* Surat Kuasa Khusus Spotlight */}
              <div style={{
                background: '#fff', borderRadius: 12, padding: '24px 28px',
                border: '1px solid var(--line, #e2e6e3)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: '#eff6ff', color: '#2563eb', display: 'grid', placeItems: 'center' }}>
                      <FileSignature size={20} />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                        Surat Kuasa Khusus (SKK)
                      </h3>
                      <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>
                        Dasar legalitas formil beracara di hadapan pengadilan & penyidik sesuai Lampiran E LKBH STHM.
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {suratKuasaDoc ? (
                      <>
                        <FileActionButtons
                          docId={suratKuasaDoc.id}
                          fileUrl={suratKuasaDoc.fileUrl}
                          fileName={suratKuasaDoc.fileName}
                          previewLabel="Preview SKK"
                          downloadLabel="Unduh PDF"
                          variant="blue"
                        />
                        {role === 'CONSULTANT' && (
                          <button
                            type="button"
                            disabled={deletingDocId === suratKuasaDoc.id}
                            onClick={() => handleDeleteDoc(suratKuasaDoc)}
                            style={{
                              padding: '6px 10px', borderRadius: 6, border: '1px solid #fecaca',
                              background: '#fef2f2', color: '#b91c1c', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                            }}
                          >
                            {deletingDocId === suratKuasaDoc.id ? 'Membatalkan...' : 'Batalkan / Kirim Ulang'}
                          </button>
                        )}
                      </>
                    ) : role === 'CONSULTANT' ? (
                      <button
                        onClick={() => { setGenerateMode('SKK'); setShowGenerate(true); }}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          background: '#2563eb', color: '#fff', border: 'none',
                          padding: '8px 16px', borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: 'pointer'
                        }}
                      >
                        <Plus size={15} /> Buat Surat Kuasa Khusus (SKK)
                      </button>
                    ) : (
                      <span style={{ fontSize: 12, color: '#64748b', fontStyle: 'italic' }}>
                        Belum diterbitkan oleh petugas
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Bagian Terpisah: 3 Dokumen Resmi Lainnya (Berita Acara Konsultasi, Legal Opinion, Somasi) */}
              {role === 'CONSULTANT' && (
                <div style={{ background: '#fff', borderRadius: 12, padding: '20px 24px', border: '1px solid var(--line, #e2e6e3)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
                        Dokumen Resmi Lainnya (Somasi, Legal Opinion, Berita Acara Konsultasi)
                      </h3>
                      <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                        Terpisah dari SKK. Anda dapat membuat, mem-preview, atau membatalkan hasil unggahan untuk kirim ulang.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setGenerateMode('OTHER'); setShowGenerate(true); }}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        background: '#16a34a', color: '#fff', border: 'none',
                        padding: '8px 14px', borderRadius: 8, fontWeight: 600, fontSize: 12.5, cursor: 'pointer'
                      }}
                    >
                      <Plus size={14} /> Buat / Unggah 3 Dokumen Lainnya
                    </button>
                  </div>
                  {(() => {
                    const otherDocs = docs.filter((d) =>
                      /somasi|ringkasan|berita[\s_]*acara|legal[\s_]*opinion/i.test(d.fileName || '')
                    );
                    if (otherDocs.length === 0) {
                      return <div style={{ fontSize: 12.5, color: '#94a3b8' }}>Belum ada dokumen tambahan yang dibuat.</div>;
                    }
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {otherDocs.map((d) => (
                          <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '8px 12px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                            <span style={{ fontSize: 12.5, fontWeight: 600, color: '#0f172a' }}>{d.fileName}</span>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <FileActionButtons docId={d.id} fileUrl={d.fileUrl} fileName={d.fileName} />
                              <button
                                type="button"
                                disabled={deletingDocId === d.id}
                                onClick={() => handleDeleteDoc(d)}
                                style={{
                                  padding: '5px 10px', borderRadius: 6, border: '1px solid #fecaca',
                                  background: '#fef2f2', color: '#b91c1c', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                                }}
                              >
                                {deletingDocId === d.id ? '...' : 'Batalkan'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Linimasa Agenda Sidang & Litigasi */}
              <div style={{ background: '#fff', borderRadius: 12, padding: '24px 28px', border: '1px solid var(--line, #e2e6e3)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                      Linimasa Agenda Sidang Berjenjang & Pendampingan ({litigationHearings.length})
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                      Transparansi jenjang peradilan (Tingkat Pertama → Banding → Kasasi → PK) dan tahapan persidangan.
                    </p>
                  </div>

                  {role === 'CONSULTANT' && (
                    <button
                      disabled={!suratKuasaDoc}
                      onClick={() => {
                        if (!suratKuasaDoc) {
                          notify('Buat Surat Kuasa Khusus (SKK) terlebih dahulu sebelum menambah agenda sidang.');
                          return;
                        }
                        setShowAddHearing(true);
                      }}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        background: suratKuasaDoc ? '#3b82f6' : '#94a3b8', color: '#fff', border: 'none',
                        padding: '6px 14px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                        cursor: suratKuasaDoc ? 'pointer' : 'not-allowed',
                      }}
                    >
                      <Plus size={14} /> {suratKuasaDoc ? 'Tambah Agenda' : 'Buat SKK Dulu'}
                    </button>
                  )}
                </div>

                {/* Stepper 4 Jenjang Peradilan */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: 8,
                  marginBottom: 18,
                  padding: '12px 14px',
                  background: '#f8fafc',
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                }}>
                  {COURT_LEVELS.map((lvl, idx) => {
                    const countAtLevel = litigationHearings.filter(
                      (h) => (h.courtLevel || 'TINGKAT_PERTAMA') === lvl.key
                    ).length;
                    const isPassed = highestCourtIdx > idx;
                    const isActive = highestCourtIdx === idx;
                    return (
                      <div
                        key={lvl.key}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 8,
                          background: isActive ? '#eff6ff' : isPassed ? '#f0fdf4' : '#fff',
                          border: isActive
                            ? '1.5px solid #2563eb'
                            : isPassed
                              ? '1px solid #86efac'
                              : '1px solid #e2e8f0',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                          <span style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: isActive ? '#1d4ed8' : isPassed ? '#15803d' : '#64748b',
                          }}>
                            {idx + 1}. {lvl.short}
                          </span>
                          {countAtLevel > 0 && (
                            <span style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '1px 6px',
                              borderRadius: 999,
                              background: isActive ? '#2563eb' : '#16a34a',
                              color: '#fff',
                            }}>
                              {countAtLevel}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>
                          {isActive ? 'Jenjang Berjalan' : isPassed ? 'Terlewati' : 'Belum Memasuki'}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {litigationHearings.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '30px 20px', background: '#f8fafc', borderRadius: 8, border: '1px dashed #cbd5e1' }}>
                    <Calendar size={32} style={{ color: '#94a3b8', margin: '0 auto 8px' }} />
                    <p style={{ margin: 0, fontSize: 13, color: '#64748b', fontWeight: 500 }}>
                      Belum ada agenda sidang atau pemeriksaan yang dijadwalkan.
                    </p>
                    {role === 'CONSULTANT' && (
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: '#94a3b8' }}>
                        Gunakan tombol di atas untuk mencatat jadwal sidang berjenjang atau pendampingan BAP.
                      </p>
                    )}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {litigationHearings.map((h, idx) => (
                      <div
                        key={h.id || idx}
                        style={{
                          display: 'flex', gap: 16, padding: '16px 20px',
                          background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0',
                          alignItems: 'flex-start'
                        }}
                      >
                        <div style={{
                          minWidth: 90, textAlign: 'center', padding: '6px 10px',
                          background: '#fff', borderRadius: 6, border: '1px solid #cbd5e1'
                        }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#3b82f6' }}>
                            {new Date(h.date).toLocaleDateString('id-ID', { month: 'short' }).toUpperCase()}
                          </div>
                          <div style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
                            {new Date(h.date).getDate()}
                          </div>
                          <div style={{ fontSize: 10, color: '#64748b' }}>
                            {new Date(h.date).getFullYear()}
                          </div>
                        </div>

                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
                            <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
                              {h.title}
                            </h4>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              <span style={{ fontSize: 11, background: '#1e293b', color: '#fff', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>
                                {getCourtLevelLabel(h.courtLevel || 'TINGKAT_PERTAMA')}
                              </span>
                              {h.caseTrack && (
                                <span style={{
                                  fontSize: 11,
                                  background: h.caseTrack === 'PIDANA' ? '#fef2f2' : '#f0fdf4',
                                  color: h.caseTrack === 'PIDANA' ? '#991b1b' : '#166534',
                                  padding: '2px 8px',
                                  borderRadius: 4,
                                  fontWeight: 600,
                                  border: `1px solid ${h.caseTrack === 'PIDANA' ? '#fecaca' : '#bbf7d0'}`,
                                }}>
                                  {h.caseTrack === 'PIDANA' ? 'Pidana' : 'Perdata'}
                                </span>
                              )}
                              {h.stage && (
                                <span style={{ fontSize: 11, background: '#eff6ff', color: '#1e40af', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                                  {h.stage}
                                </span>
                              )}
                            </div>
                          </div>

                          {h.location && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#64748b', marginBottom: 6 }}>
                              <MapPin size={13} /> {h.location}
                            </div>
                          )}

                          {h.notes && (
                            <p style={{ margin: 0, fontSize: 13, color: '#334155', lineHeight: 1.5, background: '#fff', padding: '8px 12px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                              {h.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: KRONOLOGI KASUS */}
      {activeTab === 'detail' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Info Kategori Permohonan */}
          <div style={{
            background: currentCase.isProBono ? '#f0fdf4' : '#f8fafc',
            border: currentCase.isProBono ? '1px solid #bbf7d0' : '1px solid #e2e8f0',
            borderRadius: 12, padding: '16px 20px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12
          }}>
            <div>
              <span style={{ fontSize: 11, fontWeight: 700, color: currentCase.isProBono ? '#166534' : '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Kategori Permohonan
              </span>
              <h4 style={{ margin: '2px 0 0', fontSize: 15, fontWeight: 700, color: currentCase.isProBono ? '#14532d' : '#0f172a' }}>
                {currentCase.isProBono ? 'Bantuan Hukum Pro Bono (Masyarakat Tidak Mampu)' : 'Layanan Hukum Umum (Masyarakat Mampu)'}
              </h4>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748b' }}>
                {currentCase.isProBono
                  ? 'Berkas verifikasi mencakup KTP, Surat Keterangan Tidak Mampu (SKTM), dan Dokumen Pendukung Perkara.'
                  : 'Berkas verifikasi mencakup KTP dan Dokumen Pendukung Perkara.'}
              </p>
            </div>
            <div style={{
              padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600,
              background: currentCase.isProBono ? '#dcfce7' : '#e2e8f0',
              color: currentCase.isProBono ? '#15803d' : '#334155'
            }}>
              {currentCase.isProBono ? 'Bebas Biaya / Pro Bono' : 'Jalur Umum'}
            </div>
          </div>

          <div style={{ background: '#fff', borderRadius: 12, padding: '24px 28px', border: '1px solid var(--line, #e2e6e3)' }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12, color: '#1a1f1b' }}>Deskripsi Perkara & Kronologi</h2>
            <p style={{ fontSize: 14, color: '#3a4a3d', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
              {currentCase.description || 'Tidak ada deskripsi.'}
            </p>
          </div>
        </div>
      )}

      {/* TAB 3: DOKUMEN */}
      {activeTab === 'dokumen' && (
        <div style={{ background: '#fff', borderRadius: 12, padding: '24px 28px', border: '1px solid var(--line, #e2e6e3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, color: '#1a1f1b' }}>Dokumen Bukti Kelayakan & Berkas Perkara</h2>
            {(role === 'CONSULTANT' || role === 'ADMIN') && (
              <button
                onClick={() => setShowGenerate(true)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '8px 16px', fontSize: 13, fontWeight: 500,
                  background: '#16a34a', color: '#fff',
                  border: 'none', borderRadius: 8, cursor: 'pointer',
                }}
              >
                <FileSignature size={14} /> Buat Dokumen Resmi
              </button>
            )}
          </div>

          {/* Upload form */}
          <DocumentUploader
            caseId={currentCase.id}
            role={role}
            onUploaded={handleUploaded}
            onNotify={notify}
          />

          {/* Document list */}
          <DocumentList docs={docs} flaggedFiles={currentCase.status === 'MENUNGGU_DOKUMEN' ? revisionInfo.flaggedFiles : []} onNotify={notify} />
        </div>
      )}

      {/* TAB 4: PESAN & DISKUSI */}
      {activeTab === 'pesan' && (
        <div style={{ background: '#fff', borderRadius: 12, padding: '24px 28px', border: '1px solid var(--line, #e2e6e3)' }}>
          <ChatThread caseId={currentCase.id} user={user} role={role} />
        </div>
      )}

      {/* Modal: Tambah Agenda Sidang */}
      {showAddHearing && (
        <div className="modal-backdrop" onMouseDown={() => setShowAddHearing(false)}>
          <form
            className="modal auth-card"
            onSubmit={handleAddHearing}
            noValidate
            onMouseDown={(e) => e.stopPropagation()}
            style={{ maxWidth: 520 }}
          >
            <div className="modal-head">
              <div>
                <p className="eyebrow">AGENDA PERSIDANGAN</p>
                <h2>Tambah Agenda Sidang / Pemeriksaan</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setShowAddHearing(false)} aria-label="Tutup">
                <X size={19} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 14 }}>
              <label>
                Judul Agenda Sidang
                <input
                  type="text"
                  required
                  placeholder="Misal: Sidang I Mediasi atau Pemeriksaan BAP Saksi"
                  value={newHearing.title}
                  onChange={(e) => setNewHearing({ ...newHearing, title: filterSafeTextInput(e.target.value, notify) })}
                />
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label>
                  Tingkat Peradilan
                  <select
                    value={newHearing.courtLevel}
                    onChange={(e) => {
                      const nextLevel = e.target.value;
                      const nextStages = getStagesForLevel(nextLevel, newHearing.caseTrack);
                      setNewHearing({ ...newHearing, courtLevel: nextLevel, stage: nextStages[0] });
                    }}
                  >
                    {COURT_LEVELS.map((lvl) => (
                      <option key={lvl.key} value={lvl.key}>{lvl.label}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Jalur Perkara
                  <select
                    value={newHearing.caseTrack}
                    onChange={(e) => {
                      const nextTrack = e.target.value;
                      const nextStages = getStagesForLevel(newHearing.courtLevel, nextTrack);
                      setNewHearing({ ...newHearing, caseTrack: nextTrack, stage: nextStages[0] });
                    }}
                  >
                    {CASE_TRACKS.map((tr) => (
                      <option key={tr.key} value={tr.key}>{tr.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label>
                  Tanggal Agenda
                  <input
                    type="date"
                    required
                    min={minNextHearingDate || undefined}
                    value={newHearing.date}
                    onChange={(e) => setNewHearing({ ...newHearing, date: e.target.value })}
                  />
                  {minNextHearingDate && (
                    <span style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                      Minimal tanggal: {minNextHearingDate} (harus setelah agenda terakhir)
                    </span>
                  )}
                </label>

                <label>
                  Tahapan Beracara
                  <select
                    value={newHearing.stage}
                    onChange={(e) => setNewHearing({ ...newHearing, stage: e.target.value })}
                  >
                    {availableStages.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                Lokasi Sidang / Kantor
                <input
                  type="text"
                  placeholder="Misal: Pengadilan Negeri Jakarta Timur"
                  value={newHearing.location}
                  onChange={(e) => setNewHearing({ ...newHearing, location: filterSafeTextInput(e.target.value, notify) })}
                />
              </label>

              <label>
                Catatan Hasil / Instruksi Sidang
                <textarea
                  rows={3}
                  placeholder="Misal: Klien diwajibkan hadir membawa KTP asli, berkas jawaban telah diserahkan."
                  value={newHearing.notes}
                  onChange={(e) => setNewHearing({ ...newHearing, notes: filterSafeTextInput(e.target.value, notify) })}
                />
              </label>

              <button
                type="submit"
                disabled={savingHearing}
                className="button primary full"
                style={{ background: '#3b82f6', color: '#fff', marginTop: 10 }}
              >
                {savingHearing ? 'Menyimpan...' : 'Simpan Agenda Sidang'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Generate Document Modal */}
      {showGenerate && (
        <GenerateDocumentModal
          caseId={currentCase.id}
          mode={generateMode}
          onClose={() => setShowGenerate(false)}
          onGenerated={handleGenerated}
          onNotify={notify}
        />
      )}

      {/* Modal Pengajuan Dokumen Hasil & Penyelesaian Perkara */}
      {showSubmitCompletionModal && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            display: 'grid', placeItems: 'center', padding: 20, zIndex: 1000,
          }}
          onClick={() => setShowSubmitCompletionModal(false)}
        >
          <div
            style={{
              background: '#fff', borderRadius: 14, padding: '26px 28px',
              width: '100%', maxWidth: 680, boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
              maxHeight: '90vh', overflowY: 'auto'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f0fdf4', color: '#16a34a', display: 'grid', placeItems: 'center' }}>
                  <FileCheck size={22} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0f172a' }}>
                    Ajukan Dokumen Hasil & Penyelesaian Perkara
                  </h3>
                  <span style={{ fontSize: 12, color: '#64748b' }}>
                    SOP-06: Penutupan Berkas Perkara LKBH STHM
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowSubmitCompletionModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.5, marginBottom: 18 }}>
              Lampirkan dokumen bukti penyelesaian penanganan hukum (seperti Berita Acara Mediasi, Akta Perdamaian, Salinan Putusan, atau Laporan Akhir Konsultasi). Berkas ini akan dikirimkan kepada <strong>Sekretaris LKBH</strong> untuk penelaahan administrasi dan persetujuan (ACC).
            </p>

            <form onSubmit={handleSubmitCompletion} noValidate>
              {/* Pilihan Sumber Dokumen Hasil */}
              <div style={{ marginBottom: 18 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 8 }}>
                  Pilihan Sumber Dokumen Hasil: <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', color: '#1e293b' }}>
                    <input
                      type="radio"
                      name="docSource"
                      value="UPLOAD"
                      checked={completionDocSource === 'UPLOAD'}
                      onChange={() => setCompletionDocSource('UPLOAD')}
                    />
                    <strong>Unggah Berkas Baru (PDF)</strong>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', color: '#1e293b' }}>
                    <input
                      type="radio"
                      name="docSource"
                      value="EXISTING"
                      checked={completionDocSource === 'EXISTING'}
                      onChange={() => {
                        setCompletionDocSource('EXISTING');
                        if (!selectedExistingDocId && docs.length > 0) {
                          setSelectedExistingDocId(docs[0].id);
                        }
                      }}
                    />
                    <strong>Pilih Dokumen yang Sudah Ada</strong>
                  </label>
                </div>
              </div>

              {/* Input File Upload (Multi-PDF + Preview Sebelum Kirim) */}
              {completionDocSource === 'UPLOAD' ? (
                <div style={{
                  marginBottom: 18, padding: '16px 18px', background: '#f8fafc',
                  borderRadius: 10, border: '1px dashed #cbd5e1'
                }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                    Unggah File Berkas Bukti Hasil (Bisa lebih dari 1 file PDF): <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple
                    onChange={handleAddClosingFiles}
                    style={{ fontSize: 13, width: '100%' }}
                  />
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                    Anda dapat memilih beberapa file PDF sekaligus atau menambahkan file PDF lagi sebelum dikirim.
                  </div>

                  {uploadedClosingFiles.length > 0 && (
                    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#166534' }}>
                        {uploadedClosingFiles.length} Berkas PDF Siap Dikirim (Klik Preview untuk memeriksa isi):
                      </div>
                      {uploadedClosingFiles.map((item, idx) => (
                        <div
                          key={`${item.file.name}-${idx}`}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            flexWrap: 'wrap',
                            padding: '8px 10px',
                            borderRadius: 8,
                            background: previewClosingIdx === idx ? '#eff6ff' : '#fff',
                            border: `1px solid ${previewClosingIdx === idx ? '#93c5fd' : '#e2e8f0'}`,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setPreviewClosingIdx(idx)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              textAlign: 'left',
                              cursor: 'pointer',
                              flex: 1,
                              minWidth: 0,
                            }}
                          >
                            <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {idx + 1}. {item.file.name}
                            </div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>
                              {(item.file.size / 1024).toFixed(1)} KB · Klik untuk preview di bawah
                            </div>
                          </button>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <FileActionButtons
                              fileUrl={item.previewUrl}
                              fileName={item.file.name}
                              previewLabel="Layar Penuh"
                              downloadLabel="Unduh"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveClosingFile(idx)}
                              title="Hapus file ini"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 26,
                                height: 26,
                                borderRadius: 6,
                                border: '1px solid #fecaca',
                                background: '#fef2f2',
                                color: '#dc2626',
                                cursor: 'pointer',
                              }}
                            >
                              <X size={13} />
                            </button>
                          </div>
                        </div>
                      ))}

                      {uploadedClosingFiles[previewClosingIdx] && (
                        <div style={{ marginTop: 6, border: '1px solid #bfdbfe', borderRadius: 8, overflow: 'hidden', background: '#fff' }}>
                          <div style={{ padding: '6px 10px', background: '#eff6ff', borderBottom: '1px solid #bfdbfe', fontSize: 11.5, fontWeight: 700, color: '#1e40af' }}>
                            Preview PDF: {uploadedClosingFiles[previewClosingIdx].file.name}
                          </div>
                          <iframe
                            src={uploadedClosingFiles[previewClosingIdx].previewUrl}
                            title={`Preview ${uploadedClosingFiles[previewClosingIdx].file.name}`}
                            style={{ width: '100%', height: 280, border: 'none', display: 'block' }}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ marginBottom: 18 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                    Pilih Dokumen Resmi dari Daftar Berkas Perkara: <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  {docs.length === 0 ? (
                    <p style={{ fontSize: 12, color: '#dc2626', margin: 0 }}>
                      Belum ada dokumen yang dibuat pada perkara ini. Silakan gunakan opsi unggah berkas baru.
                    </p>
                  ) : (
                    <select
                      value={selectedExistingDocId}
                      onChange={(e) => setSelectedExistingDocId(e.target.value)}
                      required={completionDocSource === 'EXISTING'}
                      style={{
                        width: '100%', padding: '10px 12px', borderRadius: 8,
                        border: '1px solid #cbd5e1', fontSize: 13, background: '#fff'
                      }}
                    >
                      <option value="">-- Pilih Dokumen Resmi --</option>
                      {docs.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.fileName} ({d.source})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Ringkasan Laporan Akhir */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  Ringkasan Laporan Hasil Penanganan Perkara: <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <textarea
                  rows={4}
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(filterSafeTextInput(e.target.value, notify))}
                  placeholder="Jelaskan ringkasan hasil akhir konsultasi atau pendampingan, putusan majelis hakim, kesepakatan damai mediasi, atau solusi hukum yang telah dicapai."
                  required
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 8,
                    border: '1px solid #cbd5e1', fontSize: 13, lineHeight: 1.5,
                    fontFamily: 'inherit', boxSizing: 'border-box'
                  }}
                />
                <span style={{ fontSize: 11, color: completionNotes.trim().length < 10 ? '#dc2626' : '#16a34a', display: 'block', marginTop: 4 }}>
                  Minimal 10 karakter ({completionNotes.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
                </span>
              </div>

              {/* Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowSubmitCompletionModal(false)}
                  disabled={submittingCompletion}
                  style={{
                    background: 'none', border: '1px solid #cbd5e1',
                    padding: '8px 16px', borderRadius: 8, fontSize: 13,
                    color: '#64748b', cursor: 'pointer', fontWeight: 600
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingCompletion}
                  style={{
                    background: 'var(--primary, #3b4a2e)', color: '#fff',
                    border: 'none', padding: '9px 18px', borderRadius: 8,
                    fontSize: 13, fontWeight: 600, cursor: 'pointer',
                    display: 'inline-flex', alignItems: 'center', gap: 8
                  }}
                >
                  <Send size={15} />
                  {submittingCompletion ? 'Mengirimkan...' : 'Kirim Berkas ke Sekretaris LKBH'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {notice && (() => {
        const isErr = /gagal|wajib|kurang|karakter|ketentuan|silakan|dilarang|tidak/i.test(notice);
        return (
          <div style={{
            position: 'fixed', bottom: 24, right: 24, zIndex: 1000,
            background: isErr ? '#dc2626' : '#16a34a', color: '#fff',
            border: `1px solid ${isErr ? '#991b1b' : '#15803d'}`,
            padding: '12px 20px', borderRadius: 10, fontSize: 13, fontWeight: 600,
            boxShadow: isErr ? '0 6px 24px rgba(220,38,38,0.35)' : '0 4px 20px rgba(0,0,0,0.15)',
          }}>
            {notice}
          </div>
        );
      })()}
    </div>
  );
}
