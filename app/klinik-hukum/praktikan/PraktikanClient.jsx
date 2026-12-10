'use client';

import { useState } from 'react';
import { Users, CheckCircle2, Award, Plus, ShieldCheck } from 'lucide-react';
import InlineNotice from '../../../src/components/InlineNotice';

const STATUS_OPTIONS = [
  { value: 'PENDAFTAR', label: 'Pendaftar Seleksi', bg: '#f1f5f9', color: '#475569' },
  { value: 'LULUS_SELEKSI', label: 'Lulus Administrasi & Wawancara', bg: '#fef3c7', color: '#92400e' },
  { value: 'TERBEKALI', label: 'Selesai Pembekalan CLE', bg: '#e0f2fe', color: '#0369a1' },
  { value: 'AKTIF', label: 'Praktikan Aktif', bg: '#dcfce7', color: '#166534' },
  { value: 'SELESAI', label: 'Selesai Program', bg: '#ede9fe', color: '#6d28d9' },
];

export default function PraktikanClient({ initialPractitioners, initialCases = [], canManage, canAssign = false }) {
  const [list, setList] = useState(initialPractitioners || []);
  const [cases, setCases] = useState(initialCases || []);
  const [assignCaseId, setAssignCaseId] = useState(initialCases[0]?.id || '');
  const [assignPractitionerId, setAssignPractitionerId] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignMsg, setAssignMsg] = useState({ type: '', text: '' });
  const [form, setForm] = useState({
    name: '',
    nim: '',
    angkatan: '',
    email: '',
    phone: '',
    selectionStatus: 'PENDAFTAR',
    certificateNumber: '',
    briefingDate: '',
    ethicsSigned: true,
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const showMsg = (text) => {
    setMsg(text);
    if (text) setTimeout(() => setMsg(''), 5000);
  };

  const showAssignMsg = (type, text) => {
    setAssignMsg({ type, text });
    if (text) setTimeout(() => setAssignMsg({ type: '', text: '' }), 5000);
  };

  const eligiblePractitioners = list.filter(
    (p) => ['AKTIF', 'TERBEKALI'].includes(p.selectionStatus) && Boolean(p.ethicsSignedAt)
  );

  async function handleAssignPractitioner(e) {
    e.preventDefault();
    if (!assignCaseId || !assignPractitionerId) {
      showAssignMsg('error', 'Pilih perkara dan mahasiswa praktikan aktif terlebih dahulu.');
      return;
    }
    setAssigning(true);
    try {
      const res = await fetch('/api/klinik-hukum/assign-practitioner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: assignCaseId, practitionerId: assignPractitionerId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menempatkan praktikan.');
      setCases((prev) =>
        prev.map((c) => (c.id === assignCaseId ? { ...c, practitioner: data.case.practitioner } : c))
      );
      showAssignMsg('success', data.message);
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
      const res = await fetch('/api/klinik-hukum/practitioners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan praktikan.');
      setList((prev) => [data.practitioner, ...prev]);
      setForm({
        name: '',
        nim: '',
        angkatan: '',
        email: '',
        phone: '',
        selectionStatus: 'PENDAFTAR',
        certificateNumber: '',
        briefingDate: '',
        ethicsSigned: true,
      });
      showMsg('Data mahasiswa praktikan berhasil ditambahkan.');
    } catch (err) {
      showMsg(`Gagal: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(id, selectionStatus) {
    try {
      const res = await fetch('/api/klinik-hukum/practitioners', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, selectionStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        setList((prev) => prev.map((p) => (p.id === id ? data.practitioner : p)));
      }
    } catch {
      // ignore
    }
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '16px 0 64px' }}>
      <div style={{ marginBottom: 20 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#1e40af', background: '#eff6ff', padding: '4px 10px', borderRadius: 6 }}>
          SOP-KH-01 · Perekrutan & Pembekalan Praktikan
        </span>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: '6px 0 4px', fontFamily: 'Space Grotesk' }}>
          Daftar Mahasiswa Praktikan & Sertifikat Pembekalan
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          Pencatatan seleksi administrasi/wawancara, pembekalan Clinical Legal Education (CLE), nomor sertifikat pembekalan, serta pakta kepatuhan Kode Etik Praktikan.
        </p>
      </div>

      {canAssign && (
        <form onSubmit={handleAssignPractitioner} style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 12, padding: 18, marginBottom: 22 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700, color: '#166534' }}>
            Penempatan Mahasiswa Praktikan ke Perkara (Penugasan Berjenjang Klinik Hukum)
          </h3>
          <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#15803d' }}>
            Kepala LKBH menetapkan Petugas/Petugas &amp; Paralegal pada perkara; Divisi Klinik Hukum menempatkan Mahasiswa Praktikan Aktif (yang telah lulus pembekalan CLE &amp; menyetujui Kode Etik) untuk membantu tim di lapangan.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
            <select
              value={assignCaseId}
              onChange={(e) => setAssignCaseId(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #86efac', fontSize: 13, background: '#fff' }}
            >
              <option value="">-- Pilih Perkara Berjalan ({cases.length}) --</option>
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title} (Petugas: {c.advocateName} | Paralegal: {c.paralegalName}{c.practitioner ? ` | Praktikan: ${c.practitioner.name}` : ''})
                </option>
              ))}
            </select>
            <select
              value={assignPractitionerId}
              onChange={(e) => setAssignPractitionerId(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #86efac', fontSize: 13, background: '#fff' }}
            >
              <option value="">-- Pilih Mahasiswa Praktikan Aktif ({eligiblePractitioners.length}) --</option>
              {eligiblePractitioners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.nim}) — {p.selectionStatus}
                </option>
              ))}
            </select>
            <button type="submit" disabled={assigning || cases.length === 0 || eligiblePractitioners.length === 0} className="button primary">
              {assigning ? 'Menempatkan...' : 'Tempatkan Praktikan'}
            </button>
          </div>
          <InlineNotice notice={assignMsg} />
        </form>
      )}

      {canManage && (
        <form onSubmit={handleAdd} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, marginBottom: 22 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={16} /> Tambah Data Mahasiswa Praktikan
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
            <input required placeholder="Nama Lengkap Mahasiswa *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <input required placeholder="NIM / NRP *" value={form.nim} onChange={(e) => setForm({ ...form, nim: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <input placeholder="Angkatan / Semester" value={form.angkatan} onChange={(e) => setForm({ ...form, angkatan: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <input placeholder="No. HP" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <select value={form.selectionStatus} onChange={(e) => setForm({ ...form, selectionStatus: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, background: '#fff' }}>
              {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <input placeholder="No. Sertifikat Pembekalan (opsional)" value={form.certificateNumber} onChange={(e) => setForm({ ...form, certificateNumber: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <input type="date" title="Tanggal Pembekalan CLE" value={form.briefingDate} onChange={(e) => setForm({ ...form, briefingDate: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 12.5, color: '#334155' }}>
            <input type="checkbox" checked={form.ethicsSigned} onChange={(e) => setForm({ ...form, ethicsSigned: e.target.checked })} />
            Telah menandatangani Pakta Kode Etik Praktikan (6 Larangan Keras: No Lawyer Fee, Anti COI, No Lawyer Guarantee, No Overstepping, Kerahasiaan, Atribut)
          </label>
          <div style={{ marginTop: 12 }}>
            <button type="submit" disabled={saving} className="button primary">
              {saving ? 'Menyimpan...' : 'Simpan Praktikan'}
            </button>
          </div>
          <InlineNotice notice={msg} />
        </form>
      )}

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Users size={16} /> Daftar Praktikan Terdaftar ({list.length})
        </div>
        {list.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
            Belum ada data mahasiswa praktikan. Tambahkan melalui formulir di atas.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                  <th style={{ padding: '10px 14px' }}>Nama & NIM/NRP</th>
                  <th style={{ padding: '10px 14px' }}>Angkatan / Kontak</th>
                  <th style={{ padding: '10px 14px' }}>Sertifikat CLE</th>
                  <th style={{ padding: '10px 14px' }}>Pakta Etik</th>
                  <th style={{ padding: '10px 14px' }}>Tahap / Status</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => {
                  const st = STATUS_OPTIONS.find((o) => o.value === p.selectionStatus) || STATUS_OPTIONS[0];
                  return (
                    <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{p.name}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>NIM/NRP: {p.nim}</div>
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 12, color: '#475569' }}>
                        <div>{p.angkatan || '-'}</div>
                        <div>{p.phone || p.email || '-'}</div>
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 12 }}>
                        {p.certificateNumber ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#0369a1', fontWeight: 600 }}>
                            <Award size={14} /> {p.certificateNumber}
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>Belum terbit</span>
                        )}
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 12 }}>
                        {p.ethicsSignedAt ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#15803d', fontWeight: 600 }}>
                            <ShieldCheck size={14} /> Disetujui
                          </span>
                        ) : (
                          <span style={{ color: '#dc2626' }}>Belum</span>
                        )}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        {canManage ? (
                          <select
                            value={p.selectionStatus}
                            onChange={(e) => handleStatusChange(p.id, e.target.value)}
                            style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12, background: st.bg, color: st.color, fontWeight: 700 }}
                          >
                            {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </select>
                        ) : (
                          <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: st.bg, color: st.color }}>
                            {st.label}
                          </span>
                        )}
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
  );
}
