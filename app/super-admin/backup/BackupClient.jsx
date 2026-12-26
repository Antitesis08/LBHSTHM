'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Database, Download, RotateCcw, UploadCloud, Clock, Trash2, CheckCircle2, AlertTriangle, Eye, X } from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso) {
  if (!iso) return 'Belum pernah';
  return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function BackupClient({ initialBackups, initialSchedule, autoBackupJustRan = false }) {
  const router = useRouter();
  const [backups, setBackups] = useState(initialBackups);
  const [schedule, setSchedule] = useState(initialSchedule);
  const [uploadFile, setUploadFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [inspectData, setInspectData] = useState(null);
  const [inspectTab, setInspectTab] = useState('');
  const [inspecting, setInspecting] = useState(false);

  const handleInspect = async (fileName) => {
    setInspecting(true);
    try {
      const res = await fetch(`/api/super-admin/backups/inspect?file=${encodeURIComponent(fileName)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membaca isi backup.');
      setInspectData(data);
      setInspectTab(data.tables?.[0]?.name || '');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setInspecting(false);
    }
  };
  const [msg, setMsg] = useState(
    autoBackupJustRan
      ? { type: 'success', text: 'Backup otomatis berkala 2 minggu baru saja dijalankan oleh sistem.' }
      : { type: '', text: '' }
  );

  const refreshList = async () => {
    const res = await fetch('/api/super-admin/backups', { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      setBackups(data.backups || []);
      setSchedule(data.schedule || schedule);
    }
    router.refresh();
  };

  const handleManualBackup = async () => {
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch('/api/super-admin/backups', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat backup.');
      setMsg({ type: 'success', text: `Backup manual berhasil dibuat: ${data.backup.fileName}` });
      await refreshList();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAuto = async () => {
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch('/api/super-admin/backups', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !schedule.enabled }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah jadwal.');
      setSchedule(data.schedule);
      setMsg({ type: 'success', text: data.message });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreFromExisting = async (fileName) => {
    const ok = window.confirm(
      `PERINGATAN: Restore dari "${fileName}" akan mengganti seluruh data database saat ini (sistem akan membuat safety backup otomatis sebelum restore). Lanjutkan?`
    );
    if (!ok) return;

    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch('/api/super-admin/backups/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal melakukan restore.');
      setMsg({ type: 'success', text: data.message });
      await refreshList();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      setMsg({ type: 'error', text: 'Pilih file backup (.json) terlebih dahulu.' });
      return;
    }
    const ok = window.confirm(
      `PERINGATAN: Restore dari file "${uploadFile.name}" akan mengganti seluruh data database saat ini (sistem akan membuat safety backup otomatis sebelum restore). Lanjutkan?`
    );
    if (!ok) return;

    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.set('file', uploadFile);
      const res = await fetch('/api/super-admin/backups/restore', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal melakukan restore dari file.');
      setMsg({ type: 'success', text: data.message });
      setUploadFile(null);
      await refreshList();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (fileName) => {
    if (!window.confirm(`Hapus file backup "${fileName}"?`)) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/super-admin/backups?file=${encodeURIComponent(fileName)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus file.');
      setMsg({ type: 'success', text: data.message });
      await refreshList();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div>
          <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-brand)' }}>
            Pemeliharaan basis data · Super Admin TI
          </span>
          <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 'var(--fs-2xl)', fontWeight: 600, margin: '6px 0 4px', color: 'var(--txt-primary)', letterSpacing: '-0.02em' }}>
            Backup &amp; Restore Data Sistem
          </h1>
          <p style={{ margin: 0, fontSize: 'var(--fs-base)', color: 'var(--txt-muted)' }}>
            Kelola backup otomatis berkala setiap 14 hari serta backup dan restore data secara manual khusus Super Admin TI.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={handleManualBackup}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 18px',
            borderRadius: 8,
            border: 'none',
            background: 'var(--primary, #3b4a2e)',
            color: 'var(--txt-on-dark)',
            fontSize: 'var(--fs-sm)',
            fontWeight: 700,
            cursor: loading ? 'wait' : 'pointer',
          }}
        >
          <Database size={16} /> {loading ? 'Memproses...' : 'Backup Data Manual Sekarang'}
        </button>
      </div>

      {msg.text && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 8,
            marginBottom: 18,
            fontSize: 'var(--fs-sm)',
            fontWeight: 600,
            background: msg.type === 'error' ? '#fee2e2' : '#dcfce7',
            color: msg.type === 'error' ? '#991b1b' : '#166534',
          }}
        >
          {msg.text}
        </div>
      )}

      {/* Panel Jadwal Backup Otomatis 2 Minggu Sekali + Restore Manual via Upload */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 22 }}>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 'var(--fs-md)', fontWeight: 700 }}>
              <Clock size={18} color="#1d4ed8" /> Backup Otomatis Berkala (2 Minggu)
            </div>
            <span
              style={{
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: 'var(--fs-2xs)',
                fontWeight: 700,
                background: schedule.enabled ? '#dcfce7' : '#f1f5f9',
                color: schedule.enabled ? '#166534' : '#64748b',
              }}
            >
              {schedule.enabled ? 'Aktif (Setiap 14 Hari)' : 'Nonaktif'}
            </span>
          </div>

          <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
            <div>Backup Otomatis Terakhir: <strong>{formatDate(schedule.lastAutoBackupAt)}</strong></div>
            <div>Jadwal Otomatis Berikutnya: <strong>{schedule.enabled ? formatDate(schedule.nextAutoBackupAt) : '-'}</strong></div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleToggleAuto}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              background: schedule.enabled ? '#fef2f2' : '#f0fdf4',
              color: schedule.enabled ? '#991b1b' : '#166534',
              fontSize: 'var(--fs-xs)',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {schedule.enabled ? 'Nonaktifkan Backup Otomatis 2 Minggu' : 'Aktifkan Backup Otomatis 2 Minggu'}
          </button>
        </div>

        <form onSubmit={handleRestoreUpload} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 'var(--fs-md)', fontWeight: 700, marginBottom: 8 }}>
            <UploadCloud size={18} color="#b45309" /> Restore Manual dari File Backup (.json)
          </div>
          <p style={{ margin: '0 0 12px', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.5 }}>
            Unggah file backup JSON untuk memulihkan seluruh data sistem. Sebelum menimpa database, sistem otomatis membuat safety backup terlebih dahulu.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              style={{ fontSize: 'var(--fs-xs)' }}
            />
            <button
              type="submit"
              disabled={loading || !uploadFile}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 8,
                border: 'none',
                background: '#b45309',
                color: 'var(--txt-on-dark)',
                fontSize: 'var(--fs-xs)',
                fontWeight: 700,
                cursor: loading || !uploadFile ? 'not-allowed' : 'pointer',
              }}
            >
              <RotateCcw size={14} /> Restore dari File
            </button>
          </div>
        </form>
      </div>

      {/* Daftar Riwayat Backup */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontWeight: 700, fontSize: 'var(--fs-md)' }}>
          Riwayat File Backup Tersimpan ({backups.length})
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--fs-sm)' }}>
          <thead>
            <tr style={{ background: '#fafafa', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: 'var(--txt-muted)' }}>
              <th style={{ padding: '10px 14px' }}>Nama File & Ringkasan</th>
              <th style={{ padding: '10px 14px' }}>Tipe</th>
              <th style={{ padding: '10px 14px' }}>Waktu Dibuat</th>
              <th style={{ padding: '10px 14px' }}>Ukuran</th>
              <th style={{ padding: '10px 14px', textAlign: 'right' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {backups.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ padding: 28, textAlign: 'center', color: 'var(--txt-muted)' }}>
                  Belum ada file backup. Klik "Backup Data Manual Sekarang" untuk membuat snapshot pertama.
                </td>
              </tr>
            ) : (
              backups.map((b) => (
                <tr key={b.fileName} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 700, color: 'var(--txt-primary)' }}>{b.fileName}</div>
                    <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)' }}>
                      Oleh: {b.createdBy}
                      {b.counts ? ` • ${b.counts.users} user, ${b.counts.cases} kasus, ${b.counts.documents} dok` : ''}
                    </div>
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: 999,
                        fontSize: 'var(--fs-2xs)',
                        fontWeight: 700,
                        background: b.trigger === 'AUTO' ? '#dbeafe' : '#f1f5f9',
                        color: b.trigger === 'AUTO' ? '#1e40af' : '#334155',
                      }}
                    >
                      {b.trigger === 'AUTO' ? 'Otomatis (2 Minggu)' : 'Manual'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 14px', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                    {formatDate(b.createdAt)}
                  </td>
                  <td style={{ padding: '12px 14px', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                    {formatBytes(b.sizeBytes)}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        disabled={inspecting}
                        onClick={() => handleInspect(b.fileName)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '6px 10px', borderRadius: 6, border: '1px solid #bfdbfe',
                          background: '#eff6ff', color: 'var(--txt-info)', fontSize: 'var(--fs-xs)', fontWeight: 600, cursor: 'pointer',
                        }}
                      >
                        <Eye size={13} /> Lihat Isi
                      </button>
                      <a
                        href={`/api/super-admin/backups/download?file=${encodeURIComponent(b.fileName)}`}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1',
                          background: '#fff', color: 'var(--txt-primary)', textDecoration: 'none', fontSize: 'var(--fs-xs)', fontWeight: 600,
                        }}
                      >
                        <Download size={13} /> Unduh
                      </a>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleRestoreFromExisting(b.fileName)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '6px 10px', borderRadius: 6, border: 'none',
                          background: '#b45309', color: 'var(--txt-on-dark)', fontSize: 'var(--fs-xs)', fontWeight: 600, cursor: 'pointer',
                        }}
                      >
                        <RotateCcw size={13} /> Restore
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleDelete(b.fileName)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '6px 8px', borderRadius: 6, border: '1px solid #fecaca',
                          background: '#fef2f2', color: 'var(--txt-danger)', fontSize: 'var(--fs-xs)', cursor: 'pointer',
                        }}
                        title="Hapus file backup"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Pratinjau Isi Data Backup (Super Admin) */}
      {inspectData && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 9999,
          }}
          onClick={() => setInspectData(null)}
        >
          <div
            style={{
              background: '#fff', borderRadius: 12, maxWidth: 920, width: '100%',
              maxHeight: '85vh', display: 'flex', flexDirection: 'column', overflow: 'hidden',
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '14px 18px', background: '#0f172a', color: 'var(--txt-on-dark)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ fontSize: 'var(--fs-base)' }}>Isi Data Backup: {inspectData.fileName}</strong>
                {inspectData.meta?.createdAt && (
                  <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-on-dark-muted)' }}>Dibuat: {formatDate(inspectData.meta.createdAt)}</div>
                )}
              </div>
              <button type="button" onClick={() => setInspectData(null)} style={{ background: 'transparent', border: 'none', color: 'var(--txt-on-dark)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ padding: 14, borderBottom: '1px solid #e2e8f0', display: 'flex', gap: 6, flexWrap: 'wrap', background: '#f8fafc' }}>
              {(inspectData.tables || []).map((t) => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => setInspectTab(t.name)}
                  style={{
                    padding: '5px 10px', borderRadius: 6, fontSize: 'var(--fs-xs)', fontWeight: 700, cursor: 'pointer',
                    border: `1px solid ${inspectTab === t.name ? '#1d4ed8' : '#cbd5e1'}`,
                    background: inspectTab === t.name ? '#eff6ff' : '#fff',
                    color: inspectTab === t.name ? '#1d4ed8' : '#475569',
                  }}
                >
                  {t.name} ({t.count})
                </button>
              ))}
            </div>
            <div style={{ padding: 16, overflowY: 'auto', flex: 1 }}>
              {(() => {
                const active = (inspectData.tables || []).find((t) => t.name === inspectTab);
                if (!active || active.sample.length === 0) {
                  return <div style={{ textAlign: 'center', padding: 24, color: 'var(--txt-muted)', fontSize: 'var(--fs-sm)' }}>Tidak ada data pada tabel ini.</div>;
                }
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                      Menampilkan {active.sample.length} dari {active.count} baris data pada tabel <strong>{active.name}</strong>:
                    </div>
                    {active.sample.map((row, idx) => (
                      <pre
                        key={idx}
                        style={{
                          margin: 0, padding: 10, borderRadius: 8, background: '#f8fafc',
                          border: '1px solid #e2e8f0', fontSize: 'var(--fs-xs)', overflowX: 'auto', color: 'var(--txt-primary)',
                        }}
                      >
                        {JSON.stringify(row, null, 2)}
                      </pre>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
