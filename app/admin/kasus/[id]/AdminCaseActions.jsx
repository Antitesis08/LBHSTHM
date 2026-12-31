'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  FileCheck,
  UserPlus,
  XCircle,
  Clock,
  CheckCircle2,
  FileText,
  GraduationCap,
  Lock,
  X,
  Users,
} from 'lucide-react';
import FileActionButtons from '../../../../src/components/FileActionButtons';
import PdfDropzoneInput from '../../../../src/components/PdfDropzoneInput';
import { showToast } from '../../../../src/components/GlobalToast';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../../lib/inputSanitizer';

function isLitigasiConsultant(c) {
  const hay = `${c?.division || ''} ${c?.type || ''} ${(c?.specialization || []).join(' ')}`.toUpperCase();
  return hay.includes('LITIGASI') && !hay.includes('NON_LITIGASI') && !hay.includes('NON-LITIGASI');
}

function matchesLawField(c, lawFieldText) {
  const needle = String(lawFieldText || '').trim().toUpperCase();
  if (!needle) return false;
  const specs = Array.isArray(c?.specialization) ? c.specialization : [];
  return specs.some((s) => {
    const val = String(s || '').trim().toUpperCase();
    if (!val) return false;
    return val === needle || val.includes(needle) || needle.includes(val);
  });
}

function filterAndPrioritizeConsultants(list, categoryFilter, lawFieldText) {
  const safeList = Array.isArray(list) ? list : [];
  const filtered = safeList.filter((c) => {
    if (categoryFilter === 'LITIGASI') return isLitigasiConsultant(c);
    if (categoryFilter === 'NON_LITIGASI') return !isLitigasiConsultant(c);
    return true;
  });
  const hasField = Boolean(String(lawFieldText || '').trim());
  return filtered
    .map((c) => ({ ...c, isFieldMatch: hasField ? matchesLawField(c, lawFieldText) : false }))
    .sort((a, b) => {
      if (a.isFieldMatch !== b.isFieldMatch) return a.isFieldMatch ? -1 : 1;
      return String(a?.user?.name || '').localeCompare(String(b?.user?.name || ''), 'id');
    });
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
  const [petugasFilter, setPetugasFilter] = useState(caseData.caseCategory || 'ALL');
  const [selectedConsultantIds, setSelectedConsultantIds] = useState(initialAdvocateIds);
  const [attachSuratTugas, setAttachSuratTugas] = useState(Boolean(caseData.powerOfAttorneyUrl));
  const [showReassign, setShowReassign] = useState(false);

  // Edit Petugas State (Stage 3: kategori, bidang perkara, dan daftar petugas)
  const [editCategory, setEditCategory] = useState(caseData.caseCategory || '');
  const [editLawField, setEditLawField] = useState(() => {
    if (!caseData.lawField) return '';
    return ['PIDANA', 'PERDATA'].includes(caseData.lawField) ? caseData.lawField : 'LAINNYA';
  });
  const [editCustomLawField, setEditCustomLawField] = useState(() =>
    caseData.lawField && !['PIDANA', 'PERDATA'].includes(caseData.lawField) ? caseData.lawField : ''
  );
  const [editConsultantIds, setEditConsultantIds] = useState(initialAdvocateIds);

  const toggleConsultantSelection = (id) => {
    setSelectedConsultantIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleEditConsultantSelection = (id) => {
    setEditConsultantIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCategoryTabChange = (nextTab) => {
    setPetugasFilter(nextTab);
    if (nextTab === 'LITIGASI') {
      setSelectedConsultantIds((prev) =>
        prev.filter((id) => {
          const found = (consultants || []).find((c) => c.id === id);
          return found ? isLitigasiConsultant(found) : false;
        })
      );
    } else if (nextTab === 'NON_LITIGASI') {
      setSelectedConsultantIds((prev) =>
        prev.filter((id) => {
          const found = (consultants || []).find((c) => c.id === id);
          return found ? !isLitigasiConsultant(found) : false;
        })
      );
    }
  };

  const handleDraftCategoryChange = (nextCat) => {
    setDraftCategory(nextCat);
    if (nextCat === 'LITIGASI' || nextCat === 'NON_LITIGASI') {
      setPetugasFilter(nextCat);
      setSelectedConsultantIds((prev) =>
        prev.filter((id) => {
          const found = (consultants || []).find((c) => c.id === id);
          if (!found) return false;
          return nextCat === 'LITIGASI' ? isLitigasiConsultant(found) : !isLitigasiConsultant(found);
        })
      );
    }
  };

  const openOrCloseEditPetugas = () => {
    if (showReassign) {
      setShowReassign(false);
      return;
    }
    const currentCat = savedCategory || caseData.caseCategory || '';
    const currentField = savedLawField || caseData.lawField || '';
    setEditCategory(currentCat);
    if (!currentField) {
      setEditLawField('');
      setEditCustomLawField('');
    } else if (['PIDANA', 'PERDATA'].includes(currentField)) {
      setEditLawField(currentField);
      setEditCustomLawField('');
    } else {
      setEditLawField('LAINNYA');
      setEditCustomLawField(currentField);
    }
    const currentIds = Array.from(
      new Set([
        ...((caseData.caseAdvocates || []).map((ca) => ca.consultant?.id).filter(Boolean)),
        ...(caseData.consultant?.id ? [caseData.consultant.id] : []),
      ])
    );
    setEditConsultantIds(currentIds);
    setShowReassign(true);
  };

  const handleEditCategoryChange = (nextCat) => {
    setEditCategory(nextCat);
    setEditConsultantIds((prev) =>
      prev.filter((id) => {
        const found = (consultants || []).find((c) => c.id === id);
        if (!found) return false;
        return nextCat === 'LITIGASI' ? isLitigasiConsultant(found) : !isLitigasiConsultant(found);
      })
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

  const effectiveFilter = savedCategory || draftCategory || petugasFilter;
  const effectiveLawField =
    savedLawField || (draftLawField === 'LAINNYA' ? customLawField.trim() : draftLawField);
  const filteredConsultants = filterAndPrioritizeConsultants(
    consultants,
    effectiveFilter,
    effectiveLawField
  );

  const resolvedEditLawField =
    editLawField === 'LAINNYA' ? editCustomLawField.trim() : editLawField;
  const editFilteredConsultants = filterAndPrioritizeConsultants(
    consultants,
    editCategory,
    resolvedEditLawField
  );

  const suratTugasUrl = caseData.powerOfAttorneyUrl
    ? caseData.powerOfAttorneyUrl.startsWith('/') || caseData.powerOfAttorneyUrl.startsWith('http')
      ? caseData.powerOfAttorneyUrl
      : `/${caseData.powerOfAttorneyUrl}`
    : '';

  // Paralegal Assignment State
  const [selectedParalegalId, setSelectedParalegalId] = useState(caseData.paralegal?.id || '');
  const [assignedParalegal, setAssignedParalegal] = useState(caseData.paralegal || null);

  // Sebar Legal Opinion State (preserved)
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
    const notesErr = validateSafeText(loDistNotes, {
      label: 'Catatan sebaran Legal Opinion',
      minLength: 5,
      required: false,
    });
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

  useEffect(() => {
    if (!showAccModal) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setShowAccModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAccModal]);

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
      window.dispatchEvent(new Event('lbh:refresh-badges'));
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
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // 3. Action: Penugasan Tim Advokat (>1 Petugas)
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
      const payload = {
        consultantIds: selectedConsultantIds,
        attachSuratTugas: true,
      };
      const catToSend = savedCategory || draftCategory || (petugasFilter !== 'ALL' ? petugasFilter : '');
      if (catToSend === 'LITIGASI' || catToSend === 'NON_LITIGASI') {
        payload.caseCategory = catToSend;
      }
      const fieldToSend = savedLawField || (draftLawField === 'LAINNYA' ? customLawField.trim() : draftLawField);
      if (fieldToSend && fieldToSend.length >= 2) {
        payload.lawField = fieldToSend;
      }

      const res = await fetch(`/api/cases/${caseData.id}/assign`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menugaskan petugas.');
      }

      if (data.case?.caseCategory) {
        setSavedCategory(data.case.caseCategory);
        setDraftCategory(data.case.caseCategory);
        setPetugasFilter(data.case.caseCategory);
      }
      if (data.case?.lawField) {
        setSavedLawField(data.case.lawField);
        if (['PIDANA', 'PERDATA'].includes(data.case.lawField)) {
          setDraftLawField(data.case.lawField);
          setCustomLawField('');
        } else {
          setDraftLawField('LAINNYA');
          setCustomLawField(data.case.lawField);
        }
      }

      notify(
        `${selectedConsultantIds.length} Petugas berhasil ditugaskan. Notifikasi telah dikirim ke Divisi Klinik Hukum untuk menugaskan mahasiswa praktikan.`,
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

  // 3B. Action: Simpan Perubahan dari Fitur "Edit Petugas" (Kategori + Bidang + Tim Petugas)
  const handleSaveEditPetugas = async (e) => {
    e?.preventDefault();
    if (!editCategory) {
      notify('Pilih kategori petugas (Litigasi atau Non-Litigasi) terlebih dahulu.', 'error');
      return;
    }
    if (editLawField === 'LAINNYA' && editCustomLawField.trim().length < 2) {
      notify('Tuliskan bidang perkara minimal 2 karakter.', 'error');
      return;
    }
    if (editConsultantIds.length === 0) {
      notify('Pilih minimal satu petugas yang sesuai dengan kategori terpilih.', 'error');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        consultantIds: editConsultantIds,
        caseCategory: editCategory,
        lawField: editLawField ? resolvedEditLawField : '',
        attachSuratTugas: true,
      };
      const res = await fetch(`/api/cases/${caseData.id}/assign`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan perubahan petugas.');
      }

      const nextCat = data.case?.caseCategory || editCategory;
      const nextField = data.case?.lawField || '';
      setSavedCategory(nextCat);
      setDraftCategory(nextCat);
      setPetugasFilter(nextCat || 'ALL');
      setSavedLawField(nextField);
      if (!nextField) {
        setDraftLawField('');
        setCustomLawField('');
      } else if (['PIDANA', 'PERDATA'].includes(nextField)) {
        setDraftLawField(nextField);
        setCustomLawField('');
      } else {
        setDraftLawField('LAINNYA');
        setCustomLawField(nextField);
      }
      setSelectedConsultantIds(editConsultantIds);
      setShowReassign(false);
      notify(
        `Perubahan petugas berhasil disimpan (${nextCat === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}${nextField ? ` · ${formatLawFieldLabel(nextField)}` : ''}, ${editConsultantIds.length} petugas).`,
        'success'
      );
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan saat menyimpan perubahan petugas.', 'error');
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
      notify(
        val ? `Kategori kasus ditetapkan: ${val === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}.` : 'Penetapan kategori kasus dibatalkan.',
        val ? 'success' : 'info'
      );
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
    const payloadField = nextField === 'LAINNYA' ? customLawField.trim() : nextField;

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
      notify(
        val ? `Bidang hukum ditetapkan: ${formatLawFieldLabel(val)}.` : 'Penetapan bidang hukum dibatalkan.',
        val ? 'success' : 'info'
      );
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveClassification = async () => {
    const payload = { action: 'UPDATE_CLASSIFICATION' };
    const savingCat = !savedCategory && Boolean(draftCategory);
    const savingField = !savedLawField && Boolean(draftLawField);

    if (!savingCat && !savingField) {
      notify('Pilih kategori penanganan atau bidang hukum terlebih dahulu.', 'error');
      return;
    }

    if (savingCat) {
      payload.caseCategory = draftCategory;
    }
    if (savingField) {
      const payloadField = draftLawField === 'LAINNYA' ? customLawField.trim() : draftLawField;
      if (draftLawField === 'LAINNYA' && payloadField.length < 2) {
        notify('Tuliskan bidang hukum perkara minimal 2 karakter.', 'error');
        return;
      }
      payload.lawField = payloadField;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/cases/${caseData.id}/assign`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan klasifikasi perkara.');

      if (savingCat) {
        const val = data.case?.caseCategory || '';
        setSavedCategory(val);
        setDraftCategory(val);
        setPetugasFilter(val || 'ALL');
        setSelectedConsultantIds([]);
      }
      if (savingField) {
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
      }

      const parts = [];
      if (savingCat && data.case?.caseCategory) {
        parts.push(`Kategori: ${data.case.caseCategory === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}`);
      }
      if (savingField && data.case?.lawField) {
        parts.push(`Bidang: ${formatLawFieldLabel(data.case.lawField)}`);
      }
      notify(parts.length > 0 ? `Klasifikasi ditetapkan (${parts.join(' · ')}).` : 'Klasifikasi berhasil diperbarui.', 'success');
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const stepBadgeStyle = (done) => ({
    width: 24,
    height: 24,
    borderRadius: 7,
    background: done ? 'var(--status-success-solid)' : 'var(--brand-primary)',
    color: 'var(--txt-on-dark)',
    fontSize: 'var(--fs-xs)',
    fontWeight: 700,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  });

  const isStep1Done = Boolean(savedCategory && savedLawField);
  const isStep2Done = assignedAdvocateLabels.length > 0;
  const isStep3Done = Boolean(assignedParalegal);
  const completedStepsCount = [isStep1Done, isStep2Done, isStep3Done].filter(Boolean).length;

  const statusPill = (label, tone) => {
    if (tone === 'todo' || tone === 'ready') {
      return (
        <span className="portal-action-pill" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
          <span className="portal-action-pill-dot" aria-hidden="true" />
          {label}
        </span>
      );
    }
    const map = {
      done: { bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' },
      locked: { bg: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: 'var(--status-danger-border)' },
    };
    const s = map[tone] || map.done;
    return (
      <span
        style={{
          fontSize: 'var(--fs-2xs)',
          fontWeight: 700,
          padding: '3px 9px',
          borderRadius: 999,
          background: s.bg,
          color: s.color,
          border: `1px solid ${s.border}`,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </span>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* TAHAP 1: Kasus DIAJUKAN (Full-Width Spotlight) */}
      {caseData.status === 'DIAJUKAN' && (
        <section className="ui-card" style={{ padding: 0, overflow: 'hidden', borderColor: 'var(--brand-primary)' }}>
          <div
            style={{
              background: 'var(--brand-primary)',
              color: 'var(--txt-on-dark)',
              padding: '15px 20px',
              borderBottom: '2px solid var(--brand-gold)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Clock size={18} color="#D8C28A" />
              <div>
                <h2 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, margin: 0, color: 'var(--txt-on-dark)' }}>
                  Tugas Pokok Kepala LKBH — Evaluasi Rapat &amp; Uji Kelayakan
                </h2>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)' }}>
                  Status DIAJUKAN · Tentukan apakah permohonan layak di-ACC atau ditolak
                </div>
              </div>
            </div>
            <span className="portal-action-pill">
              <span className="portal-action-pill-dot" aria-hidden="true" />
              Perlu Keputusan
            </span>
          </div>

          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
              <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.6, margin: 0, flex: '1 1 360px' }}>
                Periksa berkas bukti dan kronologi pemohon pada tab di bawah. Berdasarkan hasil rapat tim LKBH STHM, putuskan apakah permohonan <strong>layak</strong> mendapatkan bantuan hukum (menerbitkan Legal Opinion) atau <strong>ditolak</strong>.
              </p>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => setShowAccModal(true)}
                  disabled={loading}
                  className="btn-primary"
                >
                  <FileCheck size={16} /> ACC &amp; Terbitkan Legal Opinion
                </button>

                <button
                  type="button"
                  onClick={() => setShowRejectForm(!showRejectForm)}
                  disabled={loading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 7,
                    height: 42,
                    padding: '0 16px',
                    borderRadius: 10,
                    border: '1.5px solid var(--status-danger-border)',
                    background: showRejectForm ? 'var(--bg-card)' : 'var(--status-danger-bg)',
                    color: 'var(--txt-danger)',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <XCircle size={15} /> {showRejectForm ? 'Batal Tolak' : 'Tolak Permohonan'}
                </button>
              </div>
            </div>

            {showRejectForm && (
              <div
                style={{
                  padding: 16,
                  borderRadius: 10,
                  background: 'var(--status-danger-bg)',
                  border: '1px solid var(--status-danger-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-danger)' }}>
                  Alasan Penolakan Hasil Rapat
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(filterSafeTextInput(e.target.value, (m) => notify(m, 'error')))}
                  placeholder="Tuliskan alasan penolakan hasil rapat evaluasi..."
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '9px 11px',
                    borderRadius: 8,
                    border: '1.5px solid var(--status-danger-border)',
                    fontSize: 'var(--fs-sm)',
                    background: 'var(--bg-card)',
                    color: 'var(--txt-primary)',
                    boxSizing: 'border-box',
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: rejectionReason.trim().length < 10 ? 'var(--txt-danger)' : 'var(--txt-success)' }}>
                    Minimal 10 karakter ({rejectionReason.trim().length} karakter) · Huruf, angka, titik (.), koma (,).
                  </span>
                  <button
                    type="button"
                    onClick={handleReject}
                    disabled={loading}
                    style={{
                      background: 'var(--status-danger-solid)',
                      color: 'var(--txt-on-dark)',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: 8,
                      cursor: loading ? 'wait' : 'pointer',
                      fontWeight: 600,
                      fontSize: 'var(--fs-xs)',
                    }}
                  >
                    {loading ? 'Menyimpan...' : 'Konfirmasi Penolakan'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAHAP 2: Kasus DIVERIFIKASI — Workspace Tray + 3 Task Cards with Warm Header Strip */}
      {caseData.status === 'DIVERIFIKASI' && (
        <section className="ui-task-tray">
          <div className="ui-task-tray-head">
            <span className="ui-task-tray-label">
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--brand-primary)' }} />
              Tugas Pokok Kepala LKBH · Panel Penugasan Tim Perkara
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 700,
                  padding: '4px 11px',
                  borderRadius: 999,
                  background: 'var(--brand-primary)',
                  color: 'var(--txt-on-dark)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                Progres: {completedStepsCount}/3 Langkah
              </span>
              {legalOpinionUrl && (
                <FileActionButtons
                  fileUrl={legalOpinionUrl}
                  fileName={legalOpinionDoc?.fileName || 'Legal_Opinion.pdf'}
                  previewLabel="Preview LO"
                  downloadLabel="Unduh LO"
                  variant="green"
                />
              )}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))',
              gap: 14,
              alignItems: 'stretch',
            }}
          >
            {/* KARTU LANGKAH 1: Kategori & Bidang Hukum */}
            <div className="ui-task-card">
              <div className="ui-task-card-head">
                <div className="ui-task-card-title">
                  <span className={`ui-task-icon-box${isStep1Done ? ' is-done' : ''}`}>1</span>
                  <span>Kategori &amp; Bidang</span>
                </div>
                {statusPill(isStep1Done ? 'Selesai' : 'Perlu Diisi', isStep1Done ? 'done' : 'todo')}
              </div>

              <div className="ui-task-card-body">

              {/* 1A. Kategori Penanganan */}
              <div>
                <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', marginBottom: 6 }}>
                  Kategori Penanganan (Litigasi / Non-Litigasi)
                </div>
                {savedCategory ? (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '8px 11px', borderRadius: 8, background: 'var(--status-success-bg)', border: '1px solid var(--status-success-border)' }}>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-success)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <CheckCircle2 size={14} /> {savedCategory === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}
                    </span>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleSaveCategory(null)}
                      style={{ padding: '4px 9px', borderRadius: 6, border: '1px solid var(--status-danger-border)', background: 'var(--bg-card)', color: 'var(--txt-danger)', fontSize: 'var(--fs-xs)', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Ubah
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                      {[
                        { value: 'LITIGASI', label: 'Litigasi' },
                        { value: 'NON_LITIGASI', label: 'Non-Litigasi' },
                      ].map((opt) => (
                        <label
                          key={opt.value}
                          style={{
                            flex: '1 1 110px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '7px 10px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            background: draftCategory === opt.value ? 'var(--status-success-bg)' : 'var(--bg-subtle)',
                            border: `1.5px solid ${draftCategory === opt.value ? 'var(--brand-primary)' : 'var(--card-border)'}`,
                            color: draftCategory === opt.value ? 'var(--txt-brand)' : 'var(--ink-secondary)',
                          }}
                        >
                          <input
                            type="radio"
                            name={`cat-${caseData.id}`}
                            checked={draftCategory === opt.value}
                            onChange={() => handleDraftCategoryChange(opt.value)}
                            style={{ accentColor: '#1F4E42' }}
                          />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 1B. Bidang Hukum */}
              <div>
                <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', marginBottom: 6 }}>
                  Bidang Hukum Perkara
                </div>
                {savedLawField ? (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '8px 11px', borderRadius: 8, background: 'var(--status-success-bg)', border: '1px solid var(--status-success-border)' }}>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-success)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <CheckCircle2 size={14} /> {formatLawFieldLabel(savedLawField)}
                    </span>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleSaveLawField(null)}
                      style={{ padding: '4px 9px', borderRadius: 6, border: '1px solid var(--status-danger-border)', background: 'var(--bg-card)', color: 'var(--txt-danger)', fontSize: 'var(--fs-xs)', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Ubah
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {[
                        { value: 'PIDANA', label: 'Pidana' },
                        { value: 'PERDATA', label: 'Perdata' },
                        { value: 'LAINNYA', label: 'Lainnya' },
                      ].map((opt) => (
                        <label
                          key={opt.value}
                          style={{
                            flex: '1 1 78px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '7px 9px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            background: draftLawField === opt.value ? 'var(--status-success-bg)' : 'var(--bg-subtle)',
                            border: `1.5px solid ${draftLawField === opt.value ? 'var(--brand-primary)' : 'var(--card-border)'}`,
                            color: draftLawField === opt.value ? 'var(--txt-brand)' : 'var(--ink-secondary)',
                          }}
                        >
                          <input
                            type="radio"
                            name={`field-${caseData.id}`}
                            checked={draftLawField === opt.value}
                            onChange={() => setDraftLawField(opt.value)}
                            style={{ accentColor: '#1F4E42' }}
                          />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                    {draftLawField === 'LAINNYA' && (
                      <input
                        type="text"
                        value={customLawField}
                        onChange={(e) => setCustomLawField(e.target.value)}
                        placeholder="Misal: Hukum Militer, TUN, Keluarga"
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: '1.5px solid var(--card-border)',
                          fontSize: 'var(--fs-xs)',
                          background: 'var(--bg-card)',
                          color: 'var(--txt-primary)',
                          boxSizing: 'border-box',
                        }}
                      />
                    )}
                  </div>
                )}
              </div>

              {/* 1 Unified Submit Button at Bottom (Always Visible) */}
              {(() => {
                const isAllSaved = Boolean(savedCategory && savedLawField);
                const hasSelection = (!savedCategory && Boolean(draftCategory)) || (!savedLawField && Boolean(draftLawField));
                const invalidCustom = !savedLawField && draftLawField === 'LAINNYA' && customLawField.trim().length < 2;
                const isDisabled = loading || isAllSaved || !hasSelection || invalidCustom;
                const btnLabel = isAllSaved
                  ? 'Kategori & Bidang Ditetapkan'
                  : !savedCategory && !savedLawField
                  ? 'Tetapkan Kategori & Bidang'
                  : !savedCategory
                  ? 'Tetapkan Kategori'
                  : 'Tetapkan Bidang';
                return (
                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={handleSaveClassification}
                    className="btn-primary"
                    style={{
                      marginTop: 'auto',
                      minHeight: 38,
                      fontSize: 'var(--fs-xs)',
                      width: '100%',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      opacity: isDisabled ? 0.5 : 1,
                      cursor: isDisabled ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {isAllSaved && <CheckCircle2 size={14} />}
                    {btnLabel}
                  </button>
                );
              })()}
              </div>
            </div>

            {/* KARTU LANGKAH 2: SPRIN & Tim Advokat */}
            <div className="ui-task-card">
              <div className="ui-task-card-head">
                <div className="ui-task-card-title">
                  <span className={`ui-task-icon-box${!suratTugasUrl ? ' is-locked' : isStep2Done ? ' is-done' : ''}`}>2</span>
                  <span>SPRIN &amp; Tim Advokat</span>
                </div>
                {statusPill(
                  !suratTugasUrl ? 'Terkunci' : isStep2Done ? 'Ditugaskan' : 'Siap Ditugaskan',
                  !suratTugasUrl ? 'locked' : isStep2Done ? 'done' : 'ready'
                )}
              </div>

              <div className="ui-task-card-body">

              {!suratTugasUrl ? (
                <div
                  style={{
                    padding: '13px 14px',
                    borderRadius: 9,
                    background: 'var(--status-danger-bg)',
                    border: '1px solid var(--status-danger-border)',
                    color: 'var(--txt-danger)',
                    fontSize: 'var(--fs-xs)',
                    lineHeight: 1.6,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    flex: 1,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>
                        {caseData.sprinStatus === 'MENUNGGU_TTD_STHM'
                          ? 'Menunggu Unggah SPRIN Final.'
                          : caseData.sprinStatus === 'MENUNGGU_ACC_KEPALA'
                          ? 'Menunggu Persetujuan Kepala LKBH.'
                          : caseData.sprinStatus === 'PERLU_REVISI'
                          ? 'Draf SPRIN Perlu Revisi.'
                          : 'Menunggu Draf SPRIN Sekretaris.'}
                      </strong>{' '}
                      {caseData.sprinStatus === 'MENUNGGU_TTD_STHM'
                        ? 'Draf SPRIN telah disetujui. Silakan unggah PDF SPRIN final bertanda tangan Ketua STHM di menu Surat Perintah.'
                        : caseData.sprinStatus === 'MENUNGGU_ACC_KEPALA'
                        ? 'Draf SPRIN dari Sekretaris menunggu persetujuan Kepala LKBH.'
                        : caseData.sprinStatus === 'PERLU_REVISI'
                        ? 'Draf SPRIN sedang direvisi oleh Sekretaris.'
                        : 'Menunggu Sekretaris mengajukan draf Surat Perintah (SPRIN) di menu Surat Perintah.'}
                    </div>
                  </div>
                  <Link
                    href="/surat-perintah"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      padding: '8px 12px',
                      borderRadius: 7,
                      background: 'var(--bg-card)',
                      border: '1.5px solid var(--status-danger-border)',
                      color: 'var(--txt-danger)',
                      fontWeight: 700,
                      fontSize: 'var(--fs-xs)',
                      textDecoration: 'none',
                      alignSelf: 'flex-start',
                    }}
                  >
                    <FileCheck size={14} /> Buka Menu Surat Perintah
                  </Link>
                </div>
              ) : (
                <>
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: 'var(--status-success-bg)',
                      border: '1px solid var(--status-success-border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-success)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <FileText size={14} color="#15803D" /> {caseData.sprinNumber ? `SPRIN: ${caseData.sprinNumber}` : 'PDF SPRIN Final'}
                      </span>
                      <span
                        style={{
                          fontSize: 'var(--fs-2xs)',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: 'var(--status-success-bg)',
                          color: 'var(--txt-success)',
                          border: '1px solid var(--status-success-border)',
                        }}
                      >
                        Final — Bertanda Tangan Ketua STHM
                      </span>
                    </div>
                    <FileActionButtons
                      fileUrl={suratTugasUrl}
                      fileName={`Surat_Perintah_${caseData.sprinNumber || caseData.code}.pdf`}
                      previewLabel="Preview"
                      downloadLabel="Unduh"
                      variant="green"
                    />
                  </div>

                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: 7, fontSize: 'var(--fs-xs)', fontWeight: 600, color: attachSuratTugas ? 'var(--txt-success)' : 'var(--ink-secondary)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={attachSuratTugas}
                      onChange={(e) => setAttachSuratTugas(e.target.checked)}
                      style={{ marginTop: 2, accentColor: '#15803D', width: 15, height: 15 }}
                    />
                    <span>Cantumkan PDF SPRIN sebagai acuan resmi penugasan</span>
                  </label>

                  {!savedCategory && !draftCategory ? (
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {[
                        { key: 'ALL', label: `Semua (${(consultants || []).length})` },
                        { key: 'LITIGASI', label: 'Litigasi' },
                        { key: 'NON_LITIGASI', label: 'Non-Litigasi' },
                      ].map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => handleCategoryTabChange(tab.key)}
                          style={{
                            padding: '4px 9px',
                            borderRadius: 6,
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            cursor: 'pointer',
                            border: `1px solid ${petugasFilter === tab.key ? 'var(--brand-primary)' : 'var(--card-border)'}`,
                            background: petugasFilter === tab.key ? 'var(--brand-primary)' : 'var(--bg-card)',
                            color: petugasFilter === tab.key ? 'var(--txt-on-dark)' : 'var(--ink-secondary)',
                          }}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-success)' }}>
                      Filter otomatis: Petugas {(savedCategory || draftCategory) === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}
                      {effectiveLawField ? ` · Prioritas ${formatLawFieldLabel(effectiveLawField)}` : ''}
                    </div>
                  )}

                  <form onSubmit={handleAssignConsultant} style={{ display: 'flex', flexDirection: 'column', gap: 9, flex: 1 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 165, overflowY: 'auto' }}>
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
                              border: `1.5px solid ${checked ? 'var(--brand-primary)' : 'var(--card-border)'}`,
                              background: checked ? 'var(--status-success-bg)' : 'var(--bg-card)',
                              cursor: attachSuratTugas ? 'pointer' : 'not-allowed',
                              opacity: attachSuratTugas ? 1 : 0.6,
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 600,
                              color: 'var(--txt-primary)',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!attachSuratTugas}
                              onChange={() => toggleConsultantSelection(c.id)}
                              style={{ width: 15, height: 15, accentColor: '#1F4E42' }}
                            />
                            <span style={{ minWidth: 0, flex: 1 }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span>{c.user.name}</span>
                                {c.isFieldMatch && (
                                  <span
                                    style={{
                                      fontSize: 'var(--fs-2xs)',
                                      fontWeight: 700,
                                      padding: '1px 7px',
                                      borderRadius: 999,
                                      background: 'var(--status-success-bg)',
                                      color: 'var(--txt-success)',
                                      border: '1px solid var(--status-success-border)',
                                    }}
                                  >
                                    Sesuai Bidang
                                  </span>
                                )}
                              </span>
                              <span style={{ display: 'block', fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)', fontWeight: 500 }}>
                                {c.division === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                      {filteredConsultants.length === 0 && (
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', padding: '8px 4px' }}>
                          Belum ada petugas pada kategori yang dipilih.
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading || selectedConsultantIds.length === 0 || !attachSuratTugas}
                      className="btn-primary"
                      style={{
                        width: '100%',
                        height: 36,
                        fontSize: 'var(--fs-xs)',
                        marginTop: 'auto',
                        opacity: loading || selectedConsultantIds.length === 0 || !attachSuratTugas ? 0.55 : 1,
                        cursor: loading || selectedConsultantIds.length === 0 || !attachSuratTugas ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <UserPlus size={14} />
                      {loading ? 'Menugaskan...' : `Tugaskan Advokat (${selectedConsultantIds.length})`}
                    </button>
                  </form>
                </>
              )}
              </div>
            </div>

            {/* KARTU LANGKAH 3: Paralegal Tersertifikasi */}
            <div className="ui-task-card">
              <div className="ui-task-card-head">
                <div className="ui-task-card-title">
                  <span className={`ui-task-icon-box${isStep3Done ? ' is-done' : ''}`}>3</span>
                  <span>Paralegal Tersertifikasi</span>
                </div>
                {statusPill(isStep3Done ? 'Ditugaskan' : 'Belum Diisi', isStep3Done ? 'done' : 'todo')}
              </div>

              <div className="ui-task-card-body">

              <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.5 }}>
                Tugaskan paralegal tersertifikasi untuk asistensi telaah berkas &amp; observasi persidangan (Lampiran C &amp; D).
              </p>

              {assignedParalegal ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    padding: '10px 12px',
                    borderRadius: 9,
                    background: 'var(--status-success-bg)',
                    border: '1px solid var(--status-success-border)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-success)' }}>
                      {assignedParalegal.name}
                    </div>
                    {assignedParalegal.email && (
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>{assignedParalegal.email}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleCancelParalegal}
                    style={{
                      background: 'var(--bg-card)',
                      color: 'var(--txt-danger)',
                      border: '1px solid var(--status-danger-border)',
                      padding: '4px 10px',
                      borderRadius: 6,
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 600,
                      cursor: loading ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Batalkan
                  </button>
                </div>
              ) : (
                <form onSubmit={handleAssignParalegal} style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 'auto' }}>
                  <select
                    value={selectedParalegalId}
                    onChange={(e) => setSelectedParalegalId(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 11px',
                      borderRadius: 8,
                      border: '1.5px solid var(--card-border)',
                      fontSize: 'var(--fs-xs)',
                      background: 'var(--bg-card)',
                      color: 'var(--txt-primary)',
                    }}
                  >
                    <option value="">-- Pilih Paralegal Tersertifikasi --</option>
                    {paralegals.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="submit"
                    disabled={loading || !selectedParalegalId}
                    className="btn-primary"
                    style={{
                      width: '100%',
                      height: 36,
                      fontSize: 'var(--fs-xs)',
                      opacity: loading || !selectedParalegalId ? 0.55 : 1,
                      cursor: loading || !selectedParalegalId ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <GraduationCap size={15} /> Tugaskan Paralegal
                  </button>
                </form>
              )}

              {assignedPractitionerList.length > 0 && (
                <div
                  style={{
                    padding: '8px 11px',
                    borderRadius: 8,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--card-border)',
                    fontSize: 'var(--fs-xs)',
                    color: 'var(--txt-secondary)',
                  }}
                >
                  <strong>Praktikan Klinik Hukum:</strong>{' '}
                  {assignedPractitionerList.map((p) => p.name).join(', ')}
                </div>
              )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAHAP 3: Kasus Telah DITUGASKAN / PROSES / SELESAI — Workspace Tray + Task Cards */}
      {['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN', 'MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'].includes(caseData.status) && (
        <section className="ui-task-tray">
          <div className="ui-task-tray-head">
            <span className="ui-task-tray-label">
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--brand-primary)' }} />
              Tugas &amp; Penugasan Tim Perkara
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
              gap: 14,
              alignItems: 'stretch',
            }}
          >
            {/* Kiri: Tim Advokat Bertugas */}
            {caseData.status !== 'SELESAI' && (
              <div className="ui-task-card">
                <div className="ui-task-card-head">
                  <div className="ui-task-card-title">
                    <span className="ui-task-icon-box">
                      <Users size={15} />
                    </span>
                    <span>Tim Advokat Bertugas ({assignedAdvocateLabels.length})</span>
                  </div>
                  <button
                    type="button"
                    onClick={openOrCloseEditPetugas}
                    className={showReassign ? undefined : 'btn-primary'}
                    style={
                      showReassign
                        ? {
                            background: 'var(--bg-card)',
                            border: '1px solid var(--card-border)',
                            height: 32,
                            padding: '0 12px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            color: 'var(--txt-secondary)',
                          }
                        : { height: 32, padding: '0 12px', fontSize: 'var(--fs-xs)', borderRadius: 8 }
                    }
                  >
                    {showReassign ? 'Tutup' : 'Edit Petugas'}
                  </button>
                </div>

                <div className="ui-task-card-body">

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 'var(--fs-xs)' }}>
                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: 6,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--card-border)',
                    color: 'var(--txt-secondary)',
                    fontWeight: 600,
                  }}
                >
                  Kategori: {savedCategory === 'LITIGASI' ? 'Litigasi' : savedCategory === 'NON_LITIGASI' ? 'Non-Litigasi' : 'Belum ditetapkan'}
                </span>
                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: 6,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--card-border)',
                    color: 'var(--txt-secondary)',
                    fontWeight: 600,
                  }}
                >
                  Bidang: {savedLawField ? formatLawFieldLabel(savedLawField) : 'Belum ditetapkan'}
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {assignedAdvocateLabels.length > 0 ? (
                  assignedAdvocateLabels.map((name) => (
                    <span
                      key={name}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '5px 10px',
                        borderRadius: 7,
                        background: 'var(--status-success-bg)',
                        color: 'var(--txt-success)',
                        border: '1px solid var(--status-success-border)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                      }}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--status-success-solid)' }} />
                      {name}
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>Belum ada advokat ditugaskan.</span>
                )}
              </div>

              {suratTugasUrl && (
                <div
                  style={{
                    padding: '9px 12px',
                    borderRadius: 8,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--card-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <FileText size={14} color="#1F4E42" /> Surat Perintah (SPRIN)
                  </span>
                  <FileActionButtons
                    fileUrl={suratTugasUrl}
                    fileName={`Surat_Perintah_${caseData.sprinNumber || caseData.code}.pdf`}
                    previewLabel="Preview"
                    downloadLabel="Unduh"
                    variant="green"
                  />
                </div>
              )}

              {showReassign && (
                <div style={{ paddingTop: 12, borderTop: '1px dashed var(--card-border)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {/* 1. Kategori Petugas */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Kategori Petugas
                    </span>
                    <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                      {[
                        { value: 'LITIGASI', label: 'Litigasi' },
                        { value: 'NON_LITIGASI', label: 'Non-Litigasi' },
                      ].map((opt) => (
                        <label
                          key={opt.value}
                          style={{
                            flex: '1 1 120px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '7px 10px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            background: editCategory === opt.value ? 'var(--status-success-bg)' : 'var(--bg-subtle)',
                            border: `1.5px solid ${editCategory === opt.value ? 'var(--brand-primary)' : 'var(--card-border)'}`,
                            color: editCategory === opt.value ? 'var(--txt-brand)' : 'var(--ink-secondary)',
                          }}
                        >
                          <input
                            type="radio"
                            name={`edit-cat-${caseData.id}`}
                            checked={editCategory === opt.value}
                            onChange={() => handleEditCategoryChange(opt.value)}
                            style={{ accentColor: '#1F4E42' }}
                          />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* 2. Bidang Perkara */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Bidang Perkara
                    </span>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {[
                        { value: 'PIDANA', label: 'Pidana' },
                        { value: 'PERDATA', label: 'Perdata' },
                        { value: 'LAINNYA', label: 'Lainnya' },
                      ].map((opt) => (
                        <label
                          key={opt.value}
                          style={{
                            flex: '1 1 85px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '7px 9px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            background: editLawField === opt.value ? 'var(--status-success-bg)' : 'var(--bg-subtle)',
                            border: `1.5px solid ${editLawField === opt.value ? 'var(--brand-primary)' : 'var(--card-border)'}`,
                            color: editLawField === opt.value ? 'var(--txt-brand)' : 'var(--ink-secondary)',
                          }}
                        >
                          <input
                            type="radio"
                            name={`edit-field-${caseData.id}`}
                            checked={editLawField === opt.value}
                            onChange={() => setEditLawField(opt.value)}
                            style={{ accentColor: '#1F4E42' }}
                          />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                    {editLawField === 'LAINNYA' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)' }}>
                          Contoh: Hukum Militer, TUN, Keluarga
                        </span>
                        <input
                          type="text"
                          value={editCustomLawField}
                          onChange={(e) => setEditCustomLawField(e.target.value)}
                          placeholder="Tuliskan bidang perkara"
                          style={{
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1.5px solid var(--card-border)',
                            fontSize: 'var(--fs-xs)',
                            background: 'var(--bg-card)',
                            color: 'var(--txt-primary)',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* 3. Daftar Nama Petugas (Terfilter Dinamis) */}
                  <form onSubmit={handleSaveEditPetugas} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                        Pilih Petugas ({editConsultantIds.length} dipilih)
                      </span>
                      {editCategory && (
                        <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 600, color: 'var(--txt-success)' }}>
                          Menampilkan: {editCategory === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}
                          {resolvedEditLawField ? ` · Prioritas ${formatLawFieldLabel(resolvedEditLawField)}` : ''}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
                      {editFilteredConsultants.map((c) => {
                        const checked = editConsultantIds.includes(c.id);
                        return (
                          <label
                            key={c.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              padding: '8px 10px',
                              borderRadius: 8,
                              border: `1.5px solid ${checked ? 'var(--brand-primary)' : 'var(--card-border)'}`,
                              background: checked ? 'var(--status-success-bg)' : 'var(--bg-card)',
                              cursor: 'pointer',
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 600,
                              color: 'var(--txt-primary)',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleEditConsultantSelection(c.id)}
                              style={{ width: 15, height: 15, accentColor: '#1F4E42' }}
                            />
                            <span style={{ minWidth: 0, flex: 1 }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span>{c.user.name}</span>
                                {c.isFieldMatch && (
                                  <span
                                    style={{
                                      fontSize: 'var(--fs-2xs)',
                                      fontWeight: 700,
                                      padding: '1px 7px',
                                      borderRadius: 999,
                                      background: 'var(--status-success-bg)',
                                      color: 'var(--txt-success)',
                                      border: '1px solid var(--status-success-border)',
                                    }}
                                  >
                                    Sesuai Bidang
                                  </span>
                                )}
                              </span>
                              <span style={{ display: 'block', fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)', fontWeight: 500 }}>
                                {c.division === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                      {editFilteredConsultants.length === 0 && (
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', padding: '8px 4px' }}>
                          Belum ada petugas pada kategori yang dipilih.
                        </div>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={loading || !editCategory || editConsultantIds.length === 0}
                      className="btn-primary"
                      style={{
                        height: 38,
                        fontSize: 'var(--fs-xs)',
                        opacity: loading || !editCategory || editConsultantIds.length === 0 ? 0.55 : 1,
                        cursor: loading || !editCategory || editConsultantIds.length === 0 ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {loading ? 'Menyimpan...' : `Simpan Perubahan Petugas (${editConsultantIds.length})`}
                    </button>
                  </form>
                </div>
              )}
                </div>
              </div>
            )}

            {/* Kanan: Paralegal Tersertifikasi & Praktikan */}
            <div className="ui-task-card">
              <div className="ui-task-card-head">
                <div className="ui-task-card-title">
                  <span className={`ui-task-icon-box${assignedParalegal ? ' is-done' : ''}`}>
                    <GraduationCap size={15} />
                  </span>
                  <span>Paralegal Tersertifikasi</span>
                </div>
                {statusPill(assignedParalegal ? 'Ditugaskan' : 'Belum Diisi', assignedParalegal ? 'done' : 'todo')}
              </div>

              <div className="ui-task-card-body">

            {assignedParalegal ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                  padding: '10px 13px',
                  borderRadius: 9,
                  background: 'var(--status-success-bg)',
                  border: '1px solid var(--status-success-border)',
                }}
              >
                <div>
                  <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-success)' }}>
                    {assignedParalegal.name}
                  </div>
                  {assignedParalegal.email && (
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>{assignedParalegal.email}</div>
                  )}
                </div>
                {!['SELESAI', 'DITOLAK'].includes(caseData.status) && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleCancelParalegal}
                    style={{
                      background: 'var(--bg-card)',
                      color: 'var(--txt-danger)',
                      border: '1px solid var(--status-danger-border)',
                      padding: '5px 11px',
                      borderRadius: 7,
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 600,
                      cursor: loading ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Batalkan
                  </button>
                )}
              </div>
            ) : !['SELESAI', 'DITOLAK'].includes(caseData.status) ? (
              <form onSubmit={handleAssignParalegal} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <select
                  value={selectedParalegalId}
                  onChange={(e) => setSelectedParalegalId(e.target.value)}
                  style={{
                    flex: '1 1 180px',
                    padding: '8px 11px',
                    borderRadius: 8,
                    border: '1.5px solid var(--card-border)',
                    fontSize: 'var(--fs-xs)',
                    background: 'var(--bg-card)',
                    color: 'var(--txt-primary)',
                  }}
                >
                  <option value="">-- Pilih Paralegal Tersertifikasi --</option>
                  {paralegals.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  disabled={loading || !selectedParalegalId}
                  className="btn-primary"
                  style={{
                    height: 36,
                    padding: '0 14px',
                    fontSize: 'var(--fs-xs)',
                    opacity: loading || !selectedParalegalId ? 0.55 : 1,
                    cursor: loading || !selectedParalegalId ? 'not-allowed' : 'pointer',
                  }}
                >
                  Tugaskan
                </button>
              </form>
            ) : (
              <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>Tidak ada paralegal ditugaskan.</span>
            )}

            {assignedPractitionerList.length > 0 && (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: 8,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--card-border)',
                  fontSize: 'var(--fs-xs)',
                  color: 'var(--txt-secondary)',
                }}
              >
                <strong>Praktikan Klinik Hukum ({assignedPractitionerList.length}):</strong>{' '}
                {assignedPractitionerList.map((p) => p.name).join(', ')}
              </div>
            )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Modal ACC & Penerbitan Legal Opinion (Forest Cream Portal) */}
      {showAccModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setShowAccModal(false);
            }}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 42, 36, 0.52)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
              zIndex: 980,
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="ACC Kasus dan Penerbitan Legal Opinion"
              style={{
                background: 'var(--bg-subtle)',
                borderRadius: 14,
                width: '100%',
                maxWidth: 540,
                overflow: 'hidden',
                border: '1.5px solid var(--border-strong)',
                boxShadow: '0 24px 48px rgba(15, 42, 36, 0.28)',
              }}
            >
              <div
                style={{
                  background: 'var(--brand-primary)',
                  color: 'var(--txt-on-dark)',
                  padding: '16px 20px',
                  borderBottom: '2px solid var(--brand-gold)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-on-dark)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileCheck size={18} /> ACC Kasus &amp; Terbitkan Legal Opinion
                  </h3>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)', marginTop: 2 }}>
                    Hasil Rapat Evaluasi Kelayakan LKBH STHM
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAccModal(false)}
                  className="ui-case-drawer-close"
                  aria-label="Tutup modal ACC"
                >
                  <X size={18} />
                </button>
              </div>

              <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', lineHeight: 1.55, margin: 0 }}>
                  Dengan menyetujui (ACC) perkara ini, dokumen resmi <strong>Legal Opinion</strong> akan diterbitkan sebagai dasar penanganan bantuan hukum LKBH STHM.
                </p>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                  Bentuk Layanan yang Diputuskan
                  <select
                    value={selectedServiceType}
                    onChange={(e) => setSelectedServiceType(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 11px',
                      borderRadius: 8,
                      border: '1.5px solid var(--border-strong)',
                      fontSize: 'var(--fs-sm)',
                      background: 'var(--bg-card)',
                      fontWeight: 600,
                      color: 'var(--txt-primary)',
                    }}
                  >
                    <option value="PENDAMPINGAN_HUKUM">Pendampingan Hukum (Litigasi / Non-Litigasi)</option>
                    <option value="KONSULTASI_HUKUM">Konsultasi Hukum Terarah</option>
                    <option value="LEGAL_OPINION">Legal Opinion Khusus</option>
                    <option value="MEDIASI">Mediasi Perkara</option>
                    <option value="PENDAFTARAN_HKI">Pendaftaran HKI</option>
                    <option value="PRO_BONO">Bantuan Hukum Pro Bono</option>
                  </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                  Catatan Rapat / Dasar Analisis Kelayakan (Opsional)
                  <textarea
                    value={loNotes}
                    onChange={(e) => setLoNotes(filterSafeTextInput(e.target.value, (m) => notify(m, 'error')))}
                    placeholder="Misal: Pemohon memenuhi syarat kriteria bantuan hukum dan kronologi perkara memiliki dasar hukum kuat."
                    rows={3}
                    style={{
                      width: '100%',
                      padding: '9px 11px',
                      borderRadius: 8,
                      border: '1.5px solid var(--border-strong)',
                      fontSize: 'var(--fs-sm)',
                      background: 'var(--bg-card)',
                      color: 'var(--txt-primary)',
                      boxSizing: 'border-box',
                    }}
                  />
                </label>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Atau Unggah Berkas PDF Legal Opinion Mandiri (Opsional)
                  </span>
                  <PdfDropzoneInput
                    file={customLoFile}
                    onChange={(e) => setCustomLoFile(e.target.files?.[0] || null)}
                    disabled={loading}
                    accept="application/pdf,.pdf"
                    formatLabel="PDF"
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => setShowAccModal(false)}
                    disabled={loading}
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-strong)',
                      padding: '9px 15px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: 'var(--fs-sm)',
                      fontWeight: 600,
                      color: 'var(--txt-secondary)',
                    }}
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleAccAndGenerateLO}
                    disabled={loading}
                    style={{
                      background: 'var(--brand-primary)',
                      color: 'var(--txt-on-dark)',
                      border: '1px solid var(--brand-primary)',
                      padding: '9px 18px',
                      borderRadius: 8,
                      cursor: loading ? 'wait' : 'pointer',
                      opacity: loading ? 0.65 : 1,
                      fontWeight: 600,
                      fontSize: 'var(--fs-sm)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                    }}
                  >
                    <FileCheck size={15} />
                    {loading ? 'Menerbitkan...' : 'Konfirmasi ACC & Terbitkan'}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
