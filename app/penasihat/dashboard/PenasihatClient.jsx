'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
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
} from 'lucide-react';
import FileActionButtons from '../../../src/components/FileActionButtons';
import FilePreviewModal from '../../../src/components/FilePreviewModal';
import UploadFileNameInput from '../../../src/components/UploadFileNameInput';
import { splitFileName, renameFileObject } from '../../../lib/fileNameHelper';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../../lib/fileLimits';

export default function PenasihatClient({ initialOpinions = [], recipients = [] }) {
  const router = useRouter();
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
      setFile(null);
      setFileBaseName('');
      setFileExt('.pdf');
      setFileKey((k) => k + 1);
      setMsg({ type: 'success', text: data.message });
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
          Dewan Penasihat · LKBH Sekolah Tinggi Hukum Militer
        </span>
        <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, color: 'var(--ink)', margin: '6px 0 6px', letterSpacing: '-0.02em' }}>
          Masukan, Nasihat &amp; Pemantauan LKBH STHM
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)', lineHeight: 1.6 }}>
          Akses pemantauan kinerja LKBH STHM serta penyampaian masukan dan nasihat kepada pejabat maupun petugas LKBH.
        </p>
      </div>

      {/* Pintasan Pemantauan seperti Dewan Pengawas */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <Link href="/pengawas/dashboard" className="ui-card-interactive" style={{ textDecoration: 'none', background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: 16, color: 'var(--ink)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 15, color: 'var(--olive-deep)', marginBottom: 4 }}>
            <ShieldCheck size={18} strokeWidth={1.75} color="var(--olive)" /> Audit Pengawasan
          </div>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>Pantau statistik penanganan perkara, keuangan, dan kepatuhan.</div>
        </Link>
        <Link href="/pengawas/kepatuhan" className="ui-card-interactive" style={{ textDecoration: 'none', background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: 16, color: 'var(--ink)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 15, color: 'var(--olive-deep)', marginBottom: 4 }}>
            <ClipboardList size={18} strokeWidth={1.75} color="var(--olive)" /> Kepatuhan SOP
          </div>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>Periksa kesesuaian tahapan administrasi dan SOP setiap perkara.</div>
        </Link>
        <Link href="/arsip-dossier" className="ui-card-interactive" style={{ textDecoration: 'none', background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: 16, color: 'var(--ink)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 15, color: 'var(--olive-deep)', marginBottom: 4 }}>
            <Archive size={18} strokeWidth={1.75} color="var(--olive)" /> Arsip Dossier
          </div>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>Tinjau dan unduh arsip Dossier perkara yang telah selesai.</div>
        </Link>
      </div>

      {/* Formulir Kirim Masukan & Nasihat */}
      <form
        onSubmit={handleSubmit}
        noValidate
        style={{
          background: '#fff',
          border: '1.5px solid #cbd5e1',
          borderRadius: 12,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
          <MessageSquarePlus size={20} color="#0f766e" /> Kirim Masukan &amp; Nasihat ke Pejabat / Petugas LKBH
        </div>

        {msg.text && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              background: msg.type === 'error' ? '#fee2e2' : '#dcfce7',
              border: `1px solid ${msg.type === 'error' ? '#f87171' : '#86efac'}`,
              color: msg.type === 'error' ? '#991b1b' : '#166534',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {msg.type === 'success' && <CheckCircle2 size={17} />}
            <span>{msg.text}</span>
          </div>
        )}

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14.5, fontWeight: 700, color: '#0f172a' }}>
          Judul / Perihal Masukan &amp; Nasihat
          <span style={{ fontSize: 12.5, fontWeight: 500, color: '#64748b' }}>
            Contoh: <strong>Masukan Penanganan Perkara &amp; Evaluasi Prosedur</strong>
          </span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul atau perihal masukan"
            style={{ padding: '11px 14px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 14.5 }}
          />
        </label>

        {/* Pilih Penerima (Semua Role LKBH kecuali Klien & Ketua STHM) */}
        <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 10, padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <strong style={{ fontSize: 14.5, color: '#0f172a' }}>
              Penerima Masukan &amp; Nasihat ({selectedIds.length} / {recipients.length} dipilih — seluruh peran internal kecuali Klien &amp; Ketua STHM)
            </strong>
            <button
              type="button"
              onClick={toggleAll}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '6px 12px', borderRadius: 6, border: '1px solid #cbd5e1',
                background: '#fff', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', color: '#0f172a',
              }}
            >
              {allSelected ? <CheckSquare size={15} /> : <Square size={15} />}
              {allSelected ? 'Hapus Semua' : 'Pilih Semua Pejabat/Petugas'}
            </button>
          </div>

          {/* Pintasan Pilih Per Jabatan */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            {availableRoles.map((r) => {
              const roleIds = recipients.filter((u) => u.role === r.role).map((u) => u.id);
              const allIn = roleIds.length > 0 && roleIds.every((id) => selectedIds.includes(id));
              return (
                <button
                  key={r.role}
                  type="button"
                  onClick={() => toggleRoleGroup(r.role)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 999,
                    border: `1.5px solid ${allIn ? '#0f766e' : '#cbd5e1'}`,
                    background: allIn ? '#f0fdfa' : '#fff',
                    color: allIn ? '#0f766e' : '#334155',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {allIn ? '✓ ' : '+ '} {r.label}
                </button>
              );
            })}
          </div>

          <div style={{ marginBottom: 10 }}>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13.5, background: '#fff' }}
            >
              <option value="ALL">Tampilkan Semua Peran ({recipients.length})</option>
              {availableRoles.map((r) => (
                <option key={r.role} value={r.role}>
                  Filter: {r.label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ maxHeight: 230, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 8 }}>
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
                    borderRadius: 8,
                    border: `1.5px solid ${checked ? '#16a34a' : '#e2e8f0'}`,
                    background: checked ? '#f0fdf4' : '#fff',
                    cursor: 'pointer',
                    fontSize: 14,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleUser(u.id)}
                    style={{ width: 17, height: 17 }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{u.name}</div>
                    <div style={{ fontSize: 12, color: '#0369a1', fontWeight: 600 }}>{u.roleLabel}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14.5, fontWeight: 700, color: '#0f172a' }}>
          Isi Masukan &amp; Nasihat Hukum
          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Tuliskan masukan, arahan, atau nasihat hukum untuk pejabat/petugas yang dipilih..."
            style={{ padding: 12, borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 14.5, lineHeight: 1.5 }}
          />
        </label>

        <div style={{ padding: 16, borderRadius: 10, background: '#f8fafc', border: '1px dashed #cbd5e1', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
            Lampiran Dokumen PDF Pendukung / Legal Opinion (Opsional, maks. {MAX_DOCUMENT_SIZE_MB} MB)
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <input key={fileKey} type="file" accept="application/pdf,.pdf" onChange={handleFileChange} style={{ fontSize: 14 }} />
            {file && (
              <button
                type="button"
                onClick={openLocalPreview}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 14px',
                  borderRadius: 6,
                  border: '1px solid #bfdbfe',
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Eye size={15} /> Preview PDF
              </button>
            )}
          </div>
          {file && (
            <UploadFileNameInput
              baseName={fileBaseName}
              ext={fileExt}
              disabled={loading}
              onChange={setFileBaseName}
              label="Nama File sebelum diunggah"
            />
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            alignSelf: 'flex-start',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 20px',
            borderRadius: 8,
            border: 'none',
            background: '#0f766e',
            color: '#fff',
            fontSize: 15,
            fontWeight: 700,
            cursor: loading ? 'wait' : 'pointer',
          }}
        >
          <Send size={17} /> {loading ? 'Mengirim...' : `Kirim Masukan & Nasihat (${selectedIds.length} Penerima)`}
        </button>
      </form>

      {/* Riwayat Masukan & Nasihat Terkirim */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: 16 }}>
          Riwayat Masukan &amp; Nasihat Terkirim ({opinions.length})
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: '#fafafa', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                <th style={{ padding: '12px 14px' }}>Perihal &amp; Isi Masukan</th>
                <th style={{ padding: '12px 14px' }}>Penerima</th>
                <th style={{ padding: '12px 14px' }}>Tanggal Kirim</th>
                <th style={{ padding: '12px 14px', textAlign: 'right' }}>Lampiran PDF</th>
              </tr>
            </thead>
            <tbody>
              {opinions.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ padding: 28, textAlign: 'center', color: '#64748b' }}>
                    Belum ada masukan atau nasihat yang dikirimkan.
                  </td>
                </tr>
              ) : (
                opinions.map((op) => (
                  <tr key={op.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{op.title}</div>
                      {op.notes && <div style={{ fontSize: 13.5, color: '#334155', marginTop: 4, whiteSpace: 'pre-wrap' }}>{op.notes}</div>}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {(op.targetedRecipients || []).length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {op.targetedRecipients.map((tr) => (
                            <span
                              key={tr.id}
                              style={{ padding: '3px 8px', borderRadius: 999, background: '#f0fdfa', border: '1px solid #99f6e4', color: '#0f766e', fontSize: 12, fontWeight: 700 }}
                            >
                              {tr.name} — {tr.roleLabel}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span style={{ padding: '3px 9px', borderRadius: 999, background: '#fef3c7', color: '#92400e', fontSize: 12, fontWeight: 700 }}>
                          Ketua / Kepala LKBH STHM
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px', color: '#64748b', fontSize: 13, whiteSpace: 'nowrap' }}>
                      {new Date(op.createdAt).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      {op.fileUrl ? (
                        <FileActionButtons
                          fileUrl={op.fileUrl}
                          fileName={op.fileName || 'Lampiran_Penasihat.pdf'}
                          previewLabel="Preview"
                          downloadLabel="Unduh"
                        />
                      ) : (
                        <span style={{ fontSize: 12.5, color: '#94a3b8' }}>Tanpa PDF</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <FilePreviewModal
        open={Boolean(previewBlob)}
        onClose={closeLocalPreview}
        fileUrl={previewBlob?.url}
        fileName={previewBlob?.name || 'Legal_Opinion.pdf'}
      />
    </div>
  );
}
