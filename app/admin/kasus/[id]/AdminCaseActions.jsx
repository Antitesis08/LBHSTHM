'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileCheck, UserPlus, XCircle, Clock, CheckCircle2, AlertTriangle, FileText, Upload, GraduationCap } from 'lucide-react';
import FileActionButtons from '../../../../src/components/FileActionButtons';
import { showToast } from '../../../../src/components/GlobalToast';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../../lib/inputSanitizer';

function isLitigasiConsultant(c) {
  const hay = `${c?.division || ''} ${c?.type || ''} ${(c?.specialization || []).join(' ')}`.toUpperCase();
  return hay.includes('LITIGASI') && !hay.includes('NON_LITIGASI') && !hay.includes('NON-LITIGASI');
}

export default function AdminCaseActions({ caseData, consultants, paralegals = [] }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // Rejection State
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  // Case Classification State (Kategori Litigasi/Non-Litigasi & Bidang Pidana/Perdata)
  const [savedCategory, setSavedCategory] = useState(caseData.caseCategory || '');
  const [draftCategory, setDraftCategory] = useState(caseData.caseCategory || '');
  const [savedLawField, setSavedLawField] = useState(caseData.lawField || '');
  const [draftLawField, setDraftLawField] = useState(() => {
    if (!caseData.lawField) return '';
    return ['PIDANA', 'PERDATA'].includes(caseData.lawField) ? caseData.lawField : 'LAINNYA';
  });
  const [customLawField, setCustomLawField] = useState(() =>
    caseData.lawField && !['PIDANA', 'PERDATA'].includes(caseData.lawField) ? caseData.lawField : ''
  );

  // Assignment State (mendukung > 1 Advokat / Petugas)
  const initialAdvocateIds = Array.from(
    new Set([
      ...((caseData.caseAdvocates || []).map((ca) => ca.consultant?.id).filter(Boolean)),
      ...(caseData.consultant?.id ? [caseData.consultant.id] : []),
    ])
  );
  const [petugasFilter, setPetugasFilter] = useState(caseData.caseCategory || 'ALL'); // 'ALL' | 'LITIGASI' | 'NON_LITIGASI'
  const [selectedConsultantIds, setSelectedConsultantIds] = useState(initialAdvocateIds);
  const [attachSuratTugas, setAttachSuratTugas] = useState(Boolean(caseData.powerOfAttorneyUrl));
  const [showReassign, setShowReassign] = useState(false);

  const toggleConsultantSelection = (id) => {
    setSelectedConsultantIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const assignedAdvocateLabels =
    (caseData.caseAdvocates || []).length > 0
      ? caseData.caseAdvocates.map((ca) => ca.consultant?.user?.name).filter(Boolean)
      : caseData.consultant?.user?.name
      ? [caseData.consultant.user.name]
      : [];

  const assignedPractitionerList = (() => {
    const map = new Map();
    (caseData.casePractitioners || []).forEach((cp) => {
      if (cp.practitioner) map.set(cp.practitioner.id, cp.practitioner);
    });
    if (caseData.practitioner && !map.has(caseData.practitioner.id)) {
      map.set(caseData.practitioner.id, caseData.practitioner);
    }
    return Array.from(map.values());
  })();

  const effectiveFilter = savedCategory || petugasFilter;
  const filteredConsultants = (consultants || []).filter((c) => {
    if (effectiveFilter === 'LITIGASI') return isLitigasiConsultant(c);
    if (effectiveFilter === 'NON_LITIGASI') return !isLitigasiConsultant(c);
    return true;
  });

  const suratTugasUrl = caseData.powerOfAttorneyUrl
    ? caseData.powerOfAttorneyUrl.startsWith('/') || caseData.powerOfAttorneyUrl.startsWith('http')
      ? caseData.powerOfAttorneyUrl
      : `/${caseData.powerOfAttorneyUrl}`
    : '';

  // Paralegal Assignment State
  const [selectedParalegalId, setSelectedParalegalId] = useState(caseData.paralegal?.id || '');
  const [assignedParalegal, setAssignedParalegal] = useState(caseData.paralegal || null);

  // Sebar Legal Opinion State
  const [loTargets, setLoTargets] = useState(() => {
    const init = ['PEMBINA', 'PENGAWAS'];
    if (caseData.consultant?.id) init.push('CONSULTANT');
    if (caseData.paralegal?.id) init.push('PARALEGAL');
    return init;
  });
  const [loDistNotes, setLoDistNotes] = useState('');
  const [distributingLo, setDistributingLo] = useState(false);

  const legalOpinionDoc =
    (caseData.documents || []).find((d) => /legal opinion ketua sthm/i.test(d.fileName || '')) ||
    (caseData.documents || []).find((d) => /legal[\s_]*opinion/i.test(d.fileName || '')) ||
    null;

  const legalOpinionUrl = legalOpinionDoc?.fileUrl
    ? legalOpinionDoc.fileUrl.startsWith('/') || legalOpinionDoc.fileUrl.startsWith('http')
      ? legalOpinionDoc.fileUrl
      : `/${legalOpinionDoc.fileUrl}`
    : '';

  const toggleLoTarget = (key) => {
    setLoTargets((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleDistributeLo = async (e) => {
    e?.preventDefault();
    if (!legalOpinionDoc) {
      notify('Belum ada dokumen PDF Legal Opinion untuk disebarkan.', 'error');
      return;
    }
    if (loTargets.length === 0) {
      const msg = 'Pilih minimal satu penerima sebaran Legal Opinion.';
      showValidationAlert(msg);
      notify(msg, 'error');
      return;
    }
    const notesErr = validateSafeText(loDistNotes, { label: 'Catatan sebaran Legal Opinion', minLength: 5, required: false });
    if (notesErr) {
      showValidationAlert(notesErr);
      notify(notesErr, 'error');
      return;
    }

    setDistributingLo(true);
    try {
      const res = await fetch(`/api/cases/${caseData.id}/distribute-lo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: legalOpinionDoc.id,
          targets: loTargets,
          notes: loDistNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyebarkan Legal Opinion.');
      notify(data.message, 'success');
      setLoDistNotes('');
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan saat menyebarkan Legal Opinion.', 'error');
    } finally {
      setDistributingLo(false);
    }
  };

  // ACC + Legal Opinion State
  const [showAccModal, setShowAccModal] = useState(false);
  const [selectedServiceType, setSelectedServiceType] = useState(caseData.serviceType || 'PENDAMPINGAN_HUKUM');
  const [loNotes, setLoNotes] = useState('');
  const [customLoFile, setCustomLoFile] = useState(null);

  const notify = (text, type = 'info') => {
    showToast(text, type, 4500);
  };

  // 1. Action: ACC Kasus & Terbitkan Legal Opinion
  const handleAccAndGenerateLO = async () => {
    const loErr = validateSafeText(loNotes, {
      label: 'Catatan rapat',
      minLength: 10,
      required: false,
    });
    if (loErr) {
      showValidationAlert(loErr);
      notify(loErr, 'error');
      return;
    }
    setLoading(true);
    notify('Memproses persetujuan rapat & penerbitan Legal Opinion...', 'info');

    try {
      // Step A: Upload custom LO file if provided, otherwise auto-generate from PDF template
      if (customLoFile) {
        const formData = new FormData();
        formData.append('file', customLoFile);
        formData.append('source', 'CONSULTANT_GENERATED');

        const uploadRes = await fetch(`/api/cases/${caseData.id}/documents`, {
          method: 'POST',
          body: formData,
        });
        if (!uploadRes.ok) {
          throw new Error('Gagal mengunggah file Legal Opinion.');
        }
      } else {
        // Auto-generate official Legal Opinion PDF
        const genRes = await fetch(`/api/cases/${caseData.id}/generate-doc`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            templateType: 'LEGAL_OPINION',
            notes: loNotes,
          }),
        });
        const genData = await genRes.json();
        if (!genRes.ok) {
          throw new Error(genData.error || 'Gagal membuat dokumen Legal Opinion.');
        }
      }

      // Step B: Update Case Status to DIVERIFIKASI (Approved/ACC) with decided serviceType
      const statusRes = await fetch(`/api/cases/${caseData.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'DIVERIFIKASI',
          serviceType: selectedServiceType,
        }),
      });
      const statusData = await statusRes.json();
      if (!statusRes.ok) {
        throw new Error(statusData.error || 'Gagal memperbarui status kasus.');
      }

      notify('Permohonan berhasil di-ACC dan Dokumen Legal Opinion telah diterbitkan!', 'success');
      setShowAccModal(false);
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // 2. Action: Tolak Kasus
  const handleReject = async () => {
    const reasonErr = validateSafeText(rejectionReason, {
      label: 'Alasan penolakan rapat',
      minLength: 10,
    });
    if (reasonErr) {
      showValidationAlert(reasonErr);
      notify(reasonErr, 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/cases/${caseData.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'DITOLAK', reason: rejectionReason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menolak kasus.');
      }

      notify('Kasus telah ditolak sesuai hasil rapat evaluasi.', 'info');
      setShowRejectForm(false);
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // 3. Action: Penugasan Tim Advokat (>1 Petugas) (syarat wajib: Surat Perintah (SPRIN) PDF dari Sekretaris dicantumkan)
  const handleAssignConsultant = async (e) => {
    e?.preventDefault();
    if (!suratTugasUrl) {
      notify('Akses penugasan terkunci. Menunggu Sekretaris mengunggah PDF Surat Perintah (SPRIN).', 'error');
      return;
    }
    if (!attachSuratTugas) {
      notify('Centang kotak pencantuman Surat Perintah (SPRIN) terlebih dahulu.', 'error');
      return;
    }
    if (selectedConsultantIds.length === 0) {
      notify('Pilih minimal satu Advokat / Petugas yang akan ditugaskan.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/cases/${caseData.id}/assign`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consultantIds: selectedConsultantIds,
          attachSuratTugas: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menugaskan advokat.');
      }

      notify(
        `${selectedConsultantIds.length} Advokat berhasil ditugaskan. Notifikasi telah dikirim ke Divisi Klinik Hukum untuk menugaskan mahasiswa praktikan.`,
        'success'
      );
      setShowReassign(false);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // 4. Action: Tugaskan / Batalkan Paralegal Tersertifikasi
  const handleAssignParalegal = async (e) => {
    e?.preventDefault();
    if (!selectedParalegalId) {
      notify('Pilih paralegal tersertifikasi terlebih dahulu.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/paralegal/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: caseData.id, paralegalId: selectedParalegalId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menugaskan paralegal.');
      }

      const assigned = paralegals.find((p) => p.id === selectedParalegalId);
      setAssignedParalegal(assigned || { name: 'Paralegal Tersertifikasi' });
      notify('Paralegal tersertifikasi berhasil ditugaskan untuk asistensi perkara!', 'success');
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelParalegal = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/paralegal/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: caseData.id, action: 'CANCEL' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membatalkan penugasan paralegal.');
      setAssignedParalegal(null);
      setSelectedParalegalId('');
      notify('Penugasan paralegal berhasil dibatalkan.', 'info');
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCategory = async (nextCategory) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/cases/${caseData.id}/assign`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'UPDATE_CLASSIFICATION', caseCategory: nextCategory }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan kategori kasus.');
      const val = data.case?.caseCategory || '';
      setSavedCategory(val);
      setDraftCategory(val);
      setPetugasFilter(val || 'ALL');
      setSelectedConsultantIds([]);
      notify(val ? `Kategori kasus ditetapkan: ${val === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}.` : 'Penetapan kategori kasus dibatalkan.', val ? 'success' : 'info');
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const formatLawFieldLabel = (val) => {
    if (!val) return '-';
    if (val === 'PIDANA') return 'Pidana';
    if (val === 'PERDATA') return 'Perdata';
    return val;
  };

  const handleSaveLawField = async (nextField) => {
    const payloadField =
      nextField === 'LAINNYA' ? customLawField.trim() : nextField;

    if (nextField === 'LAINNYA' && payloadField.length < 2) {
      notify('Tuliskan bidang hukum perkara minimal 2 karakter.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/cases/${caseData.id}/assign`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'UPDATE_CLASSIFICATION', lawField: payloadField }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan bidang hukum.');
      const val = data.case?.lawField || '';
      setSavedLawField(val);
      if (!val) {
        setDraftLawField('');
        setCustomLawField('');
      } else if (['PIDANA', 'PERDATA'].includes(val)) {
        setDraftLawField(val);
        setCustomLawField('');
      } else {
        setDraftLawField('LAINNYA');
        setCustomLawField(val);
      }
      notify(val ? `Bidang hukum ditetapkan: ${formatLawFieldLabel(val)}.` : 'Penetapan bidang hukum dibatalkan.', val ? 'success' : 'info');
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* TAHAP 1: Kasus DIAJUKAN (Menunggu Rapat LBH STHM) */}
      {caseData.status === 'DIAJUKAN' && (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 24, marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: '#fef3c7', color: '#92400e', display: 'grid', placeItems: 'center' }}>
              <Clock size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Evaluasi Rapat Internal & Uji Kelayakan Perkara</h2>
              <span style={{ fontSize: 12, color: '#657068' }}>Status Kasus: DIAJUKAN (Menunggu Keputusan LBH)</span>
            </div>
          </div>

          <p style={{ fontSize: 13, color: '#4b5563', lineHeight: 1.5, marginBottom: 20 }}>
            Periksa berkas bukti yang dilampirkan klien di bawah. Berdasarkan hasil rapat tim LBH STHM, tentukan apakah permohonan ini <strong>layak</strong> mendapatkan bantuan hukum (di-ACC dengan menerbitkan dokumen Legal Opinion) atau <strong>ditolak</strong>.
          </p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowAccModal(true)}
              disabled={loading}
              style={{
                background: '#16a34a',
                color: '#fff',
                border: 'none',
                padding: '10px 20px',
                borderRadius: 8,
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: 13,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <FileCheck size={16} /> ACC Permohonan & Terbitkan Legal Opinion
            </button>

            <button
              type="button"
              onClick={() => setShowRejectForm(!showRejectForm)}
              disabled={loading}
              style={{
                background: '#dc2626',
                color: '#fff',
                border: 'none',
                padding: '10px 20px',
                borderRadius: 8,
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: 13,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <XCircle size={16} /> {showRejectForm ? 'Batal Tolak' : 'Tolak Permohonan'}
            </button>
          </div>

          {/* Form Penolakan */}
          {showRejectForm && (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #f3f4f6' }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#374151' }}>
                Alasan Penolakan Hasil Rapat
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(filterSafeTextInput(e.target.value, (m) => notify(m, 'error')))}
                placeholder="Tuliskan alasan penolakan hasil rapat evaluasi."
                rows={4}
                style={{
                  width: '100%',
                  padding: 12,
                  borderRadius: 8,
                  border: '1px solid #d1d5db',
                  fontSize: 13,
                  marginBottom: 6,
                }}
              />
              <span style={{ display: 'block', fontSize: 11, color: rejectionReason.trim().length < 10 ? '#dc2626' : '#16a34a', marginBottom: 10 }}>
                Minimal 10 karakter ({rejectionReason.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
              </span>
              <button
                type="button"
                onClick={handleReject}
                disabled={loading}
                style={{
                  background: '#991b1b',
                  color: '#fff',
                  border: 'none',
                  padding: '9px 16px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 13,
                }}
              >
                {loading ? 'Menyimpan...' : 'Konfirmasi Penolakan'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAHAP 2: Kasus DIVERIFIKASI (Sudah di-ACC & Legal Opinion Terbit, Siap Penugasan Petugas) */}
      {caseData.status === 'DIVERIFIKASI' && (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #bfdbfe', padding: 24, marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: '#dbeafe', color: '#1e40af', display: 'grid', placeItems: 'center' }}>
              <UserPlus size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Penugasan Petugas Pendamping</h2>
              <span style={{ fontSize: 12, color: '#16a34a', fontWeight: 600 }}>
                Status: Kasus Telah di-ACC & Dokumen Legal Opinion Tersedia
              </span>
            </div>
          </div>

          <p style={{ fontSize: 13, color: '#4b5563', lineHeight: 1.5, marginBottom: 16 }}>
            Akses penugasan hanya terbuka setelah <strong>Sekretaris</strong> mengunggah PDF <strong>Surat Perintah (SPRIN)</strong> yang telah ditandatangani Ketua STHM secara offline, lalu Anda mencantumkannya di bawah ini. Penugasan dapat memilih <strong>lebih dari satu Advokat</strong> dan hanya tampil pada pihak yang ditugaskan.
          </p>

          {legalOpinionUrl && (
            <div style={{ marginBottom: 16, padding: 14, borderRadius: 10, background: '#f0f9ff', border: '1px solid #bae6fd' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0369a1', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FileText size={16} /> Preview Legal Opinion (Sekretaris / Gelar Kasus)
                </div>
                <FileActionButtons
                  fileUrl={legalOpinionUrl}
                  fileName={legalOpinionDoc?.fileName || 'Legal_Opinion.pdf'}
                  previewLabel="Preview Layar Penuh"
                  downloadLabel="Unduh PDF"
                />
              </div>
              <iframe
                src={legalOpinionUrl}
                title="Preview Legal Opinion"
                style={{ width: '100%', height: 320, border: '1px solid #bae6fd', borderRadius: 8, background: '#fff' }}
              />
            </div>
          )}

          {/* Penetapan Kategori Kasus: Litigasi / Non-Litigasi */}
          <div style={{ marginBottom: 14, padding: 14, borderRadius: 10, background: '#f8fafc', border: '1px solid #cbd5e1' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
              1. Penetapan Kategori Penanganan Kasus (Pilih 1)
            </div>
            {savedCategory ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '10px 12px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #86efac' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#166534' }}>
                  Sudah Ditetapkan: {savedCategory === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}
                </span>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSaveCategory(null)}
                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #dc2626', background: '#fff', color: '#dc2626', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  Batalkan
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                {[
                  { value: 'LITIGASI', label: 'Litigasi' },
                  { value: 'NON_LITIGASI', label: 'Non-Litigasi' },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '8px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600,
                      background: draftCategory === opt.value ? '#eff6ff' : '#fff',
                      border: `1.5px solid ${draftCategory === opt.value ? '#1d4ed8' : '#cbd5e1'}`,
                      color: draftCategory === opt.value ? '#1e40af' : '#334155',
                    }}
                  >
                    <input
                      type="radio"
                      name={`cat-${caseData.id}`}
                      checked={draftCategory === opt.value}
                      onChange={() => setDraftCategory(opt.value)}
                    />
                    {opt.label}
                  </label>
                ))}
                <button
                  type="button"
                  disabled={loading || !draftCategory}
                  onClick={() => handleSaveCategory(draftCategory)}
                  style={{
                    padding: '8px 16px', borderRadius: 8, border: 'none',
                    background: draftCategory ? '#16a34a' : '#94a3b8', color: '#fff',
                    fontSize: 12.5, fontWeight: 700, cursor: draftCategory ? 'pointer' : 'not-allowed',
                  }}
                >
                  Tetapkan
                </button>
              </div>
            )}
          </div>

          {/* Penetapan Bidang Hukum: Pidana / Perdata */}
          <div style={{ marginBottom: 16, padding: 14, borderRadius: 10, background: '#f8fafc', border: '1px solid #cbd5e1' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
              2. Penetapan Bidang Hukum Perkara (Pilih 1)
            </div>
            {savedLawField ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '10px 12px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #86efac' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#166534' }}>
                  Sudah Ditetapkan: {formatLawFieldLabel(savedLawField)}
                </span>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSaveLawField(null)}
                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #dc2626', background: '#fff', color: '#dc2626', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  Batalkan
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  {[
                    { value: 'PIDANA', label: 'Pidana' },
                    { value: 'PERDATA', label: 'Perdata' },
                    { value: 'LAINNYA', label: 'Lainnya' },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        padding: '8px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600,
                        background: draftLawField === opt.value ? '#eff6ff' : '#fff',
                        border: `1.5px solid ${draftLawField === opt.value ? '#1d4ed8' : '#cbd5e1'}`,
                        color: draftLawField === opt.value ? '#1e40af' : '#334155',
                      }}
                    >
                      <input
                        type="radio"
                        name={`field-${caseData.id}`}
                        checked={draftLawField === opt.value}
                        onChange={() => setDraftLawField(opt.value)}
                      />
                      {opt.label}
                    </label>
                  ))}
                  <button
                    type="button"
                    disabled={loading || !draftLawField || (draftLawField === 'LAINNYA' && customLawField.trim().length < 2)}
                    onClick={() => handleSaveLawField(draftLawField)}
                    style={{
                      padding: '8px 16px', borderRadius: 8, border: 'none',
                      background: draftLawField && (draftLawField !== 'LAINNYA' || customLawField.trim().length >= 2) ? '#16a34a' : '#94a3b8',
                      color: '#fff',
                      fontSize: 12.5, fontWeight: 700,
                      cursor: draftLawField && (draftLawField !== 'LAINNYA' || customLawField.trim().length >= 2) ? 'pointer' : 'not-allowed',
                    }}
                  >
                    Tetapkan
                  </button>
                </div>
                {draftLawField === 'LAINNYA' && (
                  <input
                    type="text"
                    value={customLawField}
                    onChange={(e) => setCustomLawField(e.target.value)}
                    placeholder="Tuliskan bidang hukum perkara, misal: Hukum Militer, TUN, Keluarga"
                    style={{ width: '100%', maxWidth: 460, padding: '9px 12px', borderRadius: 8, border: '1.5px solid #93c5fd', fontSize: 13.5, background: '#fff' }}
                  />
                )}
              </div>
            )}
          </div>

          {!suratTugasUrl ? (
            <div style={{ padding: 16, borderRadius: 10, background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: 13, fontWeight: 600 }}>
              Akses Penugasan Terkunci — Belum ada file PDF Surat Perintah (SPRIN) dari Sekretaris untuk perkara ini. Silakan tunggu Sekretaris mengunggah dokumen bertanda tangan Ketua STHM melalui menu <strong>Surat Perintah (SPRIN)</strong>.
            </div>
          ) : (
            <>
              <div style={{ marginBottom: 16, padding: 14, borderRadius: 10, background: '#f8fafc', border: '1px solid #cbd5e1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <FileText size={16} color="#1d4ed8" /> Preview PDF Surat Perintah (SPRIN)
                  </div>
                  <FileActionButtons
                    fileUrl={suratTugasUrl}
                    fileName={`Surat_Perintah_${caseData.sprinNumber || caseData.code}.pdf`}
                    previewLabel="Preview Layar Penuh"
                    downloadLabel="Unduh PDF"
                  />
                </div>
                <iframe
                  src={suratTugasUrl}
                  title="Preview PDF Surat Perintah (SPRIN)"
                  style={{ width: '100%', height: 340, border: '1px solid #cbd5e1', borderRadius: 8, background: '#fff' }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontSize: 13, fontWeight: 700, color: '#166534', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={attachSuratTugas}
                  onChange={(e) => setAttachSuratTugas(e.target.checked)}
                />
                Cantumkan file PDF Surat Perintah (SPRIN) ini sebagai acuan resmi penugasan (hanya tampil pada pihak yang ditugaskan)
              </label>

              {/* Menu Filter Petugas: Semua / Litigasi / Non-Litigasi */}
              {!savedCategory && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  {[
                    { key: 'ALL', label: `Semua Petugas (${(consultants || []).length})` },
                    { key: 'LITIGASI', label: 'Petugas Litigasi' },
                    { key: 'NON_LITIGASI', label: 'Petugas Non-Litigasi' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setPetugasFilter(tab.key);
                      }}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 7,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: `1px solid ${petugasFilter === tab.key ? '#1d4ed8' : '#cbd5e1'}`,
                        background: petugasFilter === tab.key ? '#eff6ff' : '#fff',
                        color: petugasFilter === tab.key ? '#1d4ed8' : '#475569',
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
              {savedCategory && (
                <div style={{ marginBottom: 10, fontSize: 12, fontWeight: 600, color: '#1e40af' }}>
                  Menampilkan Advokat kategori: {savedCategory === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}
                </div>
              )}

              <form onSubmit={handleAssignConsultant} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
                  Pilih Satu atau Lebih Advokat / Petugas Pendamping ({selectedConsultantIds.length} dipilih):
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 8 }}>
                  {filteredConsultants.map((c) => {
                    const checked = selectedConsultantIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: `1.5px solid ${checked ? '#16a34a' : '#cbd5e1'}`,
                          background: checked ? '#f0fdf4' : '#fff',
                          cursor: attachSuratTugas ? 'pointer' : 'not-allowed',
                          opacity: attachSuratTugas ? 1 : 0.65,
                          fontSize: 14,
                          fontWeight: 600,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!attachSuratTugas}
                          onChange={() => toggleConsultantSelection(c.id)}
                          style={{ width: 17, height: 17 }}
                        />
                        <span>
                          {c.user.name}
                          <span style={{ display: 'block', fontSize: 11.5, color: '#64748b', fontWeight: 500 }}>
                            {c.division === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'} · {(c.type || '').replaceAll('_', ' ')}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={loading || selectedConsultantIds.length === 0 || !attachSuratTugas}
                    style={{
                      background: attachSuratTugas && selectedConsultantIds.length > 0 ? 'var(--olive, #3b4a2e)' : '#94a3b8',
                      color: '#fff',
                      border: 'none',
                      padding: '11px 20px',
                      borderRadius: 8,
                      cursor: attachSuratTugas && selectedConsultantIds.length > 0 ? 'pointer' : 'not-allowed',
                      fontWeight: 700,
                      fontSize: 14,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <UserPlus size={16} /> {loading ? 'Menugaskan...' : `Tugaskan Tim Advokat (${selectedConsultantIds.length}) & Lampirkan Surat Perintah`}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      )}

      {/* TAHAP 3: Kasus Telah DITUGASKAN / PROSES — Info Petugas & Reassign */}
      {['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN', 'MENUNGGU_VERIFIKASI_SEKRETARIS'].includes(caseData.status) && (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 20, marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <strong style={{ fontSize: 14, color: '#111827' }}>Tim Advokat / Petugas Bertugas ({assignedAdvocateLabels.length}): </strong>
              <span style={{ fontSize: 14, color: '#16a34a', fontWeight: 700 }}>
                {assignedAdvocateLabels.length > 0 ? assignedAdvocateLabels.join(', ') : '-'}
              </span>
              {assignedPractitionerList.length > 0 && (
                <div style={{ fontSize: 13, color: '#0f766e', marginTop: 4, fontWeight: 600 }}>
                  Praktikan Klinik Hukum ({assignedPractitionerList.length}): {assignedPractitionerList.map((p) => `${p.name} (NIM ${p.nim})`).join(', ')}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {suratTugasUrl && (
                <FileActionButtons
                  fileUrl={suratTugasUrl}
                  fileName={`Surat_Perintah_${caseData.sprinNumber || caseData.code}.pdf`}
                  previewLabel="Preview Surat Perintah"
                  downloadLabel="Unduh PDF"
                />
              )}
              <button
                type="button"
                onClick={() => setShowReassign(!showReassign)}
                style={{
                  background: 'none',
                  border: '1px solid #d1d5db',
                  padding: '6px 12px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: '#4b5563',
                }}
              >
                {showReassign ? 'Batal' : 'Atur / Tambah Advokat'}
              </button>
            </div>
          </div>

          {showReassign && (
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #e5e7eb' }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                {[
                  { key: 'ALL', label: 'Semua' },
                  { key: 'LITIGASI', label: 'Litigasi' },
                  { key: 'NON_LITIGASI', label: 'Non-Litigasi' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPetugasFilter(tab.key)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: `1px solid ${petugasFilter === tab.key ? '#1d4ed8' : '#cbd5e1'}`,
                      background: petugasFilter === tab.key ? '#eff6ff' : '#fff',
                      color: petugasFilter === tab.key ? '#1d4ed8' : '#475569',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <form onSubmit={handleAssignConsultant} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
                  {filteredConsultants.map((c) => {
                    const checked = selectedConsultantIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: `1px solid ${checked ? '#16a34a' : '#cbd5e1'}`,
                          background: checked ? '#f0fdf4' : '#fff',
                          cursor: 'pointer',
                          fontSize: 13.5,
                          fontWeight: 600,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleConsultantSelection(c.id)}
                          style={{ width: 16, height: 16 }}
                        />
                        <span>{c.user.name}</span>
                      </label>
                    );
                  })}
                </div>
                <div>
                  <button
                    type="submit"
                    disabled={loading || selectedConsultantIds.length === 0}
                    style={{
                      background: selectedConsultantIds.length === 0 ? '#94a3b8' : '#374151',
                      color: '#fff',
                      border: 'none',
                      padding: '9px 16px',
                      borderRadius: 6,
                      cursor: selectedConsultantIds.length === 0 ? 'not-allowed' : 'pointer',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {loading ? 'Menyimpan...' : `Simpan Tim Advokat (${selectedConsultantIds.length})`}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* TAHAP PENUGASAN PARALEGAL (Klinik Hukum Edukasi STHM Lampiran C & D) */}
      {!['DIAJUKAN', 'DITOLAK'].includes(caseData.status) && (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e0e7ff', padding: 20, marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: '#eff6ff', color: '#1d4ed8', display: 'grid', placeItems: 'center' }}>
              <GraduationCap size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>Penugasan Paralegal Tersertifikasi</h3>
              <span style={{ fontSize: 11, color: '#64748b' }}>Asistensi telaah berkas & observasi persidangan oleh paralegal non-sarjana bersertifikasi hukum sah</span>
            </div>
          </div>

          {assignedParalegal ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, padding: '10px 14px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #86efac' }}>
              <div>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#166534' }}>
                  Sudah Ditetapkan: {assignedParalegal.name}
                </span>
                {assignedParalegal.email && (
                  <span style={{ fontSize: 12, color: '#475569', marginLeft: 8 }}>({assignedParalegal.email})</span>
                )}
              </div>
              {!['SELESAI', 'DITOLAK'].includes(caseData.status) && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleCancelParalegal}
                  style={{
                    background: '#fff',
                    color: '#dc2626',
                    border: '1px solid #dc2626',
                    padding: '6px 12px',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: loading ? 'not-allowed' : 'pointer',
                  }}
                >
                  Batalkan
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleAssignParalegal} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                value={selectedParalegalId}
                onChange={(e) => setSelectedParalegalId(e.target.value)}
                style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 13, background: '#fff' }}
              >
                <option value="">-- Pilih Paralegal Tersertifikasi --</option>
                {paralegals.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.email})
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={loading || !selectedParalegalId}
                style={{
                  background: '#1e40af',
                  color: '#fff',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer'
                }}
              >
                Tugaskan Asisten
              </button>
            </form>
          )}

          {assignedPractitionerList.length > 0 && (
            <div style={{ marginTop: 12, padding: '8px 12px', borderRadius: 8, background: '#f0fdfa', border: '1px solid #99f6e4', fontSize: 12.5, color: '#0f766e', fontWeight: 600 }}>
              Asisten Mahasiswa Praktikan ({assignedPractitionerList.length} — ditugaskan Divisi Klinik Hukum): {assignedPractitionerList.map((p) => `${p.name} (NIM ${p.nim})`).join(', ')}
            </div>
          )}
        </div>
      )}

      {/* Modal ACC & Penerbitan Legal Opinion */}
      {showAccModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 1000,
          }}
          onClick={() => setShowAccModal(false)}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 14,
              padding: 28,
              width: '100%',
              maxWidth: 540,
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: '#dcfce7', color: '#16a34a', display: 'grid', placeItems: 'center' }}>
                <FileCheck size={22} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>ACC Kasus & Penerbitan Legal Opinion</h3>
                <span style={{ fontSize: 12, color: '#657068' }}>Hasil Rapat Evaluasi Kelayakan LBH STHM</span>
              </div>
            </div>

            <p style={{ fontSize: 13, color: '#4b5563', lineHeight: 1.5, marginBottom: 16 }}>
              Dengan menyetujui (ACC) perkara ini, dokumen resmi <strong>Legal Opinion</strong> akan diterbitkan sebagai dasar penanganan bantuan hukum LKBH STHM.
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                Bentuk Layanan yang Diputuskan Hasil Rapat LBH:
              </label>
              <select
                value={selectedServiceType}
                onChange={(e) => setSelectedServiceType(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid #d1d5db',
                  fontSize: 13,
                  background: '#fff',
                  fontWeight: 600,
                  color: '#111827',
                }}
              >
                <option value="PENDAMPINGAN_HUKUM">Pendampingan Hukum (Litigasi / Non-Litigasi)</option>
                <option value="KONSULTASI_HUKUM">Konsultasi Hukum Terarah</option>
                <option value="LEGAL_OPINION">Legal Opinion Khusus</option>
                <option value="MEDIASI">Mediasi Perkara</option>
                <option value="PENDAFTARAN_HKI">Pendaftaran HKI</option>
                <option value="PRO_BONO">Bantuan Hukum Pro Bono</option>
              </select>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                Catatan Rapat / Dasar Analisis Kelayakan (Opsional):
              </label>
              <textarea
                value={loNotes}
                onChange={(e) => setLoNotes(filterSafeTextInput(e.target.value, (m) => notify(m, 'error')))}
                placeholder="Misal: Berdasarkan hasil rapat pleno LBH STHM, pemohon memenuhi syarat kriteria bantuan hukum dan kronologi perkara memiliki dasar hukum kuat."
                rows={3}
                style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #d1d5db', fontSize: 13 }}
              />
            </div>

            <div style={{ marginBottom: 24, padding: '12px 14px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                Atau Unggah Berkas PDF Legal Opinion Mandiri (Opsional):
              </label>
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => setCustomLoFile(e.target.files?.[0] || null)}
                style={{ fontSize: 12 }}
              />
              {customLoFile && (
                <span style={{ display: 'block', fontSize: 11, color: '#16a34a', marginTop: 4 }}>
                  File dipilih: {customLoFile.name}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setShowAccModal(false)}
                disabled={loading}
                style={{
                  background: 'none',
                  border: '1px solid #d1d5db',
                  padding: '9px 16px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 13,
                  color: '#4b5563',
                }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleAccAndGenerateLO}
                disabled={loading}
                style={{
                  background: '#16a34a',
                  color: '#fff',
                  border: 'none',
                  padding: '9px 18px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 13,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                {loading ? 'Menerbitkan...' : 'Konfirmasi ACC & Terbitkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
