'use client';

import { useState } from 'react';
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
} from 'lucide-react';
import InlineNotice from '../../../src/components/InlineNotice';
import FileActionButtons from '../../../src/components/FileActionButtons';
import UploadFileNameInput from '../../../src/components/UploadFileNameInput';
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
  initialPractitioners,
  initialCases = [],
  canManage,
  canAssign = false,
}) {
  const [activeTab, setActiveTab] = useState(canAssign ? 'ASSIGN' : 'MANAGE'); // 'ASSIGN' | 'MANAGE'
  const [list, setList] = useState(initialPractitioners || []);
  const [cases, setCases] = useState(initialCases || []);
  const [assignCaseId, setAssignCaseId] = useState(initialCases[0]?.id || '');
  const [selectedPractitionerIds, setSelectedPractitionerIds] = useState([]);
  const [assigning, setAssigning] = useState(false);
  const [assignMsg, setAssignMsg] = useState({ type: '', text: '' });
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
  const [fileInputKey, setFileInputKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [msg, setMsg] = useState('');

  const showMsg = (text) => {
    setMsg(text);
    if (text) setTimeout(() => setMsg(''), 5000);
  };

  const showAssignMsg = (type, text) => {
    setAssignMsg({ type, text });
    if (text) setTimeout(() => setAssignMsg({ type: '', text: '' }), 5000);
  };

  const eligiblePractitioners = list.filter((p) => Boolean(p.ethicsSignedAt));
  const selectedCase = cases.find((c) => c.id === assignCaseId) || null;
  const assignedIdsForSelectedCase = new Set((selectedCase?.practitioners || []).map((p) => p.id));
  const availableToAdd = eligiblePractitioners.filter((p) => !assignedIdsForSelectedCase.has(p.id));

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
    if (!assignCaseId || selectedPractitionerIds.length === 0) {
      showAssignMsg('error', 'Pilih perkara dan minimal satu mahasiswa praktikan terlebih dahulu.');
      return;
    }
    setAssigning(true);
    try {
      const res = await fetch('/api/klinik-hukum/assign-practitioner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: assignCaseId, practitionerIds: selectedPractitionerIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menempatkan praktikan.');

      const nextList = data.practitioners || data.case?.practitioners || [];
      syncCasePractitionersState(assignCaseId, nextList);
      setSelectedPractitionerIds([]);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      showAssignMsg('success', data.message);
    } catch (err) {
      showAssignMsg('error', err.message);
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
      showAssignMsg('info', data.message);
    } catch (err) {
      showAssignMsg('error', err.message);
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
      showAssignMsg('info', data.message);
    } catch (err) {
      showAssignMsg('error', err.message);
    } finally {
      setAssigning(false);
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    setSaving(true);
    setMsg('');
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
      setFileInputKey((k) => k + 1);
      showMsg('Data mahasiswa praktikan berhasil ditambahkan.');
    } catch (err) {
      showMsg(`Gagal: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(practitioner) {
    const ok = window.confirm(
      `Hapus data mahasiswa praktikan "${practitioner.name} (${practitioner.nim})"? Penugasannya pada perkara aktif juga akan dilepas.`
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
      showMsg(data.message || 'Data mahasiswa praktikan berhasil dihapus.');
    } catch (err) {
      showMsg(`Gagal: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  }

  const activePractitionerCount = list.filter((p) => (p.assignedCases || []).length > 0).length;
  const inactivePractitionerCount = list.length - activePractitionerCount;

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '16px 0 64px' }}>
      <div style={{ marginBottom: 20 }}>
        <span style={{ fontSize: 12.5, fontWeight: 700, color: '#1e40af', background: '#eff6ff', padding: '5px 11px', borderRadius: 6 }}>
          Delegasi &amp; Data Mahasiswa Praktikan Klinik Hukum
        </span>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: '8px 0 4px', fontFamily: 'Space Grotesk' }}>
          Manajemen &amp; Penugasan Mahasiswa Praktikan
        </h1>
        <p style={{ margin: 0, fontSize: 14.5, color: '#475569', lineHeight: 1.5 }}>
          Perkara tampil otomatis segera setelah Advokat ditugaskan dan perkara berjalan. Anda dapat mendelegasikan <strong>lebih dari satu mahasiswa praktikan</strong> pada setiap perkara, dan penugasan otomatis berakhir ketika Dossier selesai diarsipkan.
        </p>
      </div>

      {/* Ringkasan Status Singkat */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginBottom: 20 }}>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px' }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748b' }}>Perkara Berjalan (Dengan Advokat)</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{cases.length} Perkara</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '14px 16px' }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#15803d', display: 'flex', alignItems: 'center', gap: 6 }}>
            <UserCheck size={15} /> Praktikan Sedang Aktif
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#166534', marginTop: 4 }}>{activePractitionerCount} Mahasiswa</div>
        </div>
        <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 10, padding: '14px 16px' }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
            <UserX size={15} /> Praktikan Tidak Aktif / Tersedia
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#334155', marginTop: 4 }}>{inactivePractitionerCount} Mahasiswa</div>
        </div>
      </div>

      {/* Separated Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        {canAssign && (
          <button
            type="button"
            onClick={() => setActiveTab('ASSIGN')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '11px 18px',
              borderRadius: 9,
              fontSize: 14.5,
              fontWeight: 700,
              cursor: 'pointer',
              border: `1.5px solid ${activeTab === 'ASSIGN' ? '#16a34a' : '#cbd5e1'}`,
              background: activeTab === 'ASSIGN' ? '#f0fdf4' : '#fff',
              color: activeTab === 'ASSIGN' ? '#166534' : '#334155',
            }}
          >
            <UserPlus size={17} /> Penugasan Mahasiswa Praktikan ({cases.length})
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('MANAGE')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '11px 18px',
            borderRadius: 9,
            fontSize: 14.5,
            fontWeight: 700,
            cursor: 'pointer',
            border: `1.5px solid ${activeTab === 'MANAGE' ? '#1e40af' : '#cbd5e1'}`,
            background: activeTab === 'MANAGE' ? '#eff6ff' : '#fff',
            color: activeTab === 'MANAGE' ? '#1e40af' : '#334155',
          }}
        >
          <Users size={17} /> Tambah &amp; Daftar Mahasiswa ({list.length})
        </button>
      </div>

      {/* TAB 1: PENUGASAN MAHASISWA PRAKTIKAN */}
      {activeTab === 'ASSIGN' && canAssign && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ background: '#f0fdf4', border: '1.5px solid #86efac', borderRadius: 12, padding: 20 }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 800, color: '#166534' }}>
              Delegasi Mahasiswa Praktikan ke Perkara Berjalan
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: 14, color: '#15803d', lineHeight: 1.55 }}>
              Pilih perkara yang sudah memiliki Advokat, lalu centang <strong>satu atau lebih mahasiswa praktikan</strong> yang ingin ditugaskan. Saat Dossier perkara selesai, status seluruh mahasiswa praktikan otomatis kembali <strong>Tidak Aktif / Tersedia</strong>.
            </p>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 14, fontWeight: 700, color: '#166534', marginBottom: 6 }}>
                Pilih Perkara Berjalan ({cases.length}):
              </label>
              <select
                value={assignCaseId}
                onChange={(e) => {
                  setAssignCaseId(e.target.value);
                  setSelectedPractitionerIds([]);
                }}
                style={{ width: '100%', padding: '11px 14px', borderRadius: 8, border: '1.5px solid #86efac', fontSize: 14.5, background: '#fff' }}
              >
                <option value="">-- Pilih Perkara Berjalan ({cases.length}) --</option>
                {cases.map((c) => {
                  const prCount = (c.practitioners || []).length;
                  return (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title} ({c.status}){' '}
                      {prCount > 0 ? `[${prCount} Praktikan Ditugaskan]` : '[Perlu Delegasi Praktikan]'}
                    </option>
                  );
                })}
              </select>
            </div>

            {selectedCase && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {(selectedCase.practitioners || []).length > 0 && (
                  <div style={{ padding: '14px 16px', borderRadius: 10, background: '#fff', border: '1px solid #86efac' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5, fontWeight: 800, color: '#166534' }}>
                        <CheckCircle2 size={18} color="#16a34a" />
                        Mahasiswa Praktikan Bertugas ({selectedCase.practitioners.length} Mahasiswa)
                      </div>
                      <button
                        type="button"
                        disabled={assigning}
                        onClick={() => handleCancelAllAssignments(selectedCase.id)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 6,
                          border: '1px solid #dc2626',
                          background: '#fef2f2',
                          color: '#dc2626',
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: assigning ? 'wait' : 'pointer',
                        }}
                      >
                        Batalkan Semua
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {selectedCase.practitioners.map((pr) => (
                        <div
                          key={pr.id}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '6px 12px',
                            borderRadius: 999,
                            background: '#dcfce7',
                            border: '1px solid #86efac',
                            color: '#14532d',
                            fontSize: 13.5,
                            fontWeight: 700,
                          }}
                        >
                          <span>
                            {pr.name} (NIM {pr.nim})
                          </span>
                          <button
                            type="button"
                            disabled={assigning}
                            onClick={() => handleRemoveOnePractitioner(selectedCase.id, pr.id)}
                            title="Lepas dari perkara ini"
                            style={{
                              display: 'grid',
                              placeItems: 'center',
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              border: 'none',
                              background: '#fee2e2',
                              color: '#b91c1c',
                              cursor: assigning ? 'wait' : 'pointer',
                            }}
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <form onSubmit={handleAssignPractitioners} style={{ padding: '14px 16px', borderRadius: 10, background: '#fff', border: '1px solid #bbf7d0' }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 10 }}>
                    Tambah / Tugaskan Mahasiswa Praktikan (bisa pilih lebih dari 1):
                  </div>
                  {availableToAdd.length === 0 ? (
                    <div style={{ fontSize: 13.5, color: '#64748b' }}>
                      {eligiblePractitioners.length === 0
                        ? 'Belum ada mahasiswa praktikan terdaftar yang memenuhi Pakta Kode Etik. Tambahkan di tab Daftar Mahasiswa.'
                        : 'Seluruh mahasiswa praktikan yang memenuhi syarat sudah ditugaskan pada perkara ini.'}
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 8, marginBottom: 12 }}>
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
                                borderRadius: 8,
                                border: `1.5px solid ${checked ? '#16a34a' : '#cbd5e1'}`,
                                background: checked ? '#f0fdf4' : '#f8fafc',
                                cursor: 'pointer',
                                fontSize: 14,
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => togglePractitionerCheckbox(p.id)}
                                style={{ width: 17, height: 17 }}
                              />
                              <div>
                                <div style={{ fontWeight: 700, color: '#0f172a' }}>
                                  {p.name} ({p.nim})
                                </div>
                                <div style={{ fontSize: 12, color: isActive ? '#0369a1' : '#15803d', fontWeight: 600 }}>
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
                        className="button primary"
                        style={{ padding: '11px 18px', fontSize: 14.5 }}
                      >
                        {assigning
                          ? 'Menetapkan...'
                          : `Tugaskan Praktikan Terpilih (${selectedPractitionerIds.length})`}
                      </button>
                    </>
                  )}
                </form>
              </div>
            )}
            <InlineNotice notice={assignMsg} />
          </div>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: 15 }}>
              Daftar Perkara Berjalan &amp; Penugasan Praktikan ({cases.length})
            </div>
            {cases.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: '#64748b', fontSize: 14.5 }}>
                Belum ada perkara aktif yang sudah memiliki Advokat (atau seluruh Dossier perkara sudah selesai).
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                      <th style={{ padding: '12px 14px' }}>Kode &amp; Judul Perkara</th>
                      <th style={{ padding: '12px 14px' }}>Status</th>
                      <th style={{ padding: '12px 14px' }}>Tim Advokat LKBH</th>
                      <th style={{ padding: '12px 14px' }}>Paralegal</th>
                      <th style={{ padding: '12px 14px' }}>Mahasiswa Praktikan</th>
                      <th style={{ padding: '12px 14px' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cases.map((c) => {
                      const prList = c.practitioners || [];
                      return (
                        <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px 14px' }}>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{c.code}</div>
                            <div style={{ fontSize: 13, color: '#475569' }}>{c.title}</div>
                          </td>
                          <td style={{ padding: '12px 14px', fontSize: 13, fontWeight: 700 }}>{c.status}</td>
                          <td style={{ padding: '12px 14px', fontSize: 13.5 }}>{c.advocateName}</td>
                          <td style={{ padding: '12px 14px', fontSize: 13.5 }}>{c.paralegalName}</td>
                          <td style={{ padding: '12px 14px', fontSize: 13.5 }}>
                            {prList.length > 0 ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                {prList.map((pr) => (
                                  <span key={pr.id} style={{ color: '#166534', fontWeight: 700 }}>
                                    • {pr.name} ({pr.nim})
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span style={{ color: '#b45309', fontWeight: 600 }}>Perlu delegasi praktikan</span>
                            )}
                          </td>
                          <td style={{ padding: '12px 14px' }}>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setAssignCaseId(c.id);
                                  setSelectedPractitionerIds([]);
                                }}
                                style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #16a34a', background: '#f0fdf4', color: '#166534', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
                              >
                                {prList.length > 0 ? 'Kelola / Tambah' : 'Pilih'}
                              </button>
                              {prList.length > 0 && (
                                <button
                                  type="button"
                                  disabled={assigning}
                                  onClick={() => handleCancelAllAssignments(c.id)}
                                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #dc2626', background: '#fef2f2', color: '#dc2626', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
                                >
                                  Lepas Semua
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TAMBAH & DAFTAR MAHASISWA */}
      {activeTab === 'MANAGE' && (
        <>
          {canManage && (
            <form onSubmit={handleAdd} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, marginBottom: 22 }}>
              <h3 style={{ margin: '0 0 14px', fontSize: 16.5, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Plus size={18} /> Tambah Data Mahasiswa Praktikan
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13.5, fontWeight: 700, color: '#334155' }}>
                  Nama Lengkap Mahasiswa
                  <input required placeholder="Nama Lengkap Mahasiswa" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ padding: '10px 12px', borderRadius: 7, border: '1.5px solid #cbd5e1', fontSize: 14 }} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13.5, fontWeight: 700, color: '#334155' }}>
                  NIM / NRP
                  <input required placeholder="NIM / NRP" value={form.nim} onChange={(e) => setForm({ ...form, nim: e.target.value })} style={{ padding: '10px 12px', borderRadius: 7, border: '1.5px solid #cbd5e1', fontSize: 14 }} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13.5, fontWeight: 700, color: '#334155' }}>
                  Semester
                  <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>
                    Contoh: <strong>Semester 7</strong>
                  </span>
                  <input placeholder="Semester" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} style={{ padding: '10px 12px', borderRadius: 7, border: '1.5px solid #cbd5e1', fontSize: 14 }} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13.5, fontWeight: 700, color: '#334155' }}>
                  Email
                  <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ padding: '10px 12px', borderRadius: 7, border: '1.5px solid #cbd5e1', fontSize: 14 }} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13.5, fontWeight: 700, color: '#334155' }}>
                  No. HP
                  <input placeholder="No. HP" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ padding: '10px 12px', borderRadius: 7, border: '1.5px solid #cbd5e1', fontSize: 14 }} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13.5, fontWeight: 700, color: '#334155' }}>
                  Tanggal Pembekalan
                  <input type="date" value={form.briefingDate} onChange={(e) => setForm({ ...form, briefingDate: e.target.value })} style={{ padding: '10px 12px', borderRadius: 7, border: '1.5px solid #cbd5e1', fontSize: 14 }} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13.5, fontWeight: 700, color: '#334155', gridColumn: '1 / -1' }}>
                  Dokumen Sertifikat Pembekalan (PDF, maks. {MAX_DOCUMENT_SIZE_MB} MB)
                  <input
                    key={fileInputKey}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      if (f) {
                        const err = validateClientFileSize(f, { kind: 'document' });
                        if (err) {
                          showMsg(`Gagal: ${err}`);
                          e.target.value = '';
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
                    }}
                    style={{ fontSize: 14, padding: '8px 0' }}
                  />
                  {certificateFile && (
                    <div style={{ marginTop: 6 }}>
                      <UploadFileNameInput
                        baseName={certBaseName}
                        ext={certExt}
                        disabled={saving}
                        onChange={setCertBaseName}
                        label="Nama File Sertifikat sebelum diunggah"
                      />
                    </div>
                  )}
                </label>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 14, color: '#334155', cursor: 'pointer' }}>
                <input type="checkbox" checked={form.ethicsSigned} onChange={(e) => setForm({ ...form, ethicsSigned: e.target.checked })} style={{ width: 17, height: 17 }} />
                Telah menandatangani Pakta Kode Etik Praktikan (6 Larangan Keras: No Lawyer Fee, Anti COI, No Lawyer Guarantee, No Overstepping, Kerahasiaan, Atribut)
              </label>
              <div style={{ marginTop: 14 }}>
                <button type="submit" disabled={saving} className="button primary" style={{ padding: '11px 18px', fontSize: 14.5 }}>
                  {saving ? 'Menyimpan...' : 'Simpan Mahasiswa Praktikan'}
                </button>
              </div>
              <InlineNotice notice={msg} />
            </form>
          )}

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} /> Daftar Mahasiswa Praktikan Terdaftar ({list.length})
            </div>
            {list.length === 0 ? (
              <div style={{ padding: 36, textAlign: 'center', color: '#64748b', fontSize: 14.5 }}>
                Belum ada data mahasiswa praktikan. Tambahkan melalui formulir di atas.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                      <th style={{ padding: '12px 14px' }}>Nama &amp; NIM/NRP</th>
                      <th style={{ padding: '12px 14px' }}>Semester &amp; Kontak</th>
                      <th style={{ padding: '12px 14px' }}>Dokumen Sertifikat</th>
                      <th style={{ padding: '12px 14px' }}>Pakta Etik</th>
                      <th style={{ padding: '12px 14px' }}>Status Penugasan</th>
                      {canManage && <th style={{ padding: '12px 14px' }}>Aksi</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((p) => {
                      const activeList = p.assignedCases || [];
                      const isActive = activeList.length > 0;
                      const certDoc = parseCertificateDoc(p.certificateNumber);

                      return (
                        <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px 14px' }}>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{p.name}</div>
                            <div style={{ fontSize: 13, color: '#64748b' }}>NIM/NRP: {p.nim}</div>
                          </td>
                          <td style={{ padding: '12px 14px', fontSize: 13.5, color: '#334155' }}>
                            <div style={{ fontWeight: 600 }}>{p.angkatan || '-'}</div>
                            <div style={{ fontSize: 12.5, color: '#64748b' }}>{p.phone || p.email || '-'}</div>
                          </td>
                          <td style={{ padding: '12px 14px', fontSize: 13 }}>
                            {certDoc?.fileUrl ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#0369a1', fontWeight: 600 }}>
                                  <FileText size={14} /> {certDoc.fileName}
                                </span>
                                <FileActionButtons
                                  fileUrl={certDoc.fileUrl}
                                  fileName={certDoc.fileName}
                                  previewLabel="Preview"
                                  downloadLabel="Unduh"
                                />
                              </div>
                            ) : certDoc?.fileName ? (
                              <span style={{ color: '#0369a1', fontWeight: 600 }}>{certDoc.fileName}</span>
                            ) : (
                              <span style={{ color: '#94a3b8' }}>Belum diunggah</span>
                            )}
                          </td>
                          <td style={{ padding: '12px 14px', fontSize: 13 }}>
                            {p.ethicsSignedAt ? (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#15803d', fontWeight: 700 }}>
                                <ShieldCheck size={15} /> Disetujui
                              </span>
                            ) : (
                              <span style={{ color: '#dc2626', fontWeight: 600 }}>Belum</span>
                            )}
                          </td>
                          <td style={{ padding: '12px 14px' }}>
                            {isActive ? (
                              <div>
                                <span style={{ display: 'inline-block', fontSize: 12.5, fontWeight: 800, padding: '4px 10px', borderRadius: 999, background: '#dcfce7', color: '#166534' }}>
                                  Aktif Ditugaskan
                                </span>
                                <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
                                  {activeList.map((ac) => ac.code).join(', ')}
                                </div>
                              </div>
                            ) : (
                              <span style={{ display: 'inline-block', fontSize: 12.5, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: '#f1f5f9', color: '#475569' }}>
                                Tidak Aktif / Tersedia
                              </span>
                            )}
                          </td>
                          {canManage && (
                            <td style={{ padding: '12px 14px' }}>
                              <button
                                type="button"
                                disabled={deletingId === p.id}
                                onClick={() => handleDelete(p)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  padding: '6px 12px',
                                  borderRadius: 6,
                                  border: '1px solid #fecaca',
                                  background: '#fef2f2',
                                  color: '#dc2626',
                                  fontSize: 12.5,
                                  fontWeight: 700,
                                  cursor: deletingId === p.id ? 'wait' : 'pointer',
                                }}
                              >
                                <Trash2 size={14} /> {deletingId === p.id ? 'Menghapus...' : 'Hapus'}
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
    </div>
  );
}
