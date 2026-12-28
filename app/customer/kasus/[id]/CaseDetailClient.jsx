'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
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
  FileSignature,
  Eye,
  Archive,
  ArchiveRestore,
  Upload
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import CaseStepper from '../../../../src/components/CaseStepper';
import DocumentList from '../../../../src/components/DocumentList';
import DocumentUploader from '../../../../src/components/DocumentUploader';
import ChatThread from '../../../../src/components/ChatThread';
import FileActionButtons from '../../../../src/components/FileActionButtons';
import FilePreviewModal from '../../../../src/components/FilePreviewModal';
import UploadFileNameInput from '../../../../src/components/UploadFileNameInput';
import PdfDropzoneInput from '../../../../src/components/PdfDropzoneInput';
import TaskStatusBadge from '../../../../src/components/TaskStatusBadge';
import { showToast } from '../../../../src/components/GlobalToast';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../../lib/inputSanitizer';
import { parseRevisionInfo } from '../../../../lib/docRevisionHelper';
import { splitFileName, buildFinalFileName, renameFileObject } from '../../../../lib/fileNameHelper';
import {
  COURT_LEVELS,
  CASE_TRACKS,
  getStagesForLevel,
  getCourtLevelLabel,
  getCourtLevelIndex,
  inferDefaultTrack,
} from '../../../../lib/litigationStages';

const NON_LITIGATION_STAGES = [
  'Konsultasi & Penggalian Fakta',
  'Penyusunan Pendapat Hukum / Somasi',
  'Mediasi / Negosiasi',
  'Kesepakatan / Selesai',
];

export default function CaseDetailClient({ caseData, user, role }) {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const [currentCase, setCurrentCase] = useState(caseData);
  const [docs, setDocs] = useState(caseData.documents || []);
  const [hearings, setHearings] = useState(caseData.hearings || []);
  const [activeTab, setActiveTab] = useState('layanan');
  const [deletingDocId, setDeletingDocId] = useState(null);
  const [archivingDocId, setArchivingDocId] = useState(null);
  const [showAddHearing, setShowAddHearing] = useState(false);

  // Upload SKK & 3 Dokumen Resmi Perkara (dengan Preview sebelum upload)
  const [skkFile, setSkkFile] = useState(null);
  const [skkBaseName, setSkkBaseName] = useState('');
  const [skkExt, setSkkExt] = useState('.pdf');
  const [skkPreviewUrl, setSkkPreviewUrl] = useState('');
  const [uploadingSkk, setUploadingSkk] = useState(false);

  const [caseDocKind, setCaseDocKind] = useState('BERITA_ACARA_KONSULTASI');
  const [caseDocFile, setCaseDocFile] = useState(null);
  const [caseDocBaseName, setCaseDocBaseName] = useState('');
  const [caseDocExt, setCaseDocExt] = useState('.pdf');
  const [caseDocPreviewUrl, setCaseDocPreviewUrl] = useState('');
  const [uploadingCaseDoc, setUploadingCaseDoc] = useState(false);

  const [localPreview, setLocalPreview] = useState({ open: false, url: '', name: '' });
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const lastNotifiedMsgIdRef = useRef(null);
  const latestOtherMsgIsoRef = useRef('');
  const chatInitializedRef = useRef(false);

  const chatStorageKey =
    user?.id && currentCase?.id ? `lbh_chat_last_read:${user.id}:${currentCase.id}` : '';

  const markChatAsRead = useCallback(
    (isoTime) => {
      if (!chatStorageKey) return;
      const candidateTs = isoTime || latestOtherMsgIsoRef.current || new Date().toISOString();
      try {
        const prev = window.localStorage.getItem(chatStorageKey);
        if (!prev || new Date(candidateTs).getTime() > new Date(prev).getTime()) {
          window.localStorage.setItem(chatStorageKey, candidateTs);
        }
      } catch {
        // ignore storage errors
      }
      setUnreadChatCount(0);
    },
    [chatStorageKey]
  );

  useEffect(() => {
    if (!chatStorageKey || !(currentCase.consultantId || currentCase.consultant)) return;
    let cancelled = false;

    const pollUnreadMessages = async () => {
      try {
        const res = await fetch(`/api/cases/${currentCase.id}/messages`, { credentials: 'include' });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        const msgs = Array.isArray(data.messages) ? data.messages : [];
        const otherMsgs = msgs.filter((m) => m.sender?.id && m.sender.id !== user.id);
        const latestOther = otherMsgs.at(-1) || null;
        if (latestOther?.createdAt) {
          latestOtherMsgIsoRef.current = latestOther.createdAt;
        }

        if (activeTab === 'pesan') {
          if (latestOther?.id) lastNotifiedMsgIdRef.current = latestOther.id;
          markChatAsRead(latestOther?.createdAt);
          chatInitializedRef.current = true;
          return;
        }

        let lastReadMs = 0;
        try {
          const saved = window.localStorage.getItem(chatStorageKey);
          if (saved) lastReadMs = new Date(saved).getTime() || 0;
        } catch {
          // ignore storage errors
        }

        const unread = otherMsgs.filter((m) => new Date(m.createdAt).getTime() > lastReadMs);
        if (!cancelled) {
          setUnreadChatCount(unread.length);
        }

        if (!chatInitializedRef.current) {
          if (latestOther?.id) lastNotifiedMsgIdRef.current = latestOther.id;
          chatInitializedRef.current = true;
        } else if (latestOther && latestOther.id !== lastNotifiedMsgIdRef.current) {
          lastNotifiedMsgIdRef.current = latestOther.id;
          const senderName = latestOther.sender?.name || 'Pesan Baru';
          const snippet = `${String(latestOther.content || '').slice(0, 60)}${String(latestOther.content || '').length > 60 ? '...' : ''}`;
          showToast(`Pesan baru dari ${senderName}: "${snippet}"`, 'info', 5500);
        }
      } catch {
        // ignore polling error
      }
    };

    pollUnreadMessages();
    const intervalId = window.setInterval(() => {
      if (document.hidden) return;
      pollUnreadMessages();
    }, 15000);
    const onVisibility = () => {
      if (!document.hidden) pollUnreadMessages();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [chatStorageKey, currentCase.id, currentCase.consultantId, currentCase.consultant, user?.id, activeTab, markChatAsRead]);

  useEffect(() => {
    return () => {
      if (skkPreviewUrl) URL.revokeObjectURL(skkPreviewUrl);
      if (caseDocPreviewUrl) URL.revokeObjectURL(caseDocPreviewUrl);
    };
  }, [skkPreviewUrl, caseDocPreviewUrl]);

  const handleToggleArchiveDoc = async (doc) => {
    if (!doc?.id) return;
    setArchivingDocId(doc.id);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isArchived: !doc.isArchived }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui status arsip.');
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? data.document : d)));
      notify(data.message);
    } catch (err) {
      notify(err.message || 'Gagal memperbarui status arsip.');
    } finally {
      setArchivingDocId(null);
    }
  };

  const handleUploadSkk = async (e) => {
    e.preventDefault();
    if (!skkFile) {
      notify('Pilih file PDF Surat Kuasa Khusus (SKK) terlebih dahulu.');
      return;
    }
    const isPdf = skkFile.type === 'application/pdf' || skkFile.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      notify('File SKK wajib berformat PDF (.pdf).');
      return;
    }
    setUploadingSkk(true);
    try {
      const fd = new FormData();
      const baseWithName = buildFinalFileName(skkBaseName, skkExt || '.pdf', skkFile.name);
      const uploadName = /surat[\s_]*kuasa|skk/i.test(baseWithName)
        ? baseWithName
        : `[SKK]_${baseWithName}`;
      const renamedFile = new File([skkFile], uploadName, { type: skkFile.type || 'application/pdf' });
      fd.append('file', renamedFile);
      fd.append('source', 'CONSULTANT_GENERATED');
      const res = await fetch(`/api/cases/${currentCase.id}/documents`, { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah SKK.');
      setDocs((prev) => [data.document, ...prev]);
      if (skkPreviewUrl) URL.revokeObjectURL(skkPreviewUrl);
      setSkkFile(null);
      setSkkBaseName('');
      setSkkExt('.pdf');
      setSkkPreviewUrl('');
      notify(`Surat Kuasa Khusus "${data.document.fileName}" berhasil diunggah.`);
    } catch (err) {
      notify(err.message || 'Gagal mengunggah SKK.');
    } finally {
      setUploadingSkk(false);
    }
  };

  const handleUploadOfficialCaseDoc = async (e) => {
    e.preventDefault();
    if (!caseDocFile) {
      notify('Pilih file PDF dokumen perkara terlebih dahulu.');
      return;
    }
    const isPdf = caseDocFile.type === 'application/pdf' || caseDocFile.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      notify('Berkas perkara wajib berformat PDF (.pdf).');
      return;
    }
    const prefixMap = {
      BERITA_ACARA_KONSULTASI: '[Berita Acara Konsultasi] ',
      SOMASI: '[Somasi] ',
      LEGAL_OPINION_PERKARA: '[Legal Opinion Perkara] ',
      BERITA_ACARA_MEDIASI: '[Berita Acara Mediasi] ',
    };
    const prefix = prefixMap[caseDocKind] || '';
    const customFinalName = buildFinalFileName(caseDocBaseName, caseDocExt || '.pdf', caseDocFile.name);
    const uploadName = customFinalName.startsWith('[') ? customFinalName : `${prefix}${customFinalName}`;
    setUploadingCaseDoc(true);
    try {
      const fd = new FormData();
      const renamedFile = new File([caseDocFile], uploadName, { type: caseDocFile.type || 'application/pdf' });
      fd.append('file', renamedFile);
      fd.append('source', 'CONSULTANT_GENERATED');
      const res = await fetch(`/api/cases/${currentCase.id}/documents`, { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah berkas perkara.');
      setDocs((prev) => [data.document, ...prev]);
      if (caseDocPreviewUrl) URL.revokeObjectURL(caseDocPreviewUrl);
      setCaseDocFile(null);
      setCaseDocBaseName('');
      setCaseDocExt('.pdf');
      setCaseDocPreviewUrl('');
      notify(`Berkas "${data.document.fileName}" berhasil diunggah ke berkas perkara.`);
    } catch (err) {
      notify(err.message || 'Gagal mengunggah berkas perkara.');
    } finally {
      setUploadingCaseDoc(false);
    }
  };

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

  const initialIsLitigasi =
    (caseData.caseCategory ||
      caseData.consultant?.division ||
      (caseData.serviceType === 'PENDAMPINGAN_HUKUM' || caseData.serviceType === 'PRO_BONO'
        ? 'LITIGASI'
        : 'NON_LITIGASI')) === 'LITIGASI';

  // Consultant workspace states
  const [notesInput, setNotesInput] = useState(caseData.consultationNotes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [savingNonLitStage, setSavingNonLitStage] = useState(false);
  const [finishingCase, setFinishingCase] = useState(false);
  const [currentStage, setCurrentStage] = useState(
    caseData.litigationStage || (initialIsLitigasi ? defaultStages[0] : NON_LITIGATION_STAGES[0])
  );

  // Case completion & submission states
  const [showSubmitCompletionModal, setShowSubmitCompletionModal] = useState(false);
  const [completionNotes, setCompletionNotes] = useState(caseData.closingNotes || caseData.consultationNotes || '');
  const [uploadedClosingFiles, setUploadedClosingFiles] = useState([]); // [{ file, previewUrl }]
  const [previewClosingIdx, setPreviewClosingIdx] = useState(0);
  const [submittingCompletion, setSubmittingCompletion] = useState(false);

  const handleAddClosingFiles = (e) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length === 0) return;
    const invalid = picked.find((f) => !(f.type === 'application/pdf' || f.name?.toLowerCase().endsWith('.pdf')));
    if (invalid) {
      const msg = `Berkas "${invalid.name}" wajib berformat PDF (.pdf).`;
      showValidationAlert(msg);
      notify(msg);
      e.target.value = '';
      return;
    }
    const entries = picked.map((file) => {
      const { baseName, ext } = splitFileName(file.name, '.pdf');
      return {
        file,
        customBase: baseName,
        ext: ext || '.pdf',
        previewUrl: URL.createObjectURL(file),
      };
    });
    setUploadedClosingFiles((prev) => [...prev, ...entries]);
    e.target.value = '';
  };

  const handleRenameClosingFile = (idx, nextBase) => {
    setUploadedClosingFiles((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, customBase: nextBase } : item))
    );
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
    location: '',
    notes: ''
  });
  const [customCaseTrack, setCustomCaseTrack] = useState('');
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
      label: 'Catatan rekomendasi petugas',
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
          litigationStage: prev.litigationStage || currentStage,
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

  const handleUpdateNonLitStage = async (nextStage) => {
    if (!showConsultantControls || isWaitingSecretary) return;
    setSavingNonLitStage(true);
    try {
      const res = await fetch(`/api/cases/${caseData.id}/process`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ litigationStage: nextStage }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui tahapan Non-Litigasi.');
      setCurrentStage(nextStage);
      setCurrentCase((prev) => ({
        ...prev,
        litigationStage: nextStage,
        status: prev.status === 'DITUGASKAN' ? 'PROSES' : prev.status,
      }));
      notify(`Tahapan Non-Litigasi diperbarui ke "${nextStage}".`);
    } catch (err) {
      notify(err.message || 'Gagal memperbarui tahapan.');
    } finally {
      setSavingNonLitStage(false);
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

    const effectiveCaseTrack = newHearing.caseTrack === 'LAINNYA'
      ? customCaseTrack.trim()
      : newHearing.caseTrack;
    if (newHearing.caseTrack === 'LAINNYA' && effectiveCaseTrack.length < 2) {
      const msg = 'Harap tuliskan bidang hukum saat memilih Lainnya (minimal 2 karakter).';
      showValidationAlert(msg);
      notify(msg);
      return;
    }

    setSavingHearing(true);
    try {
      const res = await fetch(`/api/cases/${caseData.id}/hearings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newHearing, caseTrack: effectiveCaseTrack })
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
        setCustomCaseTrack('');
        setNewHearing({
          title: '',
          date: new Date().toISOString().split('T')[0],
          courtLevel: newHearing.courtLevel,
          caseTrack: newHearing.caseTrack,
          stage: getStagesForLevel(newHearing.courtLevel, newHearing.caseTrack)[0],
          location: '',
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

  // Submit case completion: all existing case docs auto-included + optional extra PDFs -> Klinik Hukum Anonymization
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

    const existingDocsCount = docs.filter((d) => !d.isAnonymized).length;
    if (existingDocsCount === 0 && uploadedClosingFiles.length === 0) {
      const msg = 'Perkara belum memiliki berkas sama sekali. Unggah minimal satu file PDF sebelum mengajukan.';
      showValidationAlert(msg);
      notify(msg);
      return;
    }

    if (uploadedClosingFiles.length > 0) {
      const invalid = uploadedClosingFiles.find(
        ({ file }) => !(file.type === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf'))
      );
      if (invalid) {
        const msg = `Berkas "${invalid.file.name}" wajib berformat PDF (.pdf).`;
        showValidationAlert(msg);
        notify(msg);
        return;
      }
    }

    setSubmittingCompletion(true);
    try {
      const formData = new FormData();
      formData.append('closingNotes', completionNotes.trim());
      uploadedClosingFiles.forEach((item) => {
        formData.append('files', renameFileObject(item.file, item.customBase));
      });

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
          closingDocName: data.case?.closingDocName || prev.closingDocName,
          closingSubmittedAt: new Date().toISOString(),
          closingRejectionReason: null,
        }));
        if (data.case?.documents) {
          setDocs(data.case.documents);
        }
        clearClosingFiles();
        setShowSubmitCompletionModal(false);
        window.dispatchEvent(new Event('lbh:refresh-badges'));
        notify(data.message || 'Seluruh berkas perkara berhasil dikirim ke Divisi Klinik Hukum untuk proses anonimisasi.');
      } else {
        notify(`Gagal: ${data.error}`);
      }
    } catch {
      notify('Terjadi kesalahan jaringan saat mengajukan penyelesaian.');
    } finally {
      setSubmittingCompletion(false);
    }
  };

  // Find Gelar Kasus Legal Opinion document (exclude Legal Opinion Perkara uploaded by Petugas)
  const legalOpinionDoc = docs.find(
    (d) =>
      !/\[legal opinion perkara\]/i.test(d.fileName || '') &&
      (d.fileName?.toLowerCase().includes('legal_opinion') ||
        /legal[\s_]*opinion[\s_]*(ketua|gelar)/i.test(d.fileName || '') ||
        (d.source === 'CONSULTANT_GENERATED' && d.isGenerated && d.fileName?.toLowerCase().includes('legal')))
  );

  // Find Surat Kuasa document
  const suratKuasaDoc = docs.find(
    (d) => d.fileName?.toLowerCase().includes('surat_kuasa') || d.fileName?.toLowerCase().includes('skk')
  );

  const isConsultationService =
    currentCase.serviceType === 'KONSULTASI_HUKUM' || currentCase.serviceType === 'LEGAL_OPINION';
  const isLitigationService =
    currentCase.serviceType === 'PENDAMPINGAN_HUKUM' ||
    currentCase.serviceType === 'PRO_BONO';

  const resolvedCategory =
    currentCase.caseCategory ||
    currentCase.consultant?.division ||
    (isLitigationService ? 'LITIGASI' : 'NON_LITIGASI');
  const isLitigationCase = resolvedCategory === 'LITIGASI';
  const categoryLabel = isLitigationCase ? 'Litigasi' : 'Non-Litigasi';
  const lawFieldLabel =
    currentCase.lawField === 'PIDANA' ? 'Pidana' : currentCase.lawField === 'PERDATA' ? 'Perdata' : null;

  const isWaitingSecretary = currentCase.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS';
  const isCompleted = currentCase.status === 'SELESAI';
  const isConsultantLocked = role === 'CONSULTANT' && (isWaitingSecretary || isCompleted);
  const showConsultantControls = role === 'CONSULTANT' && !isCompleted;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingBottom: 48 }}>
      {/* Top Bar: Back Button + Submission Date */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <button
          type="button"
          onClick={() => router.back()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            background: 'var(--bg-card)',
            border: '1px solid var(--card-border)',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 'var(--fs-sm)',
            fontWeight: 600,
            color: 'var(--txt-secondary)',
            padding: '6px 12px',
          }}
        >
          <ArrowLeft size={15} /> Kembali
        </button>

        <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontWeight: 500 }}>
          Diajukan: <strong>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(currentCase.createdAt))}</strong>
        </span>
      </div>

      {/* Unified Highlighted Case Header Card */}
      <div
        className={`ui-card ${
          currentCase.status === 'MENUNGGU_DOKUMEN'
            ? 'ui-card-accent-danger'
            : currentCase.status === 'DIAJUKAN'
              ? 'ui-card-accent-gold'
              : 'ui-card-accent-forest'
        }`}
        style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ flex: '1 1 380px', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span className="cust-case-code" style={{ fontSize: 'var(--fs-sm)', margin: 0 }}>
                {currentCase.code}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(currentCase.code);
                  notify('Kode disalin!');
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 30,
                  height: 30,
                  borderRadius: 7,
                  border: '1px solid var(--card-border)',
                  background: 'var(--bg-subtle)',
                  color: 'var(--txt-secondary)',
                  cursor: 'pointer',
                }}
                title="Salin Kode"
              >
                <Copy size={14} strokeWidth={1.8} />
              </button>
              <span
                style={{
                  fontSize: 'var(--fs-xs)',
                  padding: '3px 10px',
                  borderRadius: 6,
                  background: resolvedCategory === 'LITIGASI' ? 'var(--status-info-bg)' : 'var(--status-success-bg)',
                  color: resolvedCategory === 'LITIGASI' ? 'var(--txt-info)' : 'var(--txt-success)',
                  border: `1px solid ${resolvedCategory === 'LITIGASI' ? 'var(--status-info-border)' : 'var(--status-success-border)'}`,
                  fontWeight: 600,
                }}
              >
                {categoryLabel}{lawFieldLabel ? ` · ${lawFieldLabel}` : ''}
              </span>
              <span
                style={{
                  fontSize: 'var(--fs-xs)',
                  padding: '3px 10px',
                  borderRadius: 6,
                  background: 'var(--status-success-bg)',
                  color: 'var(--txt-success)',
                  border: '1px solid var(--status-success-border)',
                  fontWeight: 600,
                }}
              >
                Pro Bono
              </span>
              {currentCase.litigationStage && (
                <span
                  style={{
                    fontSize: 'var(--fs-xs)',
                    padding: '3px 10px',
                    borderRadius: 6,
                    background: 'var(--status-warning-bg)',
                    color: 'var(--txt-warning)',
                    border: '1px solid var(--status-warning-border)',
                    fontWeight: 600,
                  }}
                >
                  Tahap: {currentCase.litigationStage}
                </span>
              )}
            </div>

            <h1 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--txt-primary)', margin: 0, lineHeight: 1.35 }}>
              {currentCase.title}
            </h1>
          </div>

          {/* Right Highlighted Primary Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, flexShrink: 0 }}>
            {showConsultantControls && (
              isWaitingSecretary ? (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 14px',
                    background: 'var(--status-warning-bg)',
                    border: '1px solid var(--status-warning-border)',
                    color: 'var(--txt-warning)',
                    borderRadius: 8,
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 600,
                  }}
                >
                  <Clock size={15} /> Menunggu Verifikasi Sekretariat
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSubmitCompletionModal(true)}
                  className="btn-primary"
                >
                  <FileCheck size={16} /> Selesaikan Perkara
                </button>
              )
            )}

            {legalOpinionDoc && (
              <FileActionButtons
                docId={legalOpinionDoc.id}
                fileUrl={legalOpinionDoc.fileUrl}
                fileName={legalOpinionDoc.fileName}
                previewLabel="Preview Legal Opinion"
                downloadLabel="Unduh LO"
                variant="green"
              />
            )}
          </div>
        </div>

        {/* Compact 1-Row Key Metadata Strip (Pemohon / Petugas / SPRIN) */}
        {(currentCase.consultant || ((role === 'CONSULTANT' || role === 'ADMIN') && currentCase.client)) && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 14,
              padding: '12px 14px',
              background: 'var(--bg-subtle)',
              borderRadius: 10,
              border: '1px solid var(--card-border)',
              fontSize: 'var(--fs-sm)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
              {(role === 'CONSULTANT' || role === 'ADMIN') && currentCase.client && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: 'var(--forest-deep)',
                      color: 'var(--txt-on-dark)',
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 700,
                      fontSize: 'var(--fs-xs)',
                      flexShrink: 0,
                    }}
                  >
                    {currentCase.client.name?.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)', fontWeight: 600 }}>Pemohon</div>
                    <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>
                      {currentCase.client.name}
                      {currentCase.client.phone ? <span style={{ fontWeight: 400, color: 'var(--txt-muted)' }}> · {currentCase.client.phone}</span> : null}
                    </div>
                  </div>
                </div>
              )}

              {currentCase.consultant && role !== 'CONSULTANT' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: 'var(--forest-deep)',
                      color: 'var(--txt-on-dark)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <UserCheck size={16} />
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)', fontWeight: 600 }}>Kuasa Hukum / Petugas</div>
                    <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>
                      {currentCase.consultant.name}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {currentCase.sprinNumber && (
              <div
                style={{
                  background: 'var(--bg-card)',
                  padding: '6px 12px',
                  borderRadius: 7,
                  border: '1px solid var(--card-border)',
                  fontSize: 'var(--fs-xs)',
                }}
              >
                <span style={{ color: 'var(--txt-muted)' }}>SPRIN: </span>
                <strong style={{ color: 'var(--txt-primary)' }}>{currentCase.sprinNumber}</strong>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Actionable Status Banners Only (Revision / Waiting / Completed) */}
      {!legalOpinionDoc && currentCase.status === 'MENUNGGU_DOKUMEN' && (
        <div
          style={{
            background: 'var(--status-danger-bg)',
            borderRadius: 12,
            padding: '18px 20px',
            border: '1.5px solid var(--status-danger-border)',
            color: 'var(--txt-danger)',
          }}
        >
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 14 }}>
            <ShieldAlert size={22} color="#991B1B" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <strong style={{ fontSize: 'var(--fs-base)', display: 'block', color: 'var(--txt-danger)' }}>
                Data / Berkas Pengajuan Tidak Sesuai — Menunggu Revisi Anda
              </strong>
              <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-sm)', color: 'var(--txt-danger)', lineHeight: 1.5 }}>
                Sekretaris LKBH STHM menemukan berkas yang kurang atau tidak sesuai. Unggah berkas revisi lalu kirim ulang agar validasi dilanjutkan.
              </p>
            </div>
          </div>

          {revisionInfo.flaggedFiles.length > 0 && (
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--status-danger-border)', borderRadius: 8, padding: '10px 14px', marginBottom: 12 }}>
              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-danger)', marginBottom: 6 }}>
                Berkas yang Perlu Direvisi:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {revisionInfo.flaggedFiles.map((f) => (
                  <span key={f} style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, padding: '3px 10px', borderRadius: 999, background: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: '1px solid var(--status-danger-border)' }}>
                    • {f}
                  </span>
                ))}
              </div>
            </div>
          )}

          {revisionInfo.notes && (
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--status-danger-border)', borderRadius: 8, padding: '10px 14px', marginBottom: 12, fontSize: 'var(--fs-sm)', color: 'var(--txt-danger)' }}>
              <strong>Catatan Sekretaris:</strong> {revisionInfo.notes}
            </div>
          )}

          {role === 'CUSTOMER' && (
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--status-danger-border)', borderRadius: 10, padding: '14px 16px' }}>
              <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)', marginBottom: 8 }}>
                Unggah Berkas Revisi / Kekurangan (Wajib PDF):
              </div>
              <DocumentUploader caseId={currentCase.id} role={role} onUploaded={handleUploaded} onNotify={notify} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingTop: 10, borderTop: '1px solid #FEE2E2' }}>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                  Total dokumen terlampir: <strong>{docs.length} berkas</strong>.
                </span>
                <button
                  type="button"
                  disabled={resubmitting}
                  onClick={handleResubmitRevision}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 16px',
                    borderRadius: 8,
                    border: 'none',
                    background: 'var(--status-danger-solid)',
                    color: 'var(--txt-on-dark)',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 600,
                    cursor: resubmitting ? 'wait' : 'pointer',
                  }}
                >
                  <Send size={14} /> {resubmitting ? 'Mengirim Ulang...' : 'Kirim Ulang Berkas Revisi'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {!legalOpinionDoc && currentCase.status === 'DIAJUKAN' && (
        <div
          style={{
            background: 'var(--status-warning-bg)',
            borderRadius: 10,
            padding: '13px 16px',
            border: '1px solid var(--status-warning-border)',
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            color: 'var(--txt-warning)',
          }}
        >
          <Clock size={19} style={{ flexShrink: 0 }} />
          <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.5 }}>
            <strong>Status DIAJUKAN (Menunggu Rapat Tim LKBH STHM):</strong> Uraian kronologi dan dokumen kelayakan sedang dibahas tim. Dokumen Legal Opinion akan tersedia setelah disetujui.
          </div>
        </div>
      )}

      {/* Case Stepper */}
      <div className="ui-card" style={{ padding: '16px 20px' }}>
        <CaseStepper
          status={currentCase.status}
          consultant={role === 'CUSTOMER' ? currentCase.consultant : null}
          hasRating={Boolean(currentCase.hasRating)}
          showRatingPrompt={role === 'CUSTOMER'}
        />
      </div>

      {/* 4 Focused Sliding Tabs */}
      <div className="cust-tabs-bar" role="tablist" aria-label="Navigasi Detail Perkara">
        {[
          { key: 'layanan', label: isLitigationCase ? 'Penanganan & Sidang' : 'Penanganan & Arahan', icon: Scale },
          { key: 'dokumen', label: `Berkas & Template (${docs.length})`, icon: FileText },
          { key: 'detail', label: 'Kronologi Kasus', icon: ClipboardList },
          ...((currentCase.consultantId || currentCase.consultant)
            ? [{ key: 'pesan', label: 'Pesan / Diskusi', icon: Send, badgeCount: unreadChatCount }]
            : []),
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveTab(tab.key);
                if (tab.key === 'pesan') {
                  markChatAsRead();
                }
              }}
              className={`cust-tab-btn ${isActive ? 'is-active' : ''}`}
            >
              {isActive && (
                <motion.span
                  layoutId="case-detail-active-tab"
                  className="cust-tab-pill-bg"
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 32 }
                  }
                />
              )}
              <tab.icon size={15} />
              <span>{tab.label}</span>
              {Number(tab.badgeCount || 0) > 0 && (
                <span
                  aria-label={`${tab.badgeCount} pesan belum dibaca`}
                  className="portal-nav-badge"
                >
                  {tab.badgeCount > 99 ? '99+' : tab.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PENANGANAN & SIDANG (Fokus Kerja Inti Perkara — Tanpa Form Dokumen yang Menumpuk) */}
      {activeTab === 'layanan' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Alert Status Verifikasi Sekretaris */}
          {currentCase.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS' && (
            <div
              style={{
                background: 'var(--status-warning-bg)',
                borderRadius: 12,
                padding: '16px 20px',
                border: '1px solid var(--status-warning-border)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
              }}
            >
              <Clock size={20} color="#7A5312" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1 }}>
                <h4 style={{ margin: '0 0 4px', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-warning)' }}>
                  Penyelesaian Perkara Diajukan — Tahap Anonimisasi &amp; Verifikasi Dossier
                </h4>
                <p style={{ margin: '0 0 8px', fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.5 }}>
                  Seluruh berkas perkara (<strong>{currentCase.closingDocName || `${docs.filter((d) => !d.isAnonymized).length} berkas`}</strong>) sedang diproses anonimisasi oleh <strong>Divisi Klinik Hukum</strong> sebelum ACC akhir oleh <strong>Sekretaris LKBH</strong>.
                </p>
                {currentCase.closingNotes && (
                  <div style={{ background: 'var(--bg-card)', padding: '9px 12px', borderRadius: 8, border: '1px solid var(--status-warning-border)', fontSize: 'var(--fs-xs)', color: 'var(--txt-primary)' }}>
                    <strong>Ringkasan Penanganan:</strong> {currentCase.closingNotes}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Banner Dokumen Hasil Akhir (Perkara Selesai / ACC Sekretaris) */}
          {currentCase.status === 'SELESAI' && currentCase.closingDocUrl && (
            <div
              style={{
                background: 'var(--status-success-bg)',
                borderRadius: 12,
                padding: '16px 20px',
                border: '1px solid var(--status-success-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 14,
              }}
            >
              <div>
                <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-success)' }}>
                  PERKARA SELESAI (DI-ACC SEKRETARIAT LKBH)
                </div>
                <h4 style={{ margin: '2px 0 4px', fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Dokumen Hasil Akhir: {currentCase.closingDocName || 'Dokumen_Hasil.pdf'}
                </h4>
                {currentCase.closingNotes && (
                  <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)' }}>{currentCase.closingNotes}</p>
                )}
              </div>
              <FileActionButtons
                fileUrl={currentCase.closingDocUrl}
                fileName={currentCase.closingDocName || 'Dokumen_Hasil.pdf'}
                previewLabel="Preview Hasil"
                downloadLabel="Unduh PDF"
                variant="green"
              />
            </div>
          )}

          {/* Alert Penolakan dari Sekretaris (Revisi Diperlukan) */}
          {currentCase.closingRejectionReason && currentCase.status === 'PROSES' && (
            <div
              style={{
                background: 'var(--status-danger-bg)',
                borderRadius: 12,
                padding: '16px 20px',
                border: '1px solid var(--status-danger-border)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
              }}
            >
              <ShieldAlert size={20} color="#991B1B" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1 }}>
                <h4 style={{ margin: '0 0 4px', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-danger)' }}>
                  Permintaan Revisi Dokumen Hasil dari Sekretaris LKBH
                </h4>
                <p style={{ margin: '0 0 10px', fontSize: 'var(--fs-sm)', color: 'var(--txt-danger)', lineHeight: 1.5 }}>
                  Catatan Evaluasi Sekretariat: <strong>&ldquo;{currentCase.closingRejectionReason}&rdquo;</strong>
                </p>
                {role === 'CONSULTANT' && (
                  <button
                    type="button"
                    onClick={() => setShowSubmitCompletionModal(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 14px',
                      background: 'var(--status-danger-solid)',
                      color: 'var(--txt-on-dark)',
                      border: 'none',
                      borderRadius: 8,
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <FileCheck size={14} /> Ajukan Ulang Berkas Revisi
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAHAPAN PROGRES NON-LITIGASI */}
          {!isLitigationCase && (
            <div className="ui-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                    Tahapan Progres Non-Litigasi
                  </h3>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                    {showConsultantControls && !isWaitingSecretary
                      ? 'Klik tahapan di bawah untuk memperbarui progres penanganan perkara di luar pengadilan.'
                      : 'Pemantauan tahapan penanganan perkara di luar pengadilan.'}
                  </span>
                </div>
                {currentCase.litigationStage && (
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, padding: '4px 10px', borderRadius: 6, background: 'var(--status-success-bg)', color: 'var(--txt-success)', border: '1px solid var(--status-success-border)' }}>
                    Saat Ini: {currentCase.litigationStage}
                  </span>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                {NON_LITIGATION_STAGES.map((stageName, idx) => {
                  const activeStage = currentCase.litigationStage || NON_LITIGATION_STAGES[0];
                  const activeIdx = NON_LITIGATION_STAGES.indexOf(activeStage);
                  const isCurrent = activeStage === stageName;
                  const isDone = activeIdx > idx;
                  const canClick = showConsultantControls && !isWaitingSecretary && !savingNonLitStage;

                  return (
                    <button
                      key={stageName}
                      type="button"
                      disabled={!canClick}
                      onClick={() => canClick && handleUpdateNonLitStage(stageName)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        padding: '11px 12px',
                        borderRadius: 9,
                        border: `1.5px solid ${isCurrent ? 'var(--brand-primary)' : isDone ? 'var(--status-success-border)' : 'var(--card-border)'}`,
                        background: isCurrent ? 'var(--status-success-bg)' : isDone ? '#F6FBF7' : 'var(--bg-subtle)',
                        color: isCurrent ? 'var(--txt-primary)' : isDone ? 'var(--txt-success)' : 'var(--ink-secondary)',
                        fontSize: 'var(--fs-sm)',
                        fontWeight: isCurrent ? 700 : 600,
                        textAlign: 'left',
                        cursor: canClick ? 'pointer' : 'default',
                      }}
                    >
                      <span
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          background: isCurrent ? 'var(--brand-primary)' : isDone ? 'var(--status-success-solid)' : '#C8BBAE',
                          color: 'var(--txt-on-dark)',
                          fontSize: 'var(--fs-xs)',
                          fontWeight: 700,
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {idx + 1}
                      </span>
                      <span>{stageName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* LINIMASA AGENDA SIDANG (Khusus Litigasi — Dipindah ke Atas agar Langsung Terlihat!) */}
          {isLitigationCase && (
            <div className="ui-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                    Linimasa Agenda Sidang &amp; Pendampingan ({litigationHearings.length})
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                    Jenjang peradilan (Tingkat Pertama → Banding → Kasasi → PK) dan jadwal persidangan.
                  </p>
                </div>

                {showConsultantControls && (
                  suratKuasaDoc ? (
                    <button
                      type="button"
                      disabled={isWaitingSecretary}
                      onClick={() => setShowAddHearing(true)}
                      className="btn-primary"
                      style={{
                        height: 36,
                        padding: '0 14px',
                        fontSize: 'var(--fs-xs)',
                        opacity: isWaitingSecretary ? 0.55 : 1,
                        cursor: isWaitingSecretary ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <Plus size={14} /> {isWaitingSecretary ? 'Terkunci' : 'Tambah Agenda'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab('dokumen')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        height: 36,
                        padding: '0 13px',
                        borderRadius: 8,
                        border: '1px solid var(--status-warning-border)',
                        background: 'var(--status-warning-bg)',
                        color: 'var(--txt-warning)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <FileSignature size={14} /> Unggah SKK Dulu di Tab Berkas
                    </button>
                  )
                )}
              </div>

              {/* Stepper 4 Jenjang Peradilan (Forest Cream) */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: 8,
                  marginBottom: 16,
                  padding: '12px',
                  background: 'var(--bg-subtle)',
                  borderRadius: 10,
                  border: '1px solid var(--card-border)',
                }}
              >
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
                        padding: '9px 11px',
                        borderRadius: 8,
                        background: isActive ? 'var(--status-success-bg)' : isPassed ? '#F6FBF7' : 'var(--bg-card)',
                        border: isActive
                          ? '1.5px solid #1F4E42'
                          : isPassed
                            ? '1px solid #A7D7B8'
                            : '1px solid var(--card-border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                        <span
                          style={{
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 700,
                            color: isActive ? 'var(--txt-brand)' : isPassed ? 'var(--txt-success)' : 'var(--muted)',
                          }}
                        >
                          {idx + 1}. {lvl.short}
                        </span>
                        {countAtLevel > 0 && (
                          <span
                            style={{
                              fontSize: 'var(--fs-2xs)',
                              fontWeight: 700,
                              padding: '1px 7px',
                              borderRadius: 999,
                              background: isActive ? 'var(--brand-primary)' : 'var(--status-success-solid)',
                              color: 'var(--txt-on-dark)',
                            }}
                          >
                            {countAtLevel}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                        {isActive ? 'Jenjang Berjalan' : isPassed ? 'Terlewati' : 'Belum Memasuki'}
                      </div>
                    </div>
                  );
                })}
              </div>

              {litigationHearings.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '28px 18px', background: 'var(--bg-subtle)', borderRadius: 10, border: '1px dashed var(--card-border)' }}>
                  <Calendar size={28} style={{ color: 'var(--txt-muted)', opacity: 0.55, margin: '0 auto 8px' }} />
                  <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)', fontWeight: 600 }}>
                    Belum ada agenda sidang atau pemeriksaan yang dijadwalkan.
                  </p>
                  {role === 'CONSULTANT' && (
                    <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                      {suratKuasaDoc
                        ? 'Klik tombol Tambah Agenda di atas untuk mencatat jadwal sidang berjenjang atau pendampingan BAP.'
                        : 'Unggah Surat Kuasa Khusus (SKK) terlebih dahulu pada tab Berkas & Template.'}
                    </p>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {litigationHearings.map((h, idx) => (
                    <div
                      key={h.id || idx}
                      style={{
                        display: 'flex',
                        gap: 14,
                        padding: '14px 16px',
                        background: 'var(--bg-subtle)',
                        borderRadius: 10,
                        border: '1px solid var(--card-border)',
                        alignItems: 'flex-start',
                      }}
                    >
                      <div
                        style={{
                          minWidth: 74,
                          textAlign: 'center',
                          padding: '6px 8px',
                          background: 'var(--bg-card)',
                          borderRadius: 8,
                          border: '1px solid var(--card-border)',
                        }}
                      >
                        <div style={{ fontSize: 'var(--fs-2xs)', fontWeight: 700, color: 'var(--txt-brand)' }}>
                          {new Date(h.date).toLocaleDateString('id-ID', { month: 'short' }).toUpperCase()}
                        </div>
                        <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-primary)', lineHeight: 1.15 }}>
                          {new Date(h.date).getDate()}
                        </div>
                        <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)' }}>
                          {new Date(h.date).getFullYear()}
                        </div>
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
                          <h4 style={{ margin: 0, fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                            {h.title}
                          </h4>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            <span style={{ fontSize: 'var(--fs-2xs)', background: 'var(--brand-primary)', color: 'var(--txt-on-dark)', padding: '2px 8px', borderRadius: 5, fontWeight: 600 }}>
                              {getCourtLevelLabel(h.courtLevel || 'TINGKAT_PERTAMA')}
                            </span>
                            {h.caseTrack && (
                              <span
                                style={{
                                  fontSize: 'var(--fs-2xs)',
                                  background: h.caseTrack === 'PIDANA' ? 'var(--status-danger-bg)' : 'var(--status-success-bg)',
                                  color: h.caseTrack === 'PIDANA' ? 'var(--txt-danger)' : 'var(--txt-success)',
                                  padding: '2px 8px',
                                  borderRadius: 5,
                                  fontWeight: 600,
                                  border: `1px solid ${h.caseTrack === 'PIDANA' ? 'var(--status-danger-border)' : 'var(--status-success-border)'}`,
                                }}
                              >
                                {h.caseTrack === 'PIDANA' ? 'Pidana' : 'Perdata'}
                              </span>
                            )}
                            {h.stage && (
                              <span style={{ fontSize: 'var(--fs-2xs)', background: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: '1px solid var(--status-warning-border)', padding: '2px 8px', borderRadius: 5, fontWeight: 600 }}>
                                {h.stage}
                              </span>
                            )}
                          </div>
                        </div>

                        {h.location && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginBottom: 6 }}>
                            <MapPin size={13} /> {h.location}
                          </div>
                        )}

                        {h.notes && (
                          <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.55, background: 'var(--bg-card)', padding: '8px 12px', borderRadius: 7, border: '1px solid var(--card-border)' }}>
                            {h.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CATATAN REKOMENDASI & ARAHAN PETUGAS */}
          <div className="ui-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--status-success-bg)', color: 'var(--txt-success)', border: '1px solid var(--status-success-border)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <Scale size={17} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Catatan Rekomendasi &amp; Arahan Petugas
                </h3>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                  Analisis yuridis dan langkah konkret untuk klien (SOP-04 LKBH STHM)
                </span>
              </div>
            </div>

            {showConsultantControls ? (
              <div>
                <textarea
                  value={notesInput}
                  disabled={isWaitingSecretary}
                  onChange={(e) => setNotesInput(filterSafeTextInput(e.target.value, notify))}
                  placeholder="Tuliskan analisis pokok perkara, dasar regulasi, pertimbangan hukum, dan petunjuk langkah konkret yang harus dilakukan klien."
                  rows={5}
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: 9,
                    border: '1.5px solid var(--card-border)',
                    fontSize: 'var(--fs-sm)',
                    lineHeight: 1.6,
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    boxSizing: 'border-box',
                    background: isWaitingSecretary ? '#F4EFE6' : 'var(--bg-card)',
                    color: 'var(--txt-primary)',
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, flexWrap: 'wrap', gap: 10 }}>
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: notesInput.trim().length < 20 ? 'var(--txt-danger)' : 'var(--txt-success)' }}>
                    Minimal 20 karakter ({notesInput.trim().length} karakter) · Huruf, angka, titik (.), koma (,).
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    disabled={savingNotes || isWaitingSecretary}
                    className="btn-primary"
                    style={{
                      height: 38,
                      padding: '0 16px',
                      fontSize: 'var(--fs-sm)',
                      opacity: savingNotes || isWaitingSecretary ? 0.55 : 1,
                      cursor: savingNotes || isWaitingSecretary ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <CheckCircle2 size={15} /> {savingNotes ? 'Menyimpan...' : 'Simpan & Publikasikan ke Klien'}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ background: 'var(--bg-subtle)', padding: '14px 16px', borderRadius: 9, border: '1px solid var(--card-border)' }}>
                {currentCase.consultationNotes ? (
                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                    {currentCase.consultationNotes}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '18px 0', color: 'var(--txt-muted)' }}>
                    <Clock size={24} style={{ margin: '0 auto 6px', opacity: 0.5 }} />
                    <p style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>
                      {isCompleted ? 'Tidak ada catatan rekomendasi tertulis.' : 'Petugas hukum sedang menyusun catatan telaah yuridis dan arahan resmi.'}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: BERKAS & TEMPLATE (Semua Urusan SKK + Berkas Resmi + Dokumen Ngumpul Rapi di 1 Tempat!) */}
      {activeTab === 'dokumen' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* SKK Section (Khusus Litigasi) */}
          {isLitigationCase && (
            <div className="ui-task-card">
              <div className="ui-task-card-head">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className={`ui-task-icon-box${suratKuasaDoc ? ' is-done' : ''}`}>
                      <FileSignature size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                        Surat Kuasa Khusus (SKK)
                      </div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                        Unduh template SKK, tanda tangani, lalu unggah PDF agar jadwal sidang bisa ditambahkan.
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {showConsultantControls && (
                      <>
                        <a
                          href="/templates/Template_Surat_Kuasa_Khusus_Perdata_LKBH_STHM.docx"
                          download
                          className="ui-preview-btn"
                          style={{ padding: '6px 11px', fontSize: 'var(--fs-xs)', textDecoration: 'none' }}
                        >
                          <Download size={13} /> Template SKK Perdata
                        </a>
                        <a
                          href="/templates/Template_Surat_Kuasa_Khusus_Pidana_LKBH_STHM.docx"
                          download
                          className="ui-preview-btn"
                          style={{ padding: '6px 11px', fontSize: 'var(--fs-xs)', textDecoration: 'none' }}
                        >
                          <Download size={13} /> Template SKK Pidana
                        </a>
                      </>
                    )}
                    <TaskStatusBadge done={Boolean(suratKuasaDoc)} pendingLabel="Perlu Diunggah" doneLabel="Terunggah" />
                  </div>
                </div>
              </div>

              <div className="ui-task-card-body">
                {suratKuasaDoc ? (
                  <div className="ui-file-uploaded-banner">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1, flexWrap: 'wrap' }}>
                      <span className="ui-file-uploaded-badge">
                        <CheckCircle2 size={12} /> Terunggah
                      </span>
                      <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-info)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {suratKuasaDoc.fileName}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <FileActionButtons docId={suratKuasaDoc.id} fileUrl={suratKuasaDoc.fileUrl} fileName={suratKuasaDoc.fileName} previewLabel="Preview SKK" downloadLabel="Unduh PDF" variant="green" />
                      <button
                        type="button"
                        disabled={archivingDocId === suratKuasaDoc.id}
                        onClick={() => handleToggleArchiveDoc(suratKuasaDoc)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 7,
                          border: '1px solid var(--card-border)', background: 'var(--bg-card)', color: 'var(--txt-secondary)',
                          fontSize: 'var(--fs-xs)', fontWeight: 600, cursor: 'pointer',
                        }}
                      >
                        {suratKuasaDoc.isArchived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
                        {suratKuasaDoc.isArchived ? 'Batalkan Arsip' : 'Arsipkan'}
                      </button>
                      {showConsultantControls && !isWaitingSecretary && (
                        <button
                          type="button"
                          disabled={deletingDocId === suratKuasaDoc.id}
                          onClick={() => handleDeleteDoc(suratKuasaDoc)}
                          style={{
                            padding: '6px 10px', borderRadius: 7, border: '1px solid var(--status-danger-border)',
                            background: 'var(--status-danger-bg)', color: 'var(--txt-danger)', fontSize: 'var(--fs-xs)', fontWeight: 600, cursor: 'pointer',
                          }}
                        >
                          {deletingDocId === suratKuasaDoc.id ? 'Membatalkan...' : 'Batalkan / Kirim Ulang'}
                        </button>
                      )}
                    </div>
                  </div>
                ) : showConsultantControls ? (
                  <form onSubmit={handleUploadSkk} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <PdfDropzoneInput
                      file={skkFile}
                      disabled={isWaitingSecretary || uploadingSkk}
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        if (skkPreviewUrl) URL.revokeObjectURL(skkPreviewUrl);
                        setSkkFile(f);
                        if (f) {
                          const parts = splitFileName(f.name, '.pdf');
                          setSkkBaseName(parts.baseName);
                          setSkkExt(parts.ext || '.pdf');
                          setSkkPreviewUrl(URL.createObjectURL(f));
                        } else {
                          setSkkBaseName('');
                          setSkkExt('.pdf');
                          setSkkPreviewUrl('');
                        }
                      }}
                    />

                    {skkFile && (
                      <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)' }}>
                        <UploadFileNameInput
                          baseName={skkBaseName}
                          ext={skkExt}
                          disabled={isWaitingSecretary || uploadingSkk}
                          onChange={setSkkBaseName}
                          label="Nama File SKK sebelum diunggah"
                        />
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {skkFile && skkPreviewUrl && (
                        <button
                          type="button"
                          onClick={() => setLocalPreview({ open: true, url: skkPreviewUrl, name: buildFinalFileName(skkBaseName, skkExt, skkFile.name) })}
                          className="ui-preview-btn"
                          style={{ height: 38, padding: '0 14px' }}
                        >
                          <Eye size={14} /> Preview Sebelum Unggah
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={isWaitingSecretary || uploadingSkk || !skkFile}
                        className="btn-primary"
                        style={{
                          height: 38,
                          padding: '0 18px',
                          fontSize: 'var(--fs-xs)',
                          opacity: isWaitingSecretary || uploadingSkk || !skkFile ? 0.55 : 1,
                          cursor: isWaitingSecretary || uploadingSkk || !skkFile ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <Upload size={14} /> {uploadingSkk ? 'Mengunggah...' : 'Unggah SKK'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontStyle: 'italic' }}>Belum diunggah oleh petugas.</span>
                )}
              </div>
            </div>
          )}

          {/* Berkas Penanganan Resmi (Berita Acara, Somasi, LO Perkara, Mediasi) */}
          {showConsultantControls && (
            <div className="ui-task-card">
              <div className="ui-task-card-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="ui-task-icon-box">
                    <FileText size={16} />
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Template &amp; Unggah Berkas Penanganan Resmi
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                      Unduh template resmi (Berita Acara Konsultasi, Somasi, Legal Opinion) lalu unggah PDF hasilnya ke berkas perkara.
                    </div>
                  </div>
                </div>
              </div>

              <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                    Unduh Format Template (.docx):
                  </span>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <a
                      href="/templates/Template_Berita_Acara_Konsultasi_LKBH_STHM.docx"
                      download
                      className="ui-preview-btn"
                      style={{ padding: '6px 11px', fontSize: 'var(--fs-xs)', textDecoration: 'none' }}
                    >
                      <Download size={13} /> Berita Acara Konsultasi (.docx)
                    </a>
                    <a
                      href="/templates/Template_Somasi_LKBH_STHM.docx"
                      download
                      className="ui-preview-btn"
                      style={{ padding: '6px 11px', fontSize: 'var(--fs-xs)', textDecoration: 'none' }}
                    >
                      <Download size={13} /> Somasi (.docx)
                    </a>
                    <a
                      href="/templates/Template_Legal_Opinion_LKBH_STHM.docx"
                      download
                      className="ui-preview-btn"
                      style={{ padding: '6px 11px', fontSize: 'var(--fs-xs)', textDecoration: 'none' }}
                    >
                      <Download size={13} /> Legal Opinion (.docx)
                    </a>
                  </div>
                </div>

                <form onSubmit={handleUploadOfficialCaseDoc} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)', maxWidth: 340 }}>
                    Jenis Berkas Perkara
                    <select
                      value={caseDocKind}
                      disabled={isWaitingSecretary || uploadingCaseDoc}
                      onChange={(e) => setCaseDocKind(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 11px',
                        borderRadius: 8,
                        border: '1.5px solid var(--card-border)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        background: 'var(--bg-card)',
                        color: 'var(--txt-primary)',
                      }}
                    >
                      <option value="BERITA_ACARA_KONSULTASI">Berita Acara Konsultasi</option>
                      <option value="SOMASI">Somasi</option>
                      <option value="LEGAL_OPINION_PERKARA">Legal Opinion Perkara</option>
                      <option value="BERITA_ACARA_MEDIASI">Berita Acara Mediasi / Kesepakatan Damai</option>
                    </select>
                  </label>

                  <PdfDropzoneInput
                    file={caseDocFile}
                    disabled={isWaitingSecretary || uploadingCaseDoc}
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      if (caseDocPreviewUrl) URL.revokeObjectURL(caseDocPreviewUrl);
                      setCaseDocFile(f);
                      if (f) {
                        const parts = splitFileName(f.name, '.pdf');
                        setCaseDocBaseName(parts.baseName);
                        setCaseDocExt(parts.ext || '.pdf');
                        setCaseDocPreviewUrl(URL.createObjectURL(f));
                      } else {
                        setCaseDocBaseName('');
                        setCaseDocExt('.pdf');
                        setCaseDocPreviewUrl('');
                      }
                    }}
                  />

                  {caseDocFile && (
                    <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)' }}>
                      <UploadFileNameInput
                        baseName={caseDocBaseName}
                        ext={caseDocExt}
                        disabled={isWaitingSecretary || uploadingCaseDoc}
                        onChange={setCaseDocBaseName}
                        label="Nama File sebelum diunggah"
                      />
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {caseDocFile && caseDocPreviewUrl && (
                      <button
                        type="button"
                        onClick={() => setLocalPreview({ open: true, url: caseDocPreviewUrl, name: buildFinalFileName(caseDocBaseName, caseDocExt, caseDocFile.name) })}
                        className="ui-preview-btn"
                        style={{ height: 38, padding: '0 14px' }}
                      >
                        <Eye size={14} /> Preview Sebelum Unggah
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isWaitingSecretary || uploadingCaseDoc || !caseDocFile}
                      className="btn-primary"
                      style={{
                        height: 38,
                        padding: '0 18px',
                        fontSize: 'var(--fs-xs)',
                        opacity: isWaitingSecretary || uploadingCaseDoc || !caseDocFile ? 0.55 : 1,
                        cursor: isWaitingSecretary || uploadingCaseDoc || !caseDocFile ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <Upload size={14} /> {uploadingCaseDoc ? 'Mengunggah...' : 'Unggah Berkas'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Seluruh Dokumen Perkara */}
          <div className="ui-task-card">
            <div className="ui-task-card-head">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="ui-task-icon-box">
                    <ClipboardList size={16} />
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Seluruh Dokumen Perkara
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                      Arsip berkas permohonan klien, surat perintah, legal opinion, dan dokumen penanganan perkara.
                    </div>
                  </div>
                </div>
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
                  {docs.length} Berkas
                </span>
              </div>
            </div>

            <div className="ui-task-card-body">
              {!isCompleted && (
                <DocumentUploader
                  caseId={currentCase.id}
                  role={role}
                  disabled={isConsultantLocked}
                  onUploaded={handleUploaded}
                  onNotify={notify}
                />
              )}

              <DocumentList
                docs={docs}
                flaggedFiles={currentCase.status === 'MENUNGGU_DOKUMEN' ? revisionInfo.flaggedFiles : []}
                canArchive={role === 'CONSULTANT' || role === 'CUSTOMER'}
                hideInternalCategories={role === 'CUSTOMER'}
                onArchiveToggled={(updatedDoc) =>
                  setDocs((prev) => prev.map((d) => (d.id === updatedDoc.id ? updatedDoc : d)))
                }
                onNotify={notify}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: KRONOLOGI KASUS */}
      {activeTab === 'detail' && (
        <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingBottom: 12, borderBottom: '1px solid var(--card-border)' }}>
            <div>
              <h2 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, margin: 0, color: 'var(--txt-primary)' }}>
                Deskripsi Perkara &amp; Kronologi
              </h2>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                Kategori: <strong>{categoryLabel}{lawFieldLabel ? ` (${lawFieldLabel})` : ''}</strong> · Layanan: <strong>Pro Bono</strong>
              </span>
            </div>
          </div>
          <p style={{ fontSize: 'var(--fs-base)', color: 'var(--txt-secondary)', lineHeight: 1.75, whiteSpace: 'pre-wrap', margin: 0 }}>
            {currentCase.description || 'Tidak ada deskripsi.'}
          </p>
        </div>
      )}

      {/* TAB 4: PESAN & DISKUSI */}
      {activeTab === 'pesan' && (currentCase.consultantId || currentCase.consultant) && (
        <div className="ui-card">
          <ChatThread caseId={currentCase.id} user={user} role={role} onMessagesRead={markChatAsRead} />
        </div>
      )}

      {/* Modal: Tambah Agenda Sidang (Forest Cream Portal) */}
      {showAddHearing &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setShowAddHearing(false);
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
            <form
              onSubmit={handleAddHearing}
              noValidate
              style={{
                background: 'var(--bg-subtle)',
                borderRadius: 14,
                maxWidth: 560,
                width: '100%',
                maxHeight: '90vh',
                overflowY: 'auto',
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
                  <h2 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>
                    Tambah Agenda Sidang / Pemeriksaan
                  </h2>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)', marginTop: 2 }}>
                    Jadwal sidang berjenjang perkara {currentCase.code}
                  </div>
                </div>
                <button
                  type="button"
                  className="ui-case-drawer-close"
                  onClick={() => setShowAddHearing(false)}
                  aria-label="Tutup"
                >
                  <X size={18} />
                </button>
              </div>

              <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 13 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                  Judul Agenda Sidang
                  <input
                    type="text"
                    required
                    placeholder="Misal: Sidang I Mediasi atau Pemeriksaan BAP Saksi"
                    value={newHearing.title}
                    onChange={(e) => setNewHearing({ ...newHearing, title: filterSafeTextInput(e.target.value, notify) })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: 'var(--fs-sm)', background: 'var(--bg-card)', color: 'var(--txt-primary)', boxSizing: 'border-box' }}
                  />
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Tingkat Peradilan
                    <select
                      value={newHearing.courtLevel}
                      onChange={(e) => {
                        const nextLevel = e.target.value;
                        const nextStages = getStagesForLevel(nextLevel, newHearing.caseTrack);
                        setNewHearing({ ...newHearing, courtLevel: nextLevel, stage: nextStages[0] });
                      }}
                      style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: 'var(--fs-sm)', background: 'var(--bg-card)', color: 'var(--txt-primary)' }}
                    >
                      {COURT_LEVELS.map((lvl) => (
                        <option key={lvl.key} value={lvl.key}>{lvl.label}</option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Bidang Hukum
                    <select
                      value={newHearing.caseTrack}
                      onChange={(e) => {
                        const nextTrack = e.target.value;
                        const nextStages = getStagesForLevel(newHearing.courtLevel, nextTrack);
                        setNewHearing({ ...newHearing, caseTrack: nextTrack, stage: nextStages[0] });
                        if (nextTrack !== 'LAINNYA') setCustomCaseTrack('');
                      }}
                      style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: 'var(--fs-sm)', background: 'var(--bg-card)', color: 'var(--txt-primary)' }}
                    >
                      {CASE_TRACKS.map((tr) => (
                        <option key={tr.key} value={tr.key}>{tr.label}</option>
                      ))}
                    </select>
                  </label>
                </div>

                {newHearing.caseTrack === 'LAINNYA' && (
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Tuliskan Bidang Hukum
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Tata Usaha Negara, Militer, Adat, atau Lainnya"
                      value={customCaseTrack}
                      onChange={(e) => setCustomCaseTrack(filterSafeTextInput(e.target.value, notify))}
                      style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: 'var(--fs-sm)', background: 'var(--bg-card)', color: 'var(--txt-primary)', boxSizing: 'border-box' }}
                    />
                  </label>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Tanggal Agenda
                    <input
                      type="date"
                      required
                      min={minNextHearingDate || undefined}
                      value={newHearing.date}
                      onChange={(e) => setNewHearing({ ...newHearing, date: e.target.value })}
                      style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: 'var(--fs-sm)', background: 'var(--bg-card)', color: 'var(--txt-primary)', boxSizing: 'border-box' }}
                    />
                    {minNextHearingDate && (
                      <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 500, color: 'var(--txt-muted)' }}>
                        Minimal tanggal: {minNextHearingDate}
                      </span>
                    )}
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Tahapan Beracara
                    <select
                      value={newHearing.stage}
                      onChange={(e) => setNewHearing({ ...newHearing, stage: e.target.value })}
                      style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: 'var(--fs-sm)', background: 'var(--bg-card)', color: 'var(--txt-primary)' }}
                    >
                      {availableStages.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                  Lokasi Sidang / Kantor
                  <input
                    type="text"
                    placeholder="Masukkan lokasi sidang"
                    value={newHearing.location}
                    onChange={(e) => setNewHearing({ ...newHearing, location: filterSafeTextInput(e.target.value, notify) })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: 'var(--fs-sm)', background: 'var(--bg-card)', color: 'var(--txt-primary)', boxSizing: 'border-box' }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                  Catatan Hasil / Instruksi Sidang
                  <textarea
                    rows={3}
                    placeholder="Misal: Klien diwajibkan hadir membawa KTP asli, berkas jawaban telah diserahkan."
                    value={newHearing.notes}
                    onChange={(e) => setNewHearing({ ...newHearing, notes: filterSafeTextInput(e.target.value, notify) })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: 'var(--fs-sm)', background: 'var(--bg-card)', color: 'var(--txt-primary)', lineHeight: 1.5, boxSizing: 'border-box' }}
                  />
                </label>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => setShowAddHearing(false)}
                    style={{ padding: '9px 15px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--bg-card)', color: 'var(--txt-secondary)', fontSize: 'var(--fs-sm)', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingHearing}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '9px 18px',
                      borderRadius: 8,
                      border: '1px solid var(--brand-primary)',
                      background: 'var(--brand-primary)',
                      color: 'var(--txt-on-dark)',
                      fontSize: 'var(--fs-sm)',
                      fontWeight: 600,
                      opacity: savingHearing ? 0.65 : 1,
                      cursor: savingHearing ? 'wait' : 'pointer',
                    }}
                  >
                    <Calendar size={14} />
                    {savingHearing ? 'Menyimpan...' : 'Simpan Agenda Sidang'}
                  </button>
                </div>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Local File Preview Modal (Sebelum Unggah) */}
      <FilePreviewModal
        open={localPreview.open}
        onClose={() => setLocalPreview({ open: false, url: '', name: '' })}
        fileUrl={localPreview.url}
        fileName={localPreview.name || 'Preview.pdf'}
      />

      {/* Modal Pengajuan Dokumen Hasil & Penyelesaian Perkara (Forest Cream Portal) */}
      {showSubmitCompletionModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setShowSubmitCompletionModal(false);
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
              aria-label="Ajukan Dokumen Hasil dan Penyelesaian Perkara"
              style={{
                background: 'var(--bg-subtle)',
                borderRadius: 14,
                width: '100%',
                maxWidth: 680,
                maxHeight: '90vh',
                overflowY: 'auto',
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
                    <FileCheck size={18} /> Ajukan Dokumen Hasil &amp; Penyelesaian Perkara
                  </h3>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)', marginTop: 2 }}>
                    SOP-06: Penutupan Berkas Perkara LKBH STHM
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSubmitCompletionModal(false)}
                  className="ui-case-drawer-close"
                  aria-label="Tutup"
                >
                  <X size={18} />
                </button>
              </div>

              <div style={{ padding: 20 }}>
                <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', lineHeight: 1.55, margin: '0 0 16px' }}>
                  Seluruh berkas perkara yang sudah ada saat ini akan <strong>otomatis dikirimkan semua</strong> ke <strong>Divisi Klinik Hukum</strong> untuk proses anonimisasi sebelum masuk ke Sekretaris LKBH untuk ACC akhir &amp; Dossier.
                </p>

                <form onSubmit={handleSubmitCompletion} noValidate>
                  {/* Ringkasan Otomatis Seluruh Berkas Perkara */}
                  <div style={{ marginBottom: 16, padding: '14px 16px', background: 'var(--status-success-bg)', borderRadius: 10, border: '1px solid var(--status-success-border)' }}>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-success)', marginBottom: 8 }}>
                      Berkas Perkara yang Otomatis Dikirim ({docs.filter((d) => !d.isAnonymized).length} berkas):
                    </div>
                    {docs.filter((d) => !d.isAnonymized).length === 0 ? (
                      <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-warning)', margin: 0 }}>
                        Belum ada berkas tersimpan pada perkara ini. Tambahkan minimal 1 file PDF di bawah.
                      </p>
                    ) : (
                      <ul style={{ margin: 0, paddingLeft: 18, maxHeight: 140, overflowY: 'auto', fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', lineHeight: 1.6 }}>
                        {docs.filter((d) => !d.isAnonymized).map((d) => (
                          <li key={d.id}>{d.fileName}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Opsi Tambahan File PDF Baru (Opsional) */}
                  <div style={{ marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Tambahkan Berkas PDF Lain (Opsional — bisa lebih dari 1 file):
                    </span>
                    <label
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        padding: '18px 16px',
                        borderRadius: 12,
                        border: '1.5px dashed var(--border-brand)',
                        background: 'var(--bg-subtle)',
                        cursor: submittingCompletion ? 'not-allowed' : 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <span
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 999,
                          background: 'var(--bg-tint-green)',
                          color: 'var(--txt-brand)',
                          display: 'grid',
                          placeItems: 'center',
                          border: '1px solid var(--border-brand)',
                        }}
                      >
                        <Upload size={19} />
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '6px 18px',
                          borderRadius: 999,
                          background: 'var(--brand-primary)',
                          color: 'var(--txt-on-dark)',
                          fontSize: 'var(--fs-xs)',
                          fontWeight: 700,
                        }}
                      >
                        Jelajah Berkas PDF
                      </span>
                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                        Opsional: Berita Acara, Akta Perdamaian, Putusan, atau dokumen tambahan lain (.pdf)
                      </span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        multiple
                        disabled={submittingCompletion}
                        onChange={handleAddClosingFiles}
                        style={{ display: 'none' }}
                      />
                    </label>

                    {uploadedClosingFiles.length > 0 && (
                      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-info)' }}>
                          {uploadedClosingFiles.length} Berkas Tambahan Siap Ikut Dikirim:
                        </div>
                        {uploadedClosingFiles.map((item, idx) => {
                          const closingFinalName = buildFinalFileName(item.customBase, item.ext, item.file.name);
                          return (
                            <div
                              key={`${item.file.name}-${idx}`}
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 8,
                                padding: '10px 12px',
                                borderRadius: 8,
                                background: previewClosingIdx === idx ? '#DBEAFE' : 'var(--status-info-bg)',
                                border: `1.5px solid ${previewClosingIdx === idx ? 'var(--status-info-solid)' : 'var(--status-info-border)'}`,
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  onClick={() => setPreviewClosingIdx(idx)}
                                  style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', flex: 1, minWidth: 0 }}
                                >
                                  <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {idx + 1}. {closingFinalName}
                                  </div>
                                  <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)' }}>
                                    {(item.file.size / 1024).toFixed(1)} KB · Klik untuk preview
                                  </div>
                                </button>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <FileActionButtons fileUrl={item.previewUrl} fileName={closingFinalName} previewLabel="Layar Penuh" downloadLabel="Unduh" />
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveClosingFile(idx)}
                                    title="Hapus file ini"
                                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 6, border: '1px solid var(--status-danger-border)', background: 'var(--status-danger-bg)', color: 'var(--txt-danger)', cursor: 'pointer' }}
                                  >
                                    <X size={13} />
                                  </button>
                                </div>
                              </div>
                              <UploadFileNameInput baseName={item.customBase} ext={item.ext} disabled={submittingCompletion} onChange={(val) => handleRenameClosingFile(idx, val)} compact={true} />
                            </div>
                          );
                        })}

                        {uploadedClosingFiles[previewClosingIdx] && (
                          <div style={{ marginTop: 6, border: '1px solid var(--border-strong)', borderRadius: 8, overflow: 'hidden', background: 'var(--bg-card)' }}>
                            <div style={{ padding: '6px 10px', background: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-strong)', fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-brand)' }}>
                              Preview PDF: {buildFinalFileName(uploadedClosingFiles[previewClosingIdx].customBase, uploadedClosingFiles[previewClosingIdx].ext, uploadedClosingFiles[previewClosingIdx].file.name)}
                            </div>
                            <iframe
                              src={uploadedClosingFiles[previewClosingIdx].previewUrl}
                              title={`Preview ${uploadedClosingFiles[previewClosingIdx].file.name}`}
                              style={{ width: '100%', height: 260, border: 'none', display: 'block' }}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Ringkasan Laporan Akhir */}
                  <div style={{ marginBottom: 18 }}>
                    <label style={{ display: 'block', fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)', marginBottom: 6 }}>
                      Ringkasan Laporan Hasil Penanganan Perkara:
                    </label>
                    <textarea
                      rows={4}
                      value={completionNotes}
                      onChange={(e) => setCompletionNotes(filterSafeTextInput(e.target.value, notify))}
                      placeholder="Jelaskan ringkasan hasil akhir konsultasi atau pendampingan, putusan majelis hakim, kesepakatan damai mediasi, atau solusi hukum yang telah dicapai."
                      required
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: '1.5px solid var(--border-strong)',
                        fontSize: 'var(--fs-sm)',
                        lineHeight: 1.55,
                        fontFamily: 'inherit',
                        background: 'var(--bg-card)',
                        color: 'var(--txt-primary)',
                        boxSizing: 'border-box',
                      }}
                    />
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: completionNotes.trim().length < 10 ? 'var(--txt-danger)' : 'var(--txt-success)', display: 'block', marginTop: 4 }}>
                      Minimal 10 karakter ({completionNotes.trim().length} karakter) · Huruf, angka, titik (.), koma (,).
                    </span>
                  </div>

                  {/* Buttons */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => setShowSubmitCompletionModal(false)}
                      disabled={submittingCompletion}
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-strong)',
                        padding: '9px 16px',
                        borderRadius: 8,
                        fontSize: 'var(--fs-sm)',
                        color: 'var(--txt-secondary)',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submittingCompletion}
                      style={{
                        background: 'var(--brand-primary)',
                        color: 'var(--txt-on-dark)',
                        border: '1px solid var(--brand-primary)',
                        padding: '9px 18px',
                        borderRadius: 8,
                        fontSize: 'var(--fs-sm)',
                        fontWeight: 600,
                        cursor: submittingCompletion ? 'wait' : 'pointer',
                        opacity: submittingCompletion ? 0.65 : 1,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <Send size={14} />
                      {submittingCompletion ? 'Mengirimkan...' : 'Kirim Semua Berkas ke Klinik Hukum'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Toast Notification */}
      {notice && (() => {
        const isErr = /gagal|wajib|kurang|karakter|ketentuan|silakan|dilarang|tidak/i.test(notice);
        return (
          <div style={{
            position: 'fixed', bottom: 24, right: 24, zIndex: 1000,
            background: isErr ? 'var(--status-danger-solid)' : 'var(--status-success-solid)', color: 'var(--txt-on-dark)',
            border: `1px solid ${isErr ? 'var(--status-danger-solid)' : 'var(--status-success-solid)'}`,
            padding: '12px 20px', borderRadius: 10, fontSize: 'var(--fs-sm)', fontWeight: 600,
            boxShadow: isErr ? '0 6px 24px rgba(220,38,38,0.35)' : '0 4px 20px rgba(0,0,0,0.15)',
          }}>
            {notice}
          </div>
        );
      })()}
    </div>
  );
}
