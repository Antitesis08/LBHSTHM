'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Send,
  Eye,
  MessageSquarePlus,
  CheckCircle2,
  CheckSquare,
  Square,
  ShieldCheck,
  Archive,
  ClipboardList,
  History,
  UploadCloud,
  Trash2,
  FileText,
  ArrowUpRight,
} from 'lucide-react';
import FileActionButtons from '../../../src/components/FileActionButtons';
import FilePreviewModal from '../../../src/components/FilePreviewModal';
import UploadFileNameInput from '../../../src/components/UploadFileNameInput';
import { splitFileName, renameFileObject } from '../../../lib/fileNameHelper';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../../lib/fileLimits';

export default function PenasihatClient({ initialOpinions = [], recipients = [] }) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState('COMPOSE');
  const [opinions, setOpinions] = useState(initialOpinions);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [file, setFile] = useState(null);
  const [fileBaseName, setFileBaseName] = useState('');
  const [fileExt, setFileExt] = useState('.pdf');
  const [fileKey, setFileKey] = useState(0);
  const [previewBlob, setPreviewBlob] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const availableRoles = useMemo(() => {
    const map = new Map();
    recipients.forEach((r) => {
      if (!map.has(r.role)) map.set(r.role, r.roleLabel || r.role);
    });
    return Array.from(map.entries()).map(([role, label]) => ({ role, label }));
  }, [recipients]);

  const filteredRecipients = useMemo(() => {
    if (roleFilter === 'ALL') return recipients;
    return recipients.filter((r) => r.role === roleFilter);
  }, [recipients, roleFilter]);

  const toggleUser = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleRoleGroup = (role) => {
    const roleIds = recipients.filter((r) => r.role === role).map((r) => r.id);
    const allInRoleSelected = roleIds.length > 0 && roleIds.every((id) => selectedIds.includes(id));
    if (allInRoleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !roleIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...roleIds])]);
    }
  };

  const allSelected = recipients.length > 0 && selectedIds.length === recipients.length;
  const toggleAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(recipients.map((r) => r.id));
  };

  const openLocalPreview = () => {
    if (!file) return;
    if (previewBlob?.url) URL.revokeObjectURL(previewBlob.url);
    setPreviewBlob({ url: URL.createObjectURL(file), name: `${fileBaseName || file.name}` });
  };

  const closeLocalPreview = () => {
    if (previewBlob?.url) URL.revokeObjectURL(previewBlob.url);
    setPreviewBlob(null);
  };

  const clearSelectedFile = () => {
    setFile(null);
    setFileBaseName('');
    setFileExt('.pdf');
    setFileKey((k) => k + 1);
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    if (!selected) {
      setFile(null);
      setFileBaseName('');
      setFileExt('.pdf');
      return;
    }
    const isPdf = selected.type === 'application/pdf' || selected.name?.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setMsg({ type: 'error', text: 'Lampiran dokumen wajib berformat PDF (.pdf).' });
      e.target.value = '';
      setFile(null);
      return;
    }
    const sizeErr = validateClientFileSize(selected, { kind: 'document' });
    if (sizeErr) {
      setMsg({ type: 'error', text: sizeErr });
      e.target.value = '';
      setFile(null);
      return;
    }
    const parts = splitFileName(selected.name, '.pdf');
    setFile(selected);
    setFileBaseName(parts.baseName);
    setFileExt(parts.ext || '.pdf');
    setMsg({ type: '', text: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (title.trim().length < 4) {
      setMsg({ type: 'error', text: 'Judul / perihal masukan minimal 4 karakter.' });
      return;
    }
    if (!file && notes.trim().length < 10) {
      setMsg({ type: 'error', text: 'Isi masukan & nasihat minimal 10 karakter (atau lampirkan dokumen PDF).' });
      return;
    }
    if (selectedIds.length === 0) {
      setMsg({ type: 'error', text: 'Pilih minimal satu penerima masukan & nasihat.' });
      return;
    }

    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.set('title', title.trim());
      fd.set('notes', notes.trim());
      fd.set('targetUserIds', JSON.stringify(selectedIds));
      if (file) {
        fd.set('file', renameFileObject(file, fileBaseName));
      }

      const res = await fetch('/api/penasihat/opinions', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim masukan & nasihat.');

      const targetedList = recipients
        .filter((r) => selectedIds.includes(r.id))
        .map((r) => ({ id: r.id, name: r.name, role: r.role, roleLabel: r.roleLabel }));

      setOpinions((prev) => [
        {
          ...data.opinion,
          targetedRecipients: targetedList,
          createdAt: data.opinion.createdAt || new Date().toISOString(),
        },
        ...prev,
      ]);
      setTitle('');
      setNotes('');
      setSelectedIds([]);
      clearSelectedFile();
      setMsg({ type: 'success', text: data.message });
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const shortcuts = [
    {
      href: '/pengawas/dashboard',
      title: 'Audit Pengawasan',
      desc: 'Pantau statistik penanganan perkara, keuangan, dan kepatuhan.',
      icon: ShieldCheck,
    },
    {
      href: '/pengawas/kepatuhan',
      title: 'Kepatuhan SOP',
      desc: 'Periksa kesesuaian tahapan administrasi dan SOP setiap perkara.',
      icon: ClipboardList,
    },
    {
      href: '/arsip-dossier',
      title: 'Arsip Dossier',
      desc: 'Tinjau dan unduh arsip Dossier perkara yang telah selesai.',
      icon: Archive,
    },
  ];

  return (
    <div className="cust-page">
      {/* Header Bar */}
      <div className="cust-header-row">
        <div>
          <p className="cust-eyebrow">Dewan Penasihat · LKBH Sekolah Tinggi Hukum Militer</p>
          <h1 className="cust-title">Masukan, Nasihat &amp; Pemantauan</h1>
          <p className="cust-subtitle">
            Sampaikan arahan strategis serta dokumen Legal Opinion kepada pejabat maupun petugas LKBH STHM.
          </p>
        </div>
        <span className="cust-case-code" style={{ fontSize: 'var(--fs-sm)' }}>
          {opinions.length} Masukan Terkirim
        </span>
      </div>

      {/* 3 Compact Shortcut Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="ui-card ui-card-interactive-lift"
              style={{
                padding: '16px 18px',
                textDecoration: 'none',
                color: 'var(--txt-primary)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                borderLeft: '3.5px solid var(--forest-deep)',
              }}
            >
              <span className="cust-kpi-icon" style={{ width: 38, height: 38 }}>
                <Icon size={18} strokeWidth={1.8} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <strong style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)' }}>{item.title}</strong>
                  <ArrowUpRight size={15} color="var(--muted)" />
                </div>
                <p style={{ margin: '3px 0 0', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.45 }}>
                  {item.desc}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Sliding Pill Tabs (Forest Cream) */}
      <div className="cust-tabs-bar" style={{ marginBottom: 0, alignSelf: 'flex-start' }} role="tablist" aria-label="Tab Dewan Penasihat">
        {[
          { key: 'COMPOSE', label: 'Kirim Masukan & Nasihat', icon: MessageSquarePlus },
          { key: 'HISTORY', label: `Riwayat Terkirim (${opinions.length})`, icon: History },
        ].map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`cust-tab-btn${active ? ' is-active' : ''}`}
            >
              {active && (
                <motion.span
                  layoutId="penasihat-active-tab"
                  className="cust-tab-pill-bg"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 32 }
                  }
                />
              )}
              <tab.icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 2-Column Compose Form */}
      {activeTab === 'COMPOSE' && (
        <form onSubmit={handleSubmit} noValidate className="ui-card" style={{ padding: 24 }}>
          {msg.text && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 10,
                marginBottom: 18,
                fontSize: 'var(--fs-sm)',
                fontWeight: 600,
                background: msg.type === 'error' ? 'var(--status-danger-bg)' : 'var(--status-success-bg)',
                border: `1.5px solid ${msg.type === 'error' ? 'var(--status-danger-border)' : 'var(--status-success-border)'}`,
                color: msg.type === 'error' ? 'var(--txt-danger)' : 'var(--txt-success)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              {msg.type === 'success' && <CheckCircle2 size={17} />}
              <span>{msg.text}</span>
            </div>
          )}

          <div className="ui-penasihat-form-grid">
            {/* Left Column: Title, Notes, PDF Attachment */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label htmlFor="penasihat-title" style={{ display: 'block', fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', marginBottom: 4 }}>
                  Judul / Perihal Masukan &amp; Nasihat <span style={{ color: 'var(--txt-danger)' }}>*</span>
                </label>
                <span style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginBottom: 6 }}>
                  Contoh: <strong>Masukan Penanganan Perkara &amp; Evaluasi Prosedur</strong>
                </span>
                <input
                  id="penasihat-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Tuliskan judul atau perihal masukan"
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: 10,
                    border: '1.5px solid var(--card-border)',
                    fontSize: 'var(--fs-base)',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label htmlFor="penasihat-notes" style={{ display: 'block', fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', marginBottom: 6 }}>
                  Isi Masukan &amp; Nasihat Hukum
                </label>
                <textarea
                  id="penasihat-notes"
                  rows={5}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tuliskan masukan, arahan, atau nasihat hukum untuk pejabat/petugas yang dipilih..."
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: '1.5px solid var(--card-border)',
                    fontSize: 'var(--fs-base)',
                    lineHeight: 1.6,
                    resize: 'vertical',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* PDF Dropzone */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                  Lampiran Dokumen PDF (Opsional · Maks. {MAX_DOCUMENT_SIZE_MB} MB)
                </span>
                {file ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="cust-file-chip">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <CheckCircle2 size={18} color="var(--txt-info)" style={{ flexShrink: 0 }} />
                        <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-info)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {file.name}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <button type="button" onClick={openLocalPreview} className="ui-preview-btn" style={{ padding: '5px 10px' }}>
                          <Eye size={13} /> Preview
                        </button>
                        <button type="button" onClick={clearSelectedFile} aria-label="Hapus lampiran" style={{ background: 'none', border: 'none', color: 'var(--txt-danger)', cursor: 'pointer', padding: 4 }}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                    <UploadFileNameInput
                      baseName={fileBaseName}
                      ext={fileExt}
                      disabled={loading}
                      onChange={setFileBaseName}
                      label="Nama File sebelum diunggah"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="cust-dropzone-btn"
                    onClick={() => document.getElementById('penasihat-pdf-input')?.click()}
                  >
                    <span className="cust-dropzone-icon">
                      <UploadCloud size={18} />
                    </span>
                    <span>Pilih Lampiran Dokumen PDF</span>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 400, color: 'var(--txt-muted)' }}>
                      Format .pdf · Maks. {MAX_DOCUMENT_SIZE_MB} MB
                    </span>
                  </button>
                )}
                <input
                  id="penasihat-pdf-input"
                  key={fileKey}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
              </div>

              <div style={{ paddingTop: 4 }}>
                <button
                  type="submit"
                  disabled={loading}
                  className="cust-primary-cta"
                  style={{ cursor: loading ? 'wait' : 'pointer' }}
                >
                  <Send size={16} /> {loading ? 'Mengirim...' : `Kirim Masukan (${selectedIds.length} Penerima)`}
                </button>
              </div>
            </div>

            {/* Right Column: Recipient Picker */}
            <aside
              style={{
                background: 'var(--surface-subtle)',
                border: '1.5px solid var(--card-border)',
                borderRadius: 12,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <strong style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)', display: 'block' }}>
                    Penerima Masukan &amp; Nasihat
                  </strong>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontVariantNumeric: 'tabular-nums' }}>
                    {selectedIds.length} dari {recipients.length} pejabat/petugas dipilih
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggleAll}
                  className="ui-filter-toggle"
                  style={{ height: 34, padding: '0 10px', fontSize: 'var(--fs-xs)' }}
                >
                  {allSelected ? <CheckSquare size={14} /> : <Square size={14} />}
                  {allSelected ? 'Hapus Semua' : 'Pilih Semua'}
                </button>
              </div>

              {/* Quick Select by Role */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {availableRoles.map((r) => {
                  const roleIds = recipients.filter((u) => u.role === r.role).map((u) => u.id);
                  const allIn = roleIds.length > 0 && roleIds.every((id) => selectedIds.includes(id));
                  return (
                    <button
                      key={r.role}
                      type="button"
                      onClick={() => toggleRoleGroup(r.role)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 999,
                        border: `1px solid ${allIn ? 'var(--forest-deep)' : 'var(--card-border)'}`,
                        background: allIn ? 'var(--forest-deep)' : 'var(--paper)',
                        color: allIn ? 'var(--cream-text)' : 'var(--ink-secondary)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {allIn ? '✓ ' : '+ '} {r.label}
                    </button>
                  );
                })}
              </div>

              <select
                aria-label="Filter peran penerima"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="ui-filter-select"
                style={{ width: '100%', maxWidth: '100%' }}
              >
                <option value="ALL">Tampilkan Semua Peran ({recipients.length})</option>
                {availableRoles.map((r) => (
                  <option key={r.role} value={r.role}>
                    Filter: {r.label}
                  </option>
                ))}
              </select>

              <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, paddingRight: 2 }}>
                {filteredRecipients.map((u) => {
                  const checked = selectedIds.includes(u.id);
                  return (
                    <label
                      key={u.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '9px 12px',
                        borderRadius: 9,
                        border: `1.5px solid ${checked ? 'var(--status-success-border)' : 'var(--line)'}`,
                        background: checked ? 'var(--status-success-bg)' : 'var(--paper)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleUser(u.id)}
                        style={{ width: 16, height: 16, accentColor: 'var(--forest-deep)' }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>{u.name}</div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-brand)', fontWeight: 500 }}>{u.roleLabel}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </aside>
          </div>
        </form>
      )}

      {/* TAB 2: Numbered History Table */}
      {activeTab === 'HISTORY' && (
        <div className="ui-table-card">
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                  <th style={{ minWidth: 280 }}>Perihal &amp; Isi Masukan</th>
                  <th style={{ minWidth: 220 }}>Penerima</th>
                  <th style={{ minWidth: 160 }}>Tanggal Kirim</th>
                  <th style={{ textAlign: 'center', minWidth: 165 }}>Lampiran PDF</th>
                </tr>
              </thead>
              <tbody>
                {opinions.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
                      <FileText size={26} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
                      Belum ada masukan atau nasihat yang dikirimkan.
                    </td>
                  </tr>
                ) : (
                  opinions.map((op, idx) => (
                    <tr key={op.id}>
                      <td className="ui-table-num">{idx + 1}</td>
                      <td style={{ maxWidth: 420 }}>
                        <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-base)' }}>{op.title}</div>
                        {op.notes && (
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', marginTop: 4, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                            {op.notes}
                          </div>
                        )}
                      </td>
                      <td>
                        {(op.targetedRecipients || []).length > 0 ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                            {op.targetedRecipients.map((tr) => (
                              <span
                                key={tr.id}
                                style={{
                                  padding: '3px 9px',
                                  borderRadius: 6,
                                  background: 'var(--bg-tint-green)',
                                  border: '1px solid var(--border-brand)',
                                  color: 'var(--txt-primary)',
                                  fontSize: 'var(--fs-xs)',
                                  fontWeight: 600,
                                }}
                              >
                                {tr.name} · {tr.roleLabel}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: 6,
                              background: 'var(--status-warning-bg)',
                              border: '1px solid var(--status-warning-border)',
                              color: 'var(--txt-warning)',
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 600,
                            }}
                          >
                            Ketua / Kepala LKBH STHM
                          </span>
                        )}
                      </td>
                      <td style={{ color: 'var(--txt-muted)', fontSize: 'var(--fs-xs)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                        {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
                          new Date(op.createdAt)
                        )}
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        {op.fileUrl ? (
                          <FileActionButtons
                            fileUrl={op.fileUrl}
                            fileName={op.fileName || 'Lampiran_Penasihat.pdf'}
                            previewLabel="Preview"
                            downloadLabel="Unduh"
                            variant="green"
                          />
                        ) : (
                          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>Tanpa PDF</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <FilePreviewModal
        open={Boolean(previewBlob)}
        onClose={closeLocalPreview}
        fileUrl={previewBlob?.url}
        fileName={previewBlob?.name || 'Legal_Opinion.pdf'}
      />
    </div>
  );
}
