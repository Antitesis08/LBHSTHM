'use client';

import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Users,
  Plus,
  ShieldCheck,
  UserPlus,
  CheckCircle2,
  Trash2,
  FileText,
  UserCheck,
  UserX,
  X,
  Search,
  RotateCcw,
} from 'lucide-react';
import FileActionButtons from '../../../src/components/FileActionButtons';
import UploadFileNameInput from '../../../src/components/UploadFileNameInput';
import PdfDropzoneInput from '../../../src/components/PdfDropzoneInput';
import DrawerQuickNav from '../../../src/components/DrawerQuickNav';
import TaskStatusBadge from '../../../src/components/TaskStatusBadge';
import { showToast } from '../../../src/components/GlobalToast';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../../lib/fileLimits';
import { splitFileName, renameFileObject } from '../../../lib/fileNameHelper';

function parseCertificateDoc(rawValue = '') {
  if (!rawValue) return null;
  if (rawValue.includes('||')) {
    const [fileName, fileUrl] = rawValue.split('||');
    return { fileName, fileUrl };
  }
  if (rawValue.startsWith('/') || rawValue.startsWith('http')) {
    return { fileName: rawValue.split('/').pop() || 'Sertifikat_Pembekalan.pdf', fileUrl: rawValue };
  }
  return { fileName: rawValue, fileUrl: '' };
}

export default function PraktikanClient({
  initialPractitioners = [],
  initialCases = [],
  canManage = false,
  canAssign = false,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState(canAssign ? 'ASSIGN' : 'MANAGE');
  const [list, setList] = useState(initialPractitioners);
  const [cases, setCases] = useState(initialCases);

  // Filters
  const [caseSearch, setCaseSearch] = useState('');
  const [onlyPendingCase, setOnlyPendingCase] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');

  // Drawer for case delegation
  const [drawerCaseId, setDrawerCaseId] = useState(null);
  const [markedRowId, setMarkedRowId] = useState(null);
  const [selectedPractitionerIds, setSelectedPractitionerIds] = useState([]);
  const [assigning, setAssigning] = useState(false);

  // Modal for adding practitioner
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    nim: '',
    semester: '',
    email: '',
    phone: '',
    briefingDate: '',
    ethicsSigned: true,
  });
  const [certificateFile, setCertificateFile] = useState(null);
  const [certBaseName, setCertBaseName] = useState('');
  const [certExt, setCertExt] = useState('.pdf');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!drawerCaseId && !addModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (addModalOpen && !saving) setAddModalOpen(false);
        else if (drawerCaseId && !assigning) setDrawerCaseId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerCaseId, addModalOpen, saving, assigning]);

  const pendingCasesCount = useMemo(
    () => cases.filter((c) => (c.practitioners || []).length === 0).length,
    [cases]
  );

  const filteredCases = useMemo(() => {
    const q = caseSearch.trim().toLowerCase();
    return cases.filter((c) => {
      if (onlyPendingCase && (c.practitioners || []).length > 0) return false;
      if (!q) return true;
      const prNames = (c.practitioners || []).map((p) => p.name).join(' ');
      return `${c.code || ''} ${c.title || ''} ${c.advocateName || ''} ${c.paralegalName || ''} ${prNames}`
        .toLowerCase()
        .includes(q);
    });
  }, [cases, caseSearch, onlyPendingCase]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((p) =>
      `${p.name || ''} ${p.nim || ''} ${p.angkatan || ''} ${p.email || ''} ${p.phone || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [list, studentSearch]);

  const eligiblePractitioners = list.filter((p) => Boolean(p.ethicsSignedAt));
  const selectedCase = cases.find((c) => c.id === drawerCaseId) || null;
  const selectedCaseIndex = drawerCaseId ? filteredCases.findIndex((c) => c.id === drawerCaseId) : -1;
  const assignedIdsForSelectedCase = new Set((selectedCase?.practitioners || []).map((p) => p.id));
  const availableToAdd = eligiblePractitioners.filter((p) => !assignedIdsForSelectedCase.has(p.id));

  const openCaseDrawer = (caseId) => {
    setDrawerCaseId(caseId);
    setSelectedPractitionerIds([]);
  };

  const togglePractitionerCheckbox = (id) => {
    setSelectedPractitionerIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const syncCasePractitionersState = (targetCaseId, nextPractitioners) => {
    const targetCase = cases.find((c) => c.id === targetCaseId);
    const nextIdSet = new Set(nextPractitioners.map((p) => p.id));

    setCases((prev) =>
      prev.map((c) => (c.id === targetCaseId ? { ...c, practitioners: nextPractitioners } : c))
    );

    setList((prev) =>
      prev.map((p) => {
        const withoutThisCase = (p.assignedCases || []).filter((ac) => ac.id !== targetCaseId);
        if (nextIdSet.has(p.id) && targetCase) {
          return {
            ...p,
            assignedCases: [
              ...withoutThisCase,
              {
                id: targetCase.id,
                code: targetCase.code,
                title: targetCase.title,
                status: targetCase.status,
              },
            ],
          };
        }
        return { ...p, assignedCases: withoutThisCase };
      })
    );
  };

  async function handleAssignPractitioners(e) {
    e.preventDefault();
    if (!drawerCaseId || selectedPractitionerIds.length === 0) {
      showToast('Pilih minimal satu mahasiswa praktikan terlebih dahulu.', 'error');
      return;
    }
    setAssigning(true);
    try {
      const res = await fetch('/api/klinik-hukum/assign-practitioner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: drawerCaseId, practitionerIds: selectedPractitionerIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menempatkan praktikan.');

      const nextList = data.practitioners || data.case?.practitioners || [];
      syncCasePractitionersState(drawerCaseId, nextList);
      setSelectedPractitionerIds([]);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      showToast(data.message || 'Mahasiswa praktikan berhasil ditugaskan.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAssigning(false);
    }
  }

  async function handleRemoveOnePractitioner(caseId, practitionerId) {
    setAssigning(true);
    try {
      const res = await fetch('/api/klinik-hukum/assign-practitioner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId, practitionerId, action: 'REMOVE' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal melepas praktikan.');

      const nextList = data.practitioners || data.case?.practitioners || [];
      syncCasePractitionersState(caseId, nextList);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      showToast(data.message || 'Praktikan dilepas dari perkara.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAssigning(false);
    }
  }

  async function handleCancelAllAssignments(caseId) {
    setAssigning(true);
    try {
      const res = await fetch('/api/klinik-hukum/assign-practitioner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId, action: 'CANCEL' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membatalkan penugasan praktikan.');
      syncCasePractitionersState(caseId, []);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      showToast(data.message || 'Semua penugasan praktikan dibatalkan.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAssigning(false);
    }
  }

  const handleCertFileChange = (e) => {
    const f = e.target.files?.[0] || null;
    if (f) {
      const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        showToast('Sertifikat pembekalan wajib berformat PDF (.pdf).', 'error');
        setCertificateFile(null);
        setCertBaseName('');
        setCertExt('.pdf');
        return;
      }
      const err = validateClientFileSize(f, { kind: 'document' });
      if (err) {
        showToast(err, 'error');
        setCertificateFile(null);
        setCertBaseName('');
        setCertExt('.pdf');
        return;
      }
      const parts = splitFileName(f.name, '.pdf');
      setCertBaseName(parts.baseName);
      setCertExt(parts.ext || '.pdf');
    } else {
      setCertBaseName('');
      setCertExt('.pdf');
    }
    setCertificateFile(f);
  };

  async function handleAdd(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.set('name', form.name);
      fd.set('nim', form.nim);
      fd.set('semester', form.semester);
      fd.set('email', form.email);
      fd.set('phone', form.phone);
      fd.set('briefingDate', form.briefingDate);
      fd.set('ethicsSigned', String(form.ethicsSigned));
      if (certificateFile) {
        fd.set('certificateFile', renameFileObject(certificateFile, certBaseName));
      }

      const res = await fetch('/api/klinik-hukum/practitioners', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan praktikan.');
      setList((prev) => [{ ...data.practitioner, assignedCases: [] }, ...prev]);
      setForm({
        name: '',
        nim: '',
        semester: '',
        email: '',
        phone: '',
        briefingDate: '',
        ethicsSigned: true,
      });
      setCertificateFile(null);
      setCertBaseName('');
      setCertExt('.pdf');
      setAddModalOpen(false);
      showToast('Data mahasiswa praktikan berhasil ditambahkan.', 'success');
    } catch (err) {
      showToast(`Gagal: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(practitioner) {
    const ok = window.confirm(
      `Hapus data mahasiswa praktikan "${practitioner.name}"? Penugasannya pada perkara aktif juga akan dilepas.`
    );
    if (!ok) return;

    setDeletingId(practitioner.id);
    try {
      const res = await fetch(`/api/klinik-hukum/practitioners?id=${encodeURIComponent(practitioner.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus data mahasiswa praktikan.');
      setList((prev) => prev.filter((p) => p.id !== practitioner.id));
      setCases((prev) =>
        prev.map((c) => ({
          ...c,
          practitioners: (c.practitioners || []).filter((pr) => pr.id !== practitioner.id),
        }))
      );
      setSelectedPractitionerIds((prev) => prev.filter((id) => id !== practitioner.id));
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      showToast(data.message || 'Data mahasiswa praktikan berhasil dihapus.', 'success');
    } catch (err) {
      showToast(`Gagal: ${err.message}`, 'error');
    } finally {
      setDeletingId(null);
    }
  }

  const activePractitionerCount = list.filter((p) => (p.assignedCases || []).length > 0).length;
  const inactivePractitionerCount = list.length - activePractitionerCount;

  const inputStyle = {
    width: '100%',
    padding: '9px 12px',
    borderRadius: 9,
    border: '1.5px solid var(--border-strong)',
    fontSize: 'var(--fs-sm)',
    background: 'var(--bg-card)',
    color: 'var(--txt-primary)',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  };

  return (
    <div className="cust-page" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Manajemen &amp; Delegasi Praktikan</h1>
          <p className="cust-page-sub">
            Delegasikan satu atau lebih mahasiswa praktikan pada perkara berjalan yang sudah memiliki Advokat, dan kelola data sertifikat pembekalan serta pakta etika.
          </p>
        </div>
        {canManage && (
          <button type="button" className="btn-primary" onClick={() => setAddModalOpen(true)}>
            <Plus size={16} /> Tambah Praktikan
          </button>
        )}
      </div>

      {/* 3 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        <div className="ui-card" style={{ padding: '15px 18px', borderLeft: '4px solid var(--brand-primary)' }}>
          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>Perkara Berjalan (Dengan Advokat)</div>
          <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 800, color: 'var(--txt-primary)', marginTop: 4 }}>{cases.length} Perkara</div>
        </div>
        <div className="ui-card" style={{ padding: '15px 18px', borderLeft: '4px solid var(--status-success-solid)' }}>
          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-success)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <UserCheck size={14} /> Praktikan Sedang Aktif
          </div>
          <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 800, color: 'var(--txt-success)', marginTop: 4 }}>{activePractitionerCount} Mahasiswa</div>
        </div>
        <div className="ui-card" style={{ padding: '15px 18px', borderLeft: '4px solid #B6914B' }}>
          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-warning)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <UserX size={14} /> Praktikan Tersedia
          </div>
          <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 800, color: 'var(--txt-warning)', marginTop: 4 }}>{inactivePractitionerCount} Mahasiswa</div>
        </div>
      </div>

      {/* Centered White Floating Pill Tabs */}
      <div className="cust-tabs-bar">
        {canAssign && (
          <button
            type="button"
            className={`cust-tab-btn${activeTab === 'ASSIGN' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('ASSIGN')}
          >
            {activeTab === 'ASSIGN' && (
              <motion.span
                layoutId="klinik-praktikan-active-tab"
                className="cust-tab-pill-bg"
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 32 }
                }
              />
            )}
            <UserPlus size={15} />
            <span>Delegasi ke Perkara ({cases.length})</span>
            {pendingCasesCount > 0 && <span className="ui-btn-action-dot" aria-label="Perlu Delegasi" />}
          </button>
        )}
        <button
          type="button"
          className={`cust-tab-btn${activeTab === 'MANAGE' ? ' is-active' : ''}`}
          onClick={() => setActiveTab('MANAGE')}
        >
          {activeTab === 'MANAGE' && (
            <motion.span
              layoutId="klinik-praktikan-active-tab"
              className="cust-tab-pill-bg"
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 420, damping: 32 }
              }
            />
          )}
          <Users size={15} />
          <span>Data Mahasiswa Praktikan ({list.length})</span>
        </button>
      </div>

      {/* TAB 1: DELEGASI KE PERKARA */}
      {activeTab === 'ASSIGN' && canAssign && (
        <>
          <div className="ui-filter-bar">
            <div className="ui-filter-search">
              <Search
                size={16}
                color="#64746C"
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
              <input
                type="text"
                value={caseSearch}
                onChange={(e) => setCaseSearch(e.target.value)}
                placeholder="Cari kode perkara, judul, advokat, atau praktikan..."
              />
            </div>
            <button
              type="button"
              onClick={() => setOnlyPendingCase((prev) => !prev)}
              aria-pressed={onlyPendingCase}
              className={`ui-filter-toggle${onlyPendingCase ? ' is-active' : ''}`}
            >
              {pendingCasesCount > 0 && <span className="portal-action-pill-dot" aria-hidden="true" />}
              Perlu Aksi Saja ({pendingCasesCount})
            </button>
            {(caseSearch.trim() || onlyPendingCase) && (
              <button
                type="button"
                className="ui-filter-toggle"
                onClick={() => {
                  setCaseSearch('');
                  setOnlyPendingCase(false);
                }}
              >
                <RotateCcw size={14} /> Reset
              </button>
            )}
          </div>

          <div className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
            {filteredCases.length === 0 ? (
              <div style={{ padding: '44px 24px', textAlign: 'center', color: 'var(--txt-muted)' }}>
                Tidak ada perkara berjalan yang sesuai filter.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="ui-table" style={{ margin: 0 }}>
                  <thead>
                    <tr>
                      <th style={{ width: 52, textAlign: 'center' }}>No</th>
                      <th>Kode &amp; Perkara</th>
                      <th style={{ width: 195 }}>Tim Advokat &amp; Paralegal</th>
                      <th style={{ width: 220 }}>Mahasiswa Praktikan</th>
                      <th style={{ width: 145, textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCases.map((c, idx) => {
                      const prList = c.practitioners || [];
                      const needsAction = prList.length === 0;
                      const isRowSelected = drawerCaseId ? drawerCaseId === c.id : markedRowId === c.id;
                      return (
                        <tr key={c.id} className={`is-clickable${isRowSelected ? ' is-selected' : ''}`} onClick={() => setMarkedRowId((prev) => (prev === c.id ? null : c.id))}>
                          <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--txt-muted)' }}>{idx + 1}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                              <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: 'var(--bg-subtle)', color: 'var(--txt-warning)' }}>
                                {c.code}
                              </span>
                              <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'var(--bg-tint-green)', color: 'var(--txt-brand)', border: '1px solid var(--border-brand)' }}>
                                {c.status}
                              </span>
                              {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                            </div>
                            <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)', lineHeight: 1.4 }}>{c.title}</div>
                          </td>
                          <td>
                            <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>{c.advocateName}</div>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>Paralegal: {c.paralegalName}</div>
                          </td>
                          <td>
                            {prList.length > 0 ? (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                                {prList.map((pr) => (
                                  <span
                                    key={pr.id}
                                    style={{
                                      display: 'inline-block',
                                      fontSize: 'var(--fs-xs)',
                                      fontWeight: 600,
                                      padding: '3px 9px',
                                      borderRadius: 999,
                                      background: 'var(--status-success-bg)',
                                      color: 'var(--txt-success)',
                                      border: '1px solid var(--status-success-border)',
                                    }}
                                  >
                                    {pr.name}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span
                                style={{
                                  display: 'inline-block',
                                  fontSize: 'var(--fs-xs)',
                                  fontWeight: 700,
                                  padding: '3px 10px',
                                  borderRadius: 999,
                                  background: 'var(--status-warning-bg)',
                                  color: 'var(--txt-warning)',
                                  border: '1px solid var(--status-warning-border)',
                                }}
                              >
                                Belum didelegasikan
                              </span>
                            )}
                          </td>
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              onClick={() => openCaseDrawer(c.id)}
                              className="ui-table-detail-btn"
                            >
                              {needsAction ? 'Delegasikan' : 'Kelola'}
                              {needsAction && <span className="ui-btn-action-dot" aria-label="Perlu Aksi" />}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 2: DATA MAHASISWA PRAKTIKAN */}
      {activeTab === 'MANAGE' && (
        <>
          <div className="ui-filter-bar">
            <div className="ui-filter-search">
              <Search
                size={16}
                color="#64746C"
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Cari nama mahasiswa, NIM/NRP, semester, atau kontak..."
              />
            </div>
            {studentSearch.trim() && (
              <button type="button" className="ui-filter-toggle" onClick={() => setStudentSearch('')}>
                <RotateCcw size={14} /> Reset
              </button>
            )}
          </div>

          <div className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
            {filteredStudents.length === 0 ? (
              <div style={{ padding: '44px 24px', textAlign: 'center', color: 'var(--txt-muted)' }}>
                Belum ada data mahasiswa praktikan terdaftar.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="ui-table" style={{ margin: 0 }}>
                  <thead>
                    <tr>
                      <th style={{ width: 52, textAlign: 'center' }}>No</th>
                      <th>Nama &amp; NIM/NRP</th>
                      <th style={{ width: 170 }}>Semester &amp; Kontak</th>
                      <th style={{ width: 220 }}>Dokumen Sertifikat</th>
                      <th style={{ width: 120, textAlign: 'center' }}>Pakta Etik</th>
                      <th style={{ width: 175, textAlign: 'center' }}>Status Penugasan</th>
                      {canManage && <th style={{ width: 105, textAlign: 'center' }}>Aksi</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((p, idx) => {
                      const activeList = p.assignedCases || [];
                      const isActive = activeList.length > 0;
                      const certDoc = parseCertificateDoc(p.certificateNumber);

                      return (
                        <tr key={p.id}>
                          <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--txt-muted)' }}>{idx + 1}</td>
                          <td>
                            <div style={{ fontWeight: 700, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>{p.name}</div>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>NIM/NRP: {p.nim}</div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>{p.angkatan || '-'}</div>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>{p.phone || p.email || '-'}</div>
                          </td>
                          <td>
                            {certDoc?.fileUrl ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--txt-brand)', fontWeight: 600, fontSize: 'var(--fs-xs)' }}>
                                  <FileText size={13} /> {certDoc.fileName}
                                </span>
                                <FileActionButtons
                                  fileUrl={certDoc.fileUrl}
                                  fileName={certDoc.fileName}
                                  previewLabel="Preview"
                                  downloadLabel="Unduh"
                                />
                              </div>
                            ) : certDoc?.fileName ? (
                              <span style={{ color: 'var(--txt-brand)', fontWeight: 600, fontSize: 'var(--fs-xs)' }}>{certDoc.fileName}</span>
                            ) : (
                              <span style={{ color: 'var(--txt-muted)', fontSize: 'var(--fs-xs)' }}>Belum diunggah</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {p.ethicsSignedAt ? (
                              <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, color: 'var(--txt-success)', fontWeight: 700, fontSize: 'var(--fs-xs)', whiteSpace: 'nowrap' }}>
                                <ShieldCheck size={14} /> Disetujui
                              </span>
                            ) : (
                              <span style={{ color: 'var(--txt-danger)', fontWeight: 700, fontSize: 'var(--fs-xs)' }}>Belum</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {isActive ? (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '3px 11px', borderRadius: 999, background: 'var(--status-success-bg)', color: 'var(--txt-success)', border: '1px solid var(--status-success-border)', whiteSpace: 'nowrap' }}>
                                  Aktif Ditugaskan
                                </span>
                                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 4 }}>
                                  {activeList.map((ac) => ac.code).join(', ')}
                                </div>
                              </div>
                            ) : (
                              <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '3px 11px', borderRadius: 999, background: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: '1px solid var(--status-warning-border)', whiteSpace: 'nowrap' }}>
                                Tersedia
                              </span>
                            )}
                          </td>
                          {canManage && (
                            <td style={{ textAlign: 'center' }}>
                              <button
                                type="button"
                                disabled={deletingId === p.id}
                                onClick={() => handleDelete(p)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  padding: '6px 11px',
                                  borderRadius: 8,
                                  border: '1.5px solid var(--status-danger-border)',
                                  background: 'var(--status-danger-bg)',
                                  color: 'var(--txt-danger)',
                                  fontSize: 'var(--fs-xs)',
                                  fontWeight: 700,
                                  cursor: deletingId === p.id ? 'wait' : 'pointer',
                                }}
                              >
                                <Trash2 size={13} /> {deletingId === p.id ? '...' : 'Hapus'}
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Slide-Over Drawer: Delegasi Praktikan ke Perkara */}
      {mounted && selectedCase && createPortal(
        <div className="ui-case-drawer-backdrop" onClick={() => !assigning && setDrawerCaseId(null)}>
          <DrawerQuickNav
            items={filteredCases}
            currentIndex={selectedCaseIndex}
            onSelectIndex={(idx) => {
              if (filteredCases[idx]) openCaseDrawer(filteredCases[idx].id);
            }}
            getItemLabel={(item) => `${item.code || ''} · ${item.title || ''}`}
            disabled={assigning}
          />
          <div className="ui-case-drawer" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="ui-case-drawer-head">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 9px', borderRadius: 6, background: 'rgba(242,238,227,0.16)', color: 'var(--txt-on-dark)' }}>
                      {selectedCase.code}
                    </span>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: 'rgba(242,238,227,0.16)', color: 'var(--txt-on-dark)' }}>
                      {selectedCase.status}
                    </span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>{selectedCase.title}</h2>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark)', opacity: 0.88, marginTop: 4 }}>
                    Advokat: <strong>{selectedCase.advocateName}</strong> · Paralegal: <strong>{selectedCase.paralegalName}</strong>
                  </div>
                </div>
                <button type="button" onClick={() => !assigning && setDrawerCaseId(null)} className="ui-case-drawer-close" aria-label="Tutup">
                  <X size={17} />
                </button>
              </div>
            </div>

            <div className="ui-case-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="ui-task-tray" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="ui-task-tray-label">
                  <span className="ui-task-tray-dot" />
                  TUGAS KLINIK HUKUM · DELEGASI MAHASISWA PRAKTIKAN
                </div>

                {/* Kartu 1: Praktikan Bertugas Saat Ini */}
                {(selectedCase.practitioners || []).length > 0 && (
                  <div className="ui-task-card">
                    <div className="ui-task-card-head">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', width: '100%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="ui-task-icon-box">
                            <CheckCircle2 size={15} />
                          </div>
                          <div>
                            <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                              Praktikan Bertugas ({selectedCase.practitioners.length} Mahasiswa)
                            </div>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                              Otomatis kembali tersedia setelah Dossier selesai diarsipkan.
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={assigning}
                          onClick={() => handleCancelAllAssignments(selectedCase.id)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 8,
                            border: '1.5px solid var(--status-danger-border)',
                            background: 'var(--status-danger-bg)',
                            color: 'var(--txt-danger)',
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 700,
                            cursor: assigning ? 'wait' : 'pointer',
                          }}
                        >
                          Batalkan Semua
                        </button>
                      </div>
                    </div>
                    <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {selectedCase.practitioners.map((pr) => (
                        <div
                          key={pr.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            padding: '9px 14px',
                            borderRadius: 10,
                            background: 'var(--status-success-bg)',
                            border: '1px solid var(--status-success-border)',
                            color: 'var(--txt-success)',
                            fontSize: 'var(--fs-sm)',
                            fontWeight: 700,
                          }}
                        >
                          <span>{pr.name}</span>
                          <button
                            type="button"
                            disabled={assigning}
                            onClick={() => handleRemoveOnePractitioner(selectedCase.id, pr.id)}
                            title="Lepas dari perkara ini"
                            aria-label={`Lepas ${pr.name}`}
                            style={{
                              display: 'grid',
                              placeItems: 'center',
                              width: 26,
                              height: 26,
                              borderRadius: 7,
                              border: '1px solid var(--status-danger-border)',
                              background: 'var(--status-danger-bg)',
                              color: 'var(--txt-danger)',
                              cursor: assigning ? 'wait' : 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            <X size={14} strokeWidth={2.2} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Kartu 2: Tambah / Delegasikan Praktikan */}
                <div className="ui-task-card">
                  <div className="ui-task-card-head">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', width: '100%' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="ui-task-icon-box">
                          <UserPlus size={15} />
                        </div>
                        <div>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                            Tugaskan Mahasiswa Praktikan
                          </div>
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                            Pilih satu atau lebih mahasiswa yang telah menyetujui Pakta Kode Etik.
                          </div>
                        </div>
                      </div>
                      <TaskStatusBadge
                        done={(selectedCase.practitioners || []).length > 0}
                        pendingLabel="Perlu Aksi"
                        doneLabel="Ditugaskan"
                      />
                    </div>
                  </div>

                  <form onSubmit={handleAssignPractitioners} className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {availableToAdd.length === 0 ? (
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>
                        {eligiblePractitioners.length === 0
                          ? 'Belum ada mahasiswa praktikan terdaftar yang memenuhi Pakta Kode Etik.'
                          : 'Seluruh mahasiswa praktikan yang memenuhi syarat sudah ditugaskan pada perkara ini.'}
                      </div>
                    ) : (
                      <>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
                          {availableToAdd.map((p) => {
                            const checked = selectedPractitionerIds.includes(p.id);
                            const isActive = (p.assignedCases || []).length > 0;
                            return (
                              <label
                                key={p.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 10,
                                  padding: '10px 12px',
                                  borderRadius: 9,
                                  border: `1.5px solid ${checked ? 'var(--brand-primary)' : 'var(--border-subtle)'}`,
                                  background: checked ? 'var(--status-success-bg)' : 'var(--bg-subtle)',
                                  cursor: 'pointer',
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => togglePractitionerCheckbox(p.id)}
                                  style={{ width: 16, height: 16, accentColor: '#1F4E42' }}
                                />
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>{p.name}</div>
                                  <div style={{ fontSize: 'var(--fs-xs)', color: isActive ? 'var(--txt-warning)' : 'var(--txt-success)', fontWeight: 600 }}>
                                    {p.angkatan ? `${p.angkatan} · ` : ''}
                                    {isActive ? `Aktif (${p.assignedCases.length} perkara)` : 'Tersedia'}
                                  </div>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                        <button
                          type="submit"
                          disabled={assigning || selectedPractitionerIds.length === 0}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            padding: '11px 18px',
                            borderRadius: 10,
                            border: 'none',
                            background: assigning || selectedPractitionerIds.length === 0 ? '#9CA8A2' : 'var(--brand-primary)',
                            color: 'var(--txt-on-dark)',
                            fontSize: 'var(--fs-sm)',
                            fontWeight: 700,
                            cursor: assigning || selectedPractitionerIds.length === 0 ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <UserPlus size={16} />
                          {assigning ? 'Menetapkan...' : `Tugaskan Praktikan Terpilih (${selectedPractitionerIds.length})`}
                        </button>
                      </>
                    )}
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal Tambah Mahasiswa Praktikan (Portaled) */}
      {mounted && addModalOpen && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 42, 36, 0.58)',
            backdropFilter: 'blur(3px)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 10050,
            overflowY: 'auto',
          }}
          onClick={() => !saving && setAddModalOpen(false)}
        >
          <div
            style={{
              background: 'var(--bg-card)',
              borderRadius: 16,
              width: '100%',
              maxWidth: 660,
              maxHeight: 'calc(100vh - 40px)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1.5px solid var(--border-brand)',
              boxShadow: '0 24px 50px rgba(15, 42, 36, 0.28)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ background: 'var(--brand-primary)', color: 'var(--txt-on-dark)', padding: '15px 20px', borderBottom: '2px solid var(--brand-gold)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <strong style={{ fontSize: 'var(--fs-md)', color: 'var(--txt-on-dark)' }}>Tambah Data Mahasiswa Praktikan</strong>
              <button type="button" onClick={() => !saving && setAddModalOpen(false)} className="ui-case-drawer-close">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAdd} style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Nama Lengkap Mahasiswa
                  <input required placeholder="Nama lengkap..." value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
                </label>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  NIM / NRP
                  <input required placeholder="NIM / NRP..." value={form.nim} onChange={(e) => setForm({ ...form, nim: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
                </label>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Semester (contoh: Semester 7)
                  <input placeholder="Semester 7" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
                </label>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Email
                  <input type="email" placeholder="Email mahasiswa..." value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
                </label>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  No. HP
                  <input placeholder="08..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
                </label>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Tanggal Pembekalan
                  <input type="date" value={form.briefingDate} onChange={(e) => setForm({ ...form, briefingDate: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
                </label>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Dokumen Sertifikat Pembekalan (PDF, maks. {MAX_DOCUMENT_SIZE_MB} MB)
                </div>
                <PdfDropzoneInput file={certificateFile} onChange={handleCertFileChange} disabled={saving} />
                {certificateFile && (
                  <div style={{ padding: '10px 12px', borderRadius: 9, background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)' }}>
                    <UploadFileNameInput
                      baseName={certBaseName}
                      ext={certExt}
                      disabled={saving}
                      onChange={setCertBaseName}
                      label="Nama File Sertifikat sebelum diunggah"
                    />
                  </div>
                )}
              </div>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', cursor: 'pointer', padding: '10px 12px', borderRadius: 9, background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)' }}>
                <input type="checkbox" checked={form.ethicsSigned} onChange={(e) => setForm({ ...form, ethicsSigned: e.target.checked })} style={{ width: 16, height: 16, accentColor: '#1F4E42', marginTop: 2 }} />
                <span>Telah menandatangani Pakta Kode Etik Praktikan (6 Larangan Keras: No Lawyer Fee, Anti COI, No Lawyer Guarantee, No Overstepping, Kerahasiaan, Atribut).</span>
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 4 }}>
                <button type="button" onClick={() => setAddModalOpen(false)} disabled={saving} className="btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Menyimpan...' : 'Simpan Mahasiswa Praktikan'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
