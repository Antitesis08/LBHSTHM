'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import {
  Database,
  Download,
  RotateCcw,
  UploadCloud,
  Clock,
  Trash2,
  Eye,
  X,
  FileJson,
} from 'lucide-react';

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
  const [mounted, setMounted] = useState(false);
  const [backups, setBackups] = useState(initialBackups);
  const [schedule, setSchedule] = useState(initialSchedule);
  const [uploadFile, setUploadFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [inspectData, setInspectData] = useState(null);
  const [inspectTab, setInspectTab] = useState('');
  const [inspecting, setInspecting] = useState(false);
  const [msg, setMsg] = useState(
    autoBackupJustRan
      ? { type: 'success', text: 'Backup otomatis berkala 2 minggu baru saja dijalankan oleh sistem.' }
      : { type: '', text: '' }
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!inspectData) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setInspectData(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectData]);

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
    <div className="cust-page" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Backup &amp; Restore Data Sistem</h1>
          <p className="cust-page-sub">
            Kelola backup otomatis berkala setiap 14 hari serta backup dan pemulihan basis data secara manual khusus Super Admin TI.
          </p>
        </div>
        <button type="button" disabled={loading} onClick={handleManualBackup} className="btn-primary">
          <Database size={16} /> {loading ? 'Memproses...' : 'Backup Data Manual Sekarang'}
        </button>
      </div>

      {msg.text && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 10,
            fontSize: 'var(--fs-sm)',
            fontWeight: 600,
            background: msg.type === 'error' ? 'var(--status-danger-bg)' : 'var(--status-success-bg)',
            color: msg.type === 'error' ? 'var(--txt-danger)' : 'var(--txt-success)',
            border: `1.5px solid ${msg.type === 'error' ? 'var(--status-danger-border)' : 'var(--status-success-border)'}`,
          }}
        >
          {msg.text}
        </div>
      )}

      {/* 2-Col Panel: Auto Backup Schedule & Manual JSON Restore */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 16 }}>
        <div className="ui-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <span style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--brand-primary)', color: 'var(--txt-on-dark)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <Clock size={16} />
                </span>
                <strong style={{ fontSize: 'var(--fs-md)', color: 'var(--txt-primary)' }}>
                  Backup Otomatis (14 Hari)
                </strong>
              </div>
              <span
                style={{
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 700,
                  background: schedule.enabled ? 'var(--status-success-bg)' : 'var(--bg-subtle)',
                  color: schedule.enabled ? 'var(--txt-success)' : 'var(--txt-muted)',
                  border: `1px solid ${schedule.enabled ? 'var(--status-success-border)' : '#D5CEC0'}`,
                }}
              >
                {schedule.enabled ? 'Aktif (Setiap 14 Hari)' : 'Nonaktif'}
              </span>
            </div>

            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div>
                Backup Otomatis Terakhir: <strong style={{ color: 'var(--txt-primary)' }}>{formatDate(schedule.lastAutoBackupAt)}</strong>
              </div>
              <div>
                Jadwal Otomatis Berikutnya: <strong style={{ color: 'var(--txt-primary)' }}>{schedule.enabled ? formatDate(schedule.nextAutoBackupAt) : '-'}</strong>
              </div>
            </div>
          </div>

          <div>
            <button
              type="button"
              disabled={loading}
              onClick={handleToggleAuto}
              style={{
                padding: '9px 14px',
                borderRadius: 9,
                border: `1.5px solid ${schedule.enabled ? 'var(--status-danger-border)' : 'var(--status-success-border)'}`,
                background: schedule.enabled ? 'var(--status-danger-bg)' : 'var(--status-success-bg)',
                color: schedule.enabled ? 'var(--txt-danger)' : 'var(--txt-success)',
                fontSize: 'var(--fs-xs)',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {schedule.enabled ? 'Nonaktifkan Backup Otomatis 2 Minggu' : 'Aktifkan Backup Otomatis 2 Minggu'}
            </button>
          </div>
        </div>

        <form onSubmit={handleRestoreUpload} className="ui-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 8 }}>
              <span style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--status-warning-bg)', border: '1px solid var(--status-warning-border)', color: 'var(--txt-warning)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <UploadCloud size={16} />
              </span>
              <strong style={{ fontSize: 'var(--fs-md)', color: 'var(--txt-primary)' }}>
                Restore Manual dari File (.json)
              </strong>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.55 }}>
              Unggah file backup JSON untuk memulihkan seluruh data sistem. Sistem otomatis membuat safety backup sebelum menimpa database.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '8px 13px',
                borderRadius: 9,
                border: '1.5px dashed #9E907F',
                background: 'var(--bg-subtle)',
                color: 'var(--txt-primary)',
                fontSize: 'var(--fs-xs)',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <FileJson size={15} color="var(--txt-brand)" />
              <span>{uploadFile ? uploadFile.name : 'Pilih File Backup (.json)'}</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                style={{ display: 'none' }}
              />
            </label>

            <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
              {uploadFile && (
                <button
                  type="button"
                  onClick={() => setUploadFile(null)}
                  aria-label="Batalkan file"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    border: '1px solid var(--status-danger-border)',
                    background: 'var(--status-danger-bg)',
                    color: 'var(--txt-danger)',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={15} />
                </button>
              )}
              <button
                type="submit"
                disabled={loading || !uploadFile}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '9px 15px',
                  borderRadius: 9,
                  border: '1.5px solid #7A5312',
                  background: '#7A5312',
                  color: 'var(--txt-on-dark)',
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 700,
                  opacity: loading || !uploadFile ? 0.5 : 1,
                  cursor: loading || !uploadFile ? 'not-allowed' : 'pointer',
                }}
              >
                <RotateCcw size={14} /> Restore dari File
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Numbered Forest Cream Backup History Table */}
      <div className="ui-table-card">
        <div style={{ padding: '14px 18px', background: 'var(--bg-subtle)', borderBottom: '1.5px solid var(--border-strong)', fontWeight: 700, fontSize: 'var(--fs-md)', color: 'var(--txt-primary)' }}>
          Riwayat File Backup Tersimpan ({backups.length})
        </div>
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                <th style={{ minWidth: 260 }}>Nama File &amp; Ringkasan</th>
                <th style={{ minWidth: 145 }}>Tipe</th>
                <th style={{ minWidth: 155 }}>Waktu Dibuat</th>
                <th style={{ minWidth: 95 }}>Ukuran</th>
                <th style={{ minWidth: 270, textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {backups.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
                    <Database size={26} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
                    Belum ada file backup. Klik &ldquo;Backup Data Manual Sekarang&rdquo; untuk membuat snapshot pertama.
                  </td>
                </tr>
              ) : (
                backups.map((b, idx) => (
                  <tr key={b.fileName}>
                    <td className="ui-table-num">{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>{b.fileName}</div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                        Oleh: {b.createdBy}
                        {b.counts ? ` · ${b.counts.users} user, ${b.counts.cases} kasus, ${b.counts.documents} dok` : ''}
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: 999,
                          fontSize: 'var(--fs-xs)',
                          fontWeight: 700,
                          background: b.trigger === 'AUTO' ? 'var(--status-info-bg)' : 'var(--bg-subtle)',
                          color: b.trigger === 'AUTO' ? 'var(--txt-info)' : 'var(--txt-secondary)',
                          border: `1px solid ${b.trigger === 'AUTO' ? 'var(--status-info-border)' : '#D5CEC0'}`,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {b.trigger === 'AUTO' ? 'Otomatis (14 Hari)' : 'Manual'}
                      </span>
                    </td>
                    <td style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', whiteSpace: 'nowrap' }}>
                      {formatDate(b.createdAt)}
                    </td>
                    <td style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {formatBytes(b.sizeBytes)}
                    </td>
                    <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                      <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                        <button
                          type="button"
                          disabled={inspecting}
                          onClick={() => handleInspect(b.fileName)}
                          className="ui-preview-btn"
                        >
                          <Eye size={13} /> Lihat Isi
                        </button>
                        <a
                          href={`/api/super-admin/backups/download?file=${encodeURIComponent(b.fileName)}`}
                          className="ui-download-btn"
                        >
                          <Download size={13} /> Unduh
                        </a>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => handleRestoreFromExisting(b.fileName)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '6px 11px',
                            borderRadius: 7,
                            border: '1px solid #7A5312',
                            background: 'var(--status-warning-bg)',
                            color: 'var(--txt-warning)',
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          <RotateCcw size={13} /> Restore
                        </button>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => handleDelete(b.fileName)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '6px 8px',
                            borderRadius: 7,
                            border: '1px solid var(--status-danger-border)',
                            background: 'var(--status-danger-bg)',
                            color: 'var(--txt-danger)',
                            cursor: 'pointer',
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
      </div>

      {/* Portaled Forest Cream Modal: Pratinjau Isi Data Backup */}
      {mounted && inspectData && createPortal(
        <div
          className="ui-modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 42, 36, 0.56)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            zIndex: 1250,
          }}
          onClick={() => setInspectData(null)}
        >
          <div
            className="ui-modal-card"
            style={{
              background: 'var(--bg-subtle)',
              borderRadius: 16,
              border: '1.5px solid var(--border-strong)',
              maxWidth: 920,
              width: '100%',
              maxHeight: '86vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 24px 60px rgba(15, 42, 36, 0.3)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '16px 20px', background: 'var(--brand-primary)', borderBottom: '2px solid var(--brand-gold)', color: 'var(--txt-on-dark)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div>
                <strong style={{ fontSize: 'var(--fs-md)', color: 'var(--txt-on-dark)' }}>
                  Isi Data Backup: {inspectData.fileName}
                </strong>
                {inspectData.meta?.createdAt && (
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)', marginTop: 2 }}>
                    Dibuat: {formatDate(inspectData.meta.createdAt)}
                  </div>
                )}
              </div>
              <button type="button" onClick={() => setInspectData(null)} className="ui-case-drawer-close" aria-label="Tutup">
                <X size={17} />
              </button>
            </div>
            <div style={{ padding: 14, borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: 6, flexWrap: 'wrap', background: 'var(--bg-subtle)' }}>
              {(inspectData.tables || []).map((t) => {
                const active = inspectTab === t.name;
                return (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => setInspectTab(t.name)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: 999,
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: `1.5px solid ${active ? 'var(--brand-primary)' : 'var(--border-strong)'}`,
                      background: active ? 'var(--brand-primary)' : 'var(--bg-card)',
                      color: active ? 'var(--txt-on-dark)' : 'var(--txt-secondary)',
                    }}
                  >
                    {t.name} ({t.count})
                  </button>
                );
              })}
            </div>
            <div style={{ padding: 16, overflowY: 'auto', flex: 1 }}>
              {(() => {
                const active = (inspectData.tables || []).find((t) => t.name === inspectTab);
                if (!active || active.sample.length === 0) {
                  return <div style={{ textAlign: 'center', padding: 28, color: 'var(--txt-muted)', fontSize: 'var(--fs-sm)' }}>Tidak ada data pada tabel ini.</div>;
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
                          margin: 0,
                          padding: 12,
                          borderRadius: 10,
                          background: 'var(--bg-card)',
                          border: '1px solid #DDD5C7',
                          fontSize: 'var(--fs-xs)',
                          overflowX: 'auto',
                          color: 'var(--txt-primary)',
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
        </div>,
        document.body
      )}
    </div>
  );
}
