'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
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
    const intervalId = window.setInterval(pollUnreadMessages, 6000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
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
                background: resolvedCategory === 'LITIGASI' ? '#eff6ff' : '#ecfdf5',
                color: resolvedCategory === 'LITIGASI' ? '#1d4ed8' : '#047857',
                border: resolvedCategory === 'LITIGASI' ? '1px solid #bfdbfe' : '1px solid #a7f3d0',
                fontWeight: 600,
              }}>
                Kategori: {categoryLabel}
              </span>
              {lawFieldLabel && (
                <span style={{
                  display: 'inline-block', fontSize: 12, padding: '4px 10px',
                  borderRadius: 6, background: '#f8fafc', color: '#334155',
                  border: '1px solid #cbd5e1', fontWeight: 600,
                }}>
                  Bidang: {lawFieldLabel}
                </span>
              )}
              <span style={{
                display: 'inline-block', fontSize: 12, padding: '4px 10px',
                borderRadius: 6, background: '#f0fdf4', color: '#16a34a',
                fontWeight: 600,
              }}>
                Layanan: Pro Bono
              </span>
              {currentCase.litigationStage && (
                <span style={{
                  display: 'inline-block', fontSize: 12, padding: '4px 10px',
                  borderRadius: 6,
                  background: isLitigationCase ? '#eff6ff' : '#ecfdf5',
                  color: isLitigationCase ? '#1d4ed8' : '#047857',
                  fontWeight: 600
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
            {role !== 'CONSULTANT' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#3b4a2e', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 13 }}>
                  <UserCheck size={18} />
                </div>
                <div>
                  <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>
                    Kuasa Hukum / Petugas Ditunjuk
                  </span>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>
                    {currentCase.consultant.name}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#475569' }}>
                Status Penugasan: Aktif Ditangani
              </div>
            )}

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
              Uraian kronologi dan dokumen kelayakan Anda sedang dibahas oleh tim LKBH STHM. Dokumen <strong>Legal Opinion</strong> akan tersedia setelah rapat selesai disetujui.
            </span>
          </div>
        </div>
      ) : null}

      {/* Case Stepper */}
      <div style={{ background: '#fff', borderRadius: 12, padding: '24px 28px', border: '1px solid var(--line, #e2e6e3)', marginBottom: 20 }}>
        <CaseStepper
          status={currentCase.status}
          consultant={role === 'CUSTOMER' ? currentCase.consultant : null}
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
          ...((currentCase.consultantId || currentCase.consultant)
            ? [{ key: 'pesan', label: 'Pesan / Diskusi', icon: Send, badgeCount: unreadChatCount }]
            : []),
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setActiveTab(tab.key);
              if (tab.key === 'pesan') {
                markChatAsRead();
              }
            }}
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
            {Number(tab.badgeCount || 0) > 0 && (
              <span
                aria-label={`${tab.badgeCount} pesan belum dibaca`}
                style={{
                  minWidth: 20,
                  height: 20,
                  padding: '0 6px',
                  borderRadius: 999,
                  background: '#dc2626',
                  color: '#fff',
                  fontSize: 11.5,
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  lineHeight: 1,
                }}
              >
                {tab.badgeCount > 99 ? '99+' : tab.badgeCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: LAYANAN & PENDAMPINGAN (The Core Legal Workflow) */}
      {activeTab === 'layanan' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Action header for Consultant (hidden once SELESAI) */}
          {showConsultantControls && (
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
                  Workspace Penanganan: {categoryLabel} · Layanan: Pro Bono
                </h4>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {isWaitingSecretary ? (
                  <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '8px 16px', background: '#fff7ed', border: '1px solid #fed7aa',
                    color: '#c2410c', borderRadius: 8, fontSize: 13, fontWeight: 700
                  }}>
                    <Clock size={16} /> Menunggu Verifikasi Sekretariat (Fitur Terkunci)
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
                  Penyelesaian Perkara Diajukan — Tahap Anonimisasi &amp; Verifikasi Dossier
                </h4>
                <p style={{ margin: '0 0 8px', fontSize: 13, color: '#431407', lineHeight: 1.5 }}>
                  Seluruh berkas penanganan perkara (<strong>{currentCase.closingDocName || `${docs.filter((d) => !d.isAnonymized).length} berkas`}</strong>) telah dikirimkan ke <strong>Divisi Klinik Hukum</strong> untuk proses anonimisasi, lalu diteruskan ke <strong>Sekretaris LKBH</strong> untuk ACC akhir dan penerbitan Dossier.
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

          {/* TAHAPAN PROGRES NON-LITIGASI */}
          {!isLitigationCase && (
            <div style={{ background: '#fff', borderRadius: 12, padding: '20px 24px', border: '1px solid var(--line, #e2e6e3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: '#0f172a' }}>
                    Tahapan Progres Non-Litigasi
                  </h3>
                  <span style={{ fontSize: 12.5, color: '#64748b' }}>
                    {showConsultantControls && !isWaitingSecretary
                      ? 'Klik tahapan di bawah untuk memperbarui progres penanganan perkara di luar pengadilan.'
                      : 'Pemantauan tahapan penanganan perkara di luar pengadilan.'}
                  </span>
                </div>
                {currentCase.litigationStage && (
                  <span style={{ fontSize: 12.5, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0' }}>
                    Tahap Saat Ini: {currentCase.litigationStage}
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
                        gap: 8,
                        padding: '11px 12px',
                        borderRadius: 8,
                        border: `1.5px solid ${isCurrent ? '#16a34a' : isDone ? '#86efac' : '#e2e8f0'}`,
                        background: isCurrent ? '#ecfdf5' : isDone ? '#f0fdf4' : '#f8fafc',
                        color: isCurrent ? '#14532d' : isDone ? '#166534' : '#475569',
                        fontSize: 13,
                        fontWeight: isCurrent ? 800 : 600,
                        textAlign: 'left',
                        cursor: canClick ? 'pointer' : 'default',
                      }}
                    >
                      <span
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          background: isCurrent ? '#16a34a' : isDone ? '#22c55e' : '#cbd5e1',
                          color: '#fff',
                          fontSize: 11.5,
                          fontWeight: 800,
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

            {showConsultantControls ? (
              <div>
                <textarea
                  value={notesInput}
                  disabled={isWaitingSecretary}
                  onChange={(e) => setNotesInput(filterSafeTextInput(e.target.value, notify))}
                  placeholder="Tuliskan analisis pokok perkara, dasar regulasi, pertimbangan hukum, dan petunjuk langkah konkret yang harus dilakukan klien."
                  rows={6}
                  style={{
                    width: '100%', padding: '12px 16px', borderRadius: 8,
                    border: '1px solid #cbd5e1', fontSize: 13, lineHeight: 1.6,
                    fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box',
                    background: isWaitingSecretary ? '#f1f5f9' : '#fff',
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 11, color: notesInput.trim().length < 20 ? '#dc2626' : '#16a34a' }}>
                    Minimal 20 karakter ({notesInput.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
                  </span>
                  <button
                    onClick={handleSaveNotes}
                    disabled={savingNotes || isWaitingSecretary}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '8px 18px', background: isWaitingSecretary ? '#94a3b8' : '#16a34a', color: '#fff',
                      border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
                      cursor: isWaitingSecretary ? 'not-allowed' : 'pointer'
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
                      {isCompleted ? 'Tidak ada catatan rekomendasi tertulis.' : 'Petugas hukum sedang menyusun catatan telaah yuridis dan arahan resmi untuk perkara Anda.'}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* SECTION B: UPLOAD SURAT KUASA KHUSUS (SKK) — KHUSUS LITIGASI */}
          {isLitigationCase && (
            <div style={{
              background: '#fff', borderRadius: 12, padding: '24px 28px',
              border: '1px solid var(--line, #e2e6e3)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: '#eff6ff', color: '#2563eb', display: 'grid', placeItems: 'center' }}>
                    <FileSignature size={20} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                      Surat Kuasa Khusus (SKK)
                    </h3>
                    <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>
                      Unduh template SKK, isi & tanda tangani, lalu unggah dokumen PDF ke berkas perkara.
                    </p>
                  </div>
                </div>

                {showConsultantControls && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <a
                      href="/templates/Template_Surat_Kuasa_Khusus_Perdata_LKBH_STHM.docx"
                      download
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 6, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: 11.5, fontWeight: 700, textDecoration: 'none' }}
                    >
                      <Download size={13} /> Template SKK Perdata
                    </a>
                    <a
                      href="/templates/Template_Surat_Kuasa_Khusus_Pidana_LKBH_STHM.docx"
                      download
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 6, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: 11.5, fontWeight: 700, textDecoration: 'none' }}
                    >
                      <Download size={13} /> Template SKK Pidana
                    </a>
                  </div>
                )}
              </div>

              {suratKuasaDoc ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: '10px 14px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{suratKuasaDoc.fileName}</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <FileActionButtons
                      docId={suratKuasaDoc.id}
                      fileUrl={suratKuasaDoc.fileUrl}
                      fileName={suratKuasaDoc.fileName}
                      previewLabel="Preview SKK"
                      downloadLabel="Unduh PDF"
                      variant="blue"
                    />
                    <button
                      type="button"
                      disabled={archivingDocId === suratKuasaDoc.id}
                      onClick={() => handleToggleArchiveDoc(suratKuasaDoc)}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1',
                        background: suratKuasaDoc.isArchived ? '#eff6ff' : '#fff',
                        color: suratKuasaDoc.isArchived ? '#1d4ed8' : '#334155',
                        fontSize: 12, fontWeight: 700, cursor: 'pointer',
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
                          padding: '6px 10px', borderRadius: 6, border: '1px solid #fecaca',
                          background: '#fef2f2', color: '#b91c1c', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                        }}
                      >
                        {deletingDocId === suratKuasaDoc.id ? 'Membatalkan...' : 'Batalkan / Kirim Ulang'}
                      </button>
                    )}
                  </div>
                </div>
              ) : showConsultantControls ? (
                <form onSubmit={handleUploadSkk} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '12px 14px', borderRadius: 8, background: '#f8fafc', border: '1px dashed #cbd5e1' }}>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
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
                    style={{ fontSize: 12, flex: 1, minWidth: 200 }}
                  />
                  {skkFile && (
                    <div style={{ flex: '1 1 240px', minWidth: 220 }}>
                      <UploadFileNameInput
                        baseName={skkBaseName}
                        ext={skkExt}
                        disabled={isWaitingSecretary || uploadingSkk}
                        onChange={setSkkBaseName}
                        compact={true}
                      />
                    </div>
                  )}
                  {skkFile && skkPreviewUrl && (
                    <button
                      type="button"
                      onClick={() => setLocalPreview({ open: true, url: skkPreviewUrl, name: buildFinalFileName(skkBaseName, skkExt, skkFile.name) })}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 12px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', color: '#0f172a', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      <Eye size={14} /> Preview Sebelum Unggah
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isWaitingSecretary || uploadingSkk || !skkFile}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      background: isWaitingSecretary || !skkFile ? '#94a3b8' : '#2563eb', color: '#fff', border: 'none',
                      padding: '8px 16px', borderRadius: 8, fontWeight: 600, fontSize: 13,
                      cursor: isWaitingSecretary || !skkFile ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <Upload size={14} /> {uploadingSkk ? 'Mengunggah...' : 'Unggah Dokumen SKK'}
                  </button>
                </form>
              ) : (
                <span style={{ fontSize: 12, color: '#64748b', fontStyle: 'italic' }}>
                  Belum diunggah oleh petugas.
                </span>
              )}
            </div>
          )}

          {/* Bagian Terpisah: Dokumen Penanganan Perkara (Berita Acara Konsultasi, Somasi, Legal Opinion Perkara, Berita Acara Mediasi) */}
          <div style={{ background: '#fff', borderRadius: 12, padding: '20px 24px', border: '1px solid var(--line, #e2e6e3)' }}>
            <div style={{ marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
                {isLitigationCase
                  ? 'Template & Upload Berkas Perkara (Berita Acara Konsultasi, Somasi, Legal Opinion Perkara)'
                  : 'Template & Upload Berkas Non-Litigasi (Berita Acara Konsultasi, Somasi, Legal Opinion Perkara, Berita Acara Mediasi)'}
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>
                Legal Opinion hasil Gelar Kasus berhenti pada tahap Gelar Kasus; dokumen yang diunggah di sini merupakan berkas penanganan perkara oleh Petugas dan dapat dipreview, diunduh, maupun diarsipkan oleh Klien &amp; Petugas.
              </p>
            </div>

            {showConsultantControls && (
              <>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                  <a
                    href="/templates/Template_Berita_Acara_Konsultasi_LKBH_STHM.docx"
                    download
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 11px', borderRadius: 7, border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: 12, fontWeight: 600, textDecoration: 'none' }}
                  >
                    <Download size={13} /> Template Berita Acara Konsultasi (.docx)
                  </a>
                  <a
                    href="/templates/Template_Somasi_LKBH_STHM.docx"
                    download
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 11px', borderRadius: 7, border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: 12, fontWeight: 600, textDecoration: 'none' }}
                  >
                    <Download size={13} /> Template Somasi (.docx)
                  </a>
                  <a
                    href="/templates/Template_Legal_Opinion_LKBH_STHM.docx"
                    download
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 11px', borderRadius: 7, border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: 12, fontWeight: 600, textDecoration: 'none' }}
                  >
                    <Download size={13} /> Template Legal Opinion (.docx)
                  </a>
                </div>

                <form
                  onSubmit={handleUploadOfficialCaseDoc}
                  style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap', padding: '12px 14px', borderRadius: 8, background: '#f8fafc', border: '1px dashed #cbd5e1', marginBottom: 14 }}
                >
                  <label style={{ minWidth: 210, fontSize: 11.5, fontWeight: 600, color: '#334155' }}>
                    Jenis Berkas Perkara
                    <select
                      value={caseDocKind}
                      disabled={isWaitingSecretary || uploadingCaseDoc}
                      onChange={(e) => setCaseDocKind(e.target.value)}
                      style={{ display: 'block', width: '100%', marginTop: 4, padding: '7px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5, background: '#fff' }}
                    >
                      <option value="BERITA_ACARA_KONSULTASI">Berita Acara Konsultasi</option>
                      <option value="SOMASI">Somasi</option>
                      <option value="LEGAL_OPINION_PERKARA">Legal Opinion Perkara</option>
                      <option value="BERITA_ACARA_MEDIASI">Berita Acara Mediasi / Kesepakatan Damai</option>
                    </select>
                  </label>
                  <label style={{ flex: 1, minWidth: 200, fontSize: 11.5, fontWeight: 600, color: '#334155' }}>
                    Pilih File PDF
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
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
                      style={{ display: 'block', marginTop: 6, fontSize: 12 }}
                    />
                  </label>
                  {caseDocFile && (
                    <div style={{ flex: '1 1 240px', minWidth: 220 }}>
                      <UploadFileNameInput
                        baseName={caseDocBaseName}
                        ext={caseDocExt}
                        disabled={isWaitingSecretary || uploadingCaseDoc}
                        onChange={setCaseDocBaseName}
                        label="Nama File sebelum diunggah"
                      />
                    </div>
                  )}
                  {caseDocFile && caseDocPreviewUrl && (
                    <button
                      type="button"
                      onClick={() => setLocalPreview({ open: true, url: caseDocPreviewUrl, name: buildFinalFileName(caseDocBaseName, caseDocExt, caseDocFile.name) })}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 12px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', color: '#0f172a', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      <Eye size={14} /> Preview Sebelum Unggah
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isWaitingSecretary || uploadingCaseDoc || !caseDocFile}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      background: isWaitingSecretary || !caseDocFile ? '#94a3b8' : '#16a34a', color: '#fff', border: 'none',
                      padding: '8px 14px', borderRadius: 7, fontWeight: 600, fontSize: 12.5,
                      cursor: isWaitingSecretary || !caseDocFile ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <Upload size={14} /> {uploadingCaseDoc ? 'Mengunggah...' : 'Unggah ke Berkas Perkara'}
                  </button>
                </form>
              </>
            )}

            {(() => {
              const otherDocs = docs.filter((d) =>
                /somasi|ringkasan|berita[\s_]*acara|mediasi|kesepakatan|\[legal opinion perkara\]/i.test(d.fileName || '')
              );
              if (otherDocs.length === 0) {
                return <div style={{ fontSize: 12.5, color: '#94a3b8' }}>Belum ada berkas perkara tambahan yang diunggah.</div>;
              }
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {otherDocs.map((d) => (
                    <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '8px 12px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 600, color: '#0f172a' }}>{d.fileName}</span>
                        {d.isArchived && (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: '#e2e8f0', color: '#334155' }}>
                            Diarsipkan
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <FileActionButtons docId={d.id} fileUrl={d.fileUrl} fileName={d.fileName} />
                        <button
                          type="button"
                          disabled={archivingDocId === d.id}
                          onClick={() => handleToggleArchiveDoc(d)}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '5px 10px', borderRadius: 6, border: '1px solid #cbd5e1',
                            background: d.isArchived ? '#eff6ff' : '#fff',
                            color: d.isArchived ? '#1d4ed8' : '#334155',
                            fontSize: 12, fontWeight: 700, cursor: 'pointer',
                          }}
                        >
                          {d.isArchived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
                          {d.isArchived ? 'Batalkan Arsip' : 'Arsipkan'}
                        </button>
                        {showConsultantControls && !isWaitingSecretary && (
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
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* SECTION C: LINIMASA AGENDA SIDANG (Khusus Litigasi) */}
          {isLitigationCase && (
            <>
              <div style={{ background: '#fff', borderRadius: 12, padding: '24px 28px', border: '1px solid var(--line, #e2e6e3)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                      Linimasa Agenda Sidang Berjenjang &amp; Pendampingan ({litigationHearings.length})
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                      Transparansi jenjang peradilan (Tingkat Pertama → Banding → Kasasi → PK) dan tahapan persidangan.
                    </p>
                  </div>

                  {showConsultantControls && (
                    <button
                      disabled={!suratKuasaDoc || isWaitingSecretary}
                      onClick={() => {
                        if (!suratKuasaDoc) {
                          notify('Unggah Surat Kuasa Khusus (SKK) terlebih dahulu sebelum menambah agenda sidang.');
                          return;
                        }
                        setShowAddHearing(true);
                      }}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        background: suratKuasaDoc && !isWaitingSecretary ? '#3b82f6' : '#94a3b8', color: '#fff', border: 'none',
                        padding: '6px 14px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                        cursor: suratKuasaDoc && !isWaitingSecretary ? 'pointer' : 'not-allowed',
                      }}
                    >
                      <Plus size={14} /> {!suratKuasaDoc ? 'Unggah SKK Dulu' : isWaitingSecretary ? 'Terkunci' : 'Tambah Agenda'}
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
            background: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: 12, padding: '16px 20px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12
          }}>
            <div>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Kategori &amp; Layanan Permohonan
              </span>
              <h4 style={{ margin: '2px 0 0', fontSize: 15, fontWeight: 700, color: '#14532d' }}>
                Kategori: {categoryLabel}{lawFieldLabel ? ` (${lawFieldLabel})` : ''} · Layanan: Pro Bono
              </h4>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748b' }}>
                Berkas verifikasi mencakup KTP, Surat Keterangan Tidak Mampu (SKTM), dan Dokumen Pendukung Perkara.
              </p>
            </div>
            <div style={{
              padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600,
              background: '#dcfce7',
              color: '#15803d'
            }}>
              Pro Bono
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
            <h2 style={{ fontSize: 15, fontWeight: 600, color: '#1a1f1b' }}>Dokumen Bukti Kelayakan &amp; Berkas Perkara</h2>
          </div>

          {/* Upload form (disabled when consultant is locked or completed) */}
          {!isCompleted && (
            <DocumentUploader
              caseId={currentCase.id}
              role={role}
              disabled={isConsultantLocked}
              onUploaded={handleUploaded}
              onNotify={notify}
            />
          )}

          {/* Document list */}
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
      )}

      {/* TAB 4: PESAN & DISKUSI */}
      {activeTab === 'pesan' && (currentCase.consultantId || currentCase.consultant) && (
        <div style={{ background: '#fff', borderRadius: 12, padding: '24px 28px', border: '1px solid var(--line, #e2e6e3)' }}>
          <ChatThread caseId={currentCase.id} user={user} role={role} onMessagesRead={markChatAsRead} />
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
                  Bidang Hukum
                  <select
                    value={newHearing.caseTrack}
                    onChange={(e) => {
                      const nextTrack = e.target.value;
                      const nextStages = getStagesForLevel(newHearing.courtLevel, nextTrack);
                      setNewHearing({ ...newHearing, caseTrack: nextTrack, stage: nextStages[0] });
                      if (nextTrack !== 'LAINNYA') setCustomCaseTrack('');
                    }}
                  >
                    {CASE_TRACKS.map((tr) => (
                      <option key={tr.key} value={tr.key}>{tr.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              {newHearing.caseTrack === 'LAINNYA' && (
                <label>
                  Tuliskan Bidang Hukum
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Tata Usaha Negara, Militer, Adat, atau Lainnya"
                    value={customCaseTrack}
                    onChange={(e) => setCustomCaseTrack(filterSafeTextInput(e.target.value, notify))}
                  />
                </label>
              )}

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
                  placeholder="Masukkan lokasi sidang"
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

      {/* Local File Preview Modal (Sebelum Unggah) */}
      <FilePreviewModal
        open={localPreview.open}
        onClose={() => setLocalPreview({ open: false, url: '', name: '' })}
        fileUrl={localPreview.url}
        fileName={localPreview.name || 'Preview.pdf'}
      />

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

            <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.5, marginBottom: 16 }}>
              Seluruh berkas perkara yang sudah ada saat ini akan <strong>otomatis dikirimkan semua</strong> ke <strong>Divisi Klinik Hukum</strong> untuk proses anonimisasi sebelum masuk ke Sekretaris LKBH untuk ACC akhir &amp; Dossier. Anda tetap dapat menambahkan file PDF lain bila diperlukan.
            </p>

            <form onSubmit={handleSubmitCompletion} noValidate>
              {/* Ringkasan Otomatis Seluruh Berkas Perkara */}
              <div style={{ marginBottom: 16, padding: '14px 16px', background: '#f0fdf4', borderRadius: 10, border: '1px solid #bbf7d0' }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#166534', marginBottom: 8 }}>
                  Seluruh Berkas Perkara yang Otomatis Dikirim ({docs.filter((d) => !d.isAnonymized).length} berkas):
                </div>
                {docs.filter((d) => !d.isAnonymized).length === 0 ? (
                  <p style={{ fontSize: 12, color: '#b45309', margin: 0 }}>
                    Belum ada berkas tersimpan pada perkara ini. Tambahkan minimal 1 file PDF di bawah.
                  </p>
                ) : (
                  <ul style={{ margin: 0, paddingLeft: 18, maxHeight: 150, overflowY: 'auto', fontSize: 12.5, color: '#1e293b', lineHeight: 1.6 }}>
                    {docs.filter((d) => !d.isAnonymized).map((d) => (
                      <li key={d.id}>{d.fileName}</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Opsi Tambahan File PDF Baru (Opsional) */}
              <div style={{
                marginBottom: 18, padding: '16px 18px', background: '#f8fafc',
                borderRadius: 10, border: '1px dashed #cbd5e1'
              }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  Tambahkan Berkas PDF Lain (Opsional — bisa lebih dari 1 file):
                </label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  multiple
                  onChange={handleAddClosingFiles}
                  style={{ fontSize: 13, width: '100%' }}
                />
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  Opsional: unggah Berita Acara, Akta Perdamaian, Putusan, atau dokumen tambahan lain sebelum dikirim ke Divisi Klinik Hukum.
                </div>

                {uploadedClosingFiles.length > 0 && (
                  <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#166534' }}>
                      {uploadedClosingFiles.length} Berkas Tambahan Siap Ikut Dikirim (Klik Preview untuk memeriksa isi):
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
                            background: previewClosingIdx === idx ? '#eff6ff' : '#fff',
                            border: `1px solid ${previewClosingIdx === idx ? '#93c5fd' : '#e2e8f0'}`,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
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
                                {idx + 1}. {closingFinalName}
                              </div>
                              <div style={{ fontSize: 11, color: '#64748b' }}>
                                {(item.file.size / 1024).toFixed(1)} KB · Klik untuk preview di bawah
                              </div>
                            </button>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <FileActionButtons
                                fileUrl={item.previewUrl}
                                fileName={closingFinalName}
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
                          <UploadFileNameInput
                            baseName={item.customBase}
                            ext={item.ext}
                            disabled={submittingCompletion}
                            onChange={(val) => handleRenameClosingFile(idx, val)}
                            compact={true}
                          />
                        </div>
                      );
                    })}

                    {uploadedClosingFiles[previewClosingIdx] && (
                      <div style={{ marginTop: 6, border: '1px solid #bfdbfe', borderRadius: 8, overflow: 'hidden', background: '#fff' }}>
                        <div style={{ padding: '6px 10px', background: '#eff6ff', borderBottom: '1px solid #bfdbfe', fontSize: 11.5, fontWeight: 700, color: '#1e40af' }}>
                          Preview PDF: {buildFinalFileName(uploadedClosingFiles[previewClosingIdx].customBase, uploadedClosingFiles[previewClosingIdx].ext, uploadedClosingFiles[previewClosingIdx].file.name)}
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

              {/* Ringkasan Laporan Akhir */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  Ringkasan Laporan Hasil Penanganan Perkara:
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
                  {submittingCompletion ? 'Mengirimkan...' : 'Kirim Semua Berkas ke Klinik Hukum (Anonimisasi)'}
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
