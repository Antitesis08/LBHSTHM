'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, Trash2, CheckCircle2, FileText, CheckSquare, Square, Download } from 'lucide-react';
import { ROLE_LABELS } from '../../lib/roles';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../lib/fileLimits';
import FileActionButtons from './FileActionButtons';

export default function JadwalGelarKasusActions({
  hearingId,
  stage,
  role,
  loFileName,
  loFileUrl,
  invitedOfficials = [],
}) {
  const router = useRouter();
  const [pdfFile, setPdfFile] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => invitedOfficials.map((u) => u.id));
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const showMsg = (type, text) => {
    setMsg({ type, text });
    if (text) setTimeout(() => setMsg({ type: '', text: '' }), 5000);
  };

  const toggleRecipient = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allSelected = invitedOfficials.length > 0 && selectedIds.length === invitedOfficials.length;
  const toggleAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(invitedOfficials.map((u) => u.id));
  };

  const handleUploadLo = async (e) => {
    e.preventDefault();
    if (!pdfFile) {
      setMsg({ type: 'error', text: 'Pilih file PDF Legal Opinion yang sudah ditandatangani Ketua STHM.' });
      return;
    }
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.set('file', pdfFile);
      const res = await fetch(`/api/gelar-kasus/${hearingId}/legal-opinion`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah Legal Opinion.');
      showMsg('success', data.message);
      setPdfFile(null);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    if (selectedIds.length === 0) {
      setMsg({ type: 'error', text: 'Pilih minimal satu pejabat penerima sebaran Legal Opinion.' });
      return;
    }
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch(`/api/gelar-kasus/${hearingId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipientIds: selectedIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyelesaikan gelar kasus.');
      showMsg('success', data.message);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    const ok = window.confirm(
      'Yakin ingin menghapus jadwal Gelar Kasus ini? Jadwal akan ikut terhapus di seluruh halaman pejabat lainnya.'
    );
    if (!ok) return;

    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch(`/api/gelar-kasus/${hearingId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus jadwal.');
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
      setLoading(false);
    }
  };

  const normalizedLoUrl = loFileUrl
    ? loFileUrl.startsWith('/') || loFileUrl.startsWith('http')
      ? loFileUrl
      : `/${loFileUrl}`
    : '';

  return (
    <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
      {msg.text && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 600,
            background: msg.type === 'error' ? '#fee2e2' : '#dcfce7',
            color: msg.type === 'error' ? '#991b1b' : '#166534',
          }}
        >
          {msg.text}
        </div>
      )}

      {/* SEKRETARIS: Unggah PDF Legal Opinion (sudah ditandatangani Ketua STHM secara offline) → Kirim ke Kepala LKBH */}
      {role === 'SEKRETARIS' && stage !== 'GELAR_KASUS_SELESAI' && (
        <form
          onSubmit={handleUploadLo}
          style={{
            padding: 14,
            borderRadius: 10,
            background: '#f0f9ff',
            border: '1px solid #bae6fd',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 700, color: '#0369a1' }}>
            Kirim Legal Opinion (PDF Bertanda Tangan Ketua STHM) ke Kepala LKBH
          </div>
          <div style={{ fontSize: 12, color: '#0c4a6e', lineHeight: 1.5 }}>
            Setelah dokumen Legal Opinion hasil gelar kasus ditandatangani, <strong>maka Sekretaris mem-PDF-kan Legal Opinion (LO) yang ditandatangani tersebut dan mengunggah file PDF-nya</strong> (maks. {MAX_DOCUMENT_SIZE_MB} MB) di sini agar Kepala LKBH dapat melihat preview dan menyatakan Gelar Kasus selesai.
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a
              href="/templates/Template_Legal_Opinion_LKBH_STHM.docx"
              download
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 700, color: '#0369a1', background: '#fff', border: '1px solid #7dd3fc', borderRadius: 6, padding: '5px 10px', textDecoration: 'none' }}
            >
              <Download size={13} /> Unduh Template Legal Opinion (.docx)
            </a>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                if (f) {
                  const err = validateClientFileSize(f, { kind: 'document' });
                  if (err) {
                    setMsg({ type: 'error', text: err });
                    e.target.value = '';
                    setPdfFile(null);
                    return;
                  }
                }
                setMsg({ type: '', text: '' });
                setPdfFile(f);
              }}
              style={{ fontSize: 12 }}
            />
            <button
              type="submit"
              disabled={loading || !pdfFile}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 8,
                border: 'none',
                background: '#0369a1',
                color: '#fff',
                fontSize: 12,
                fontWeight: 700,
                cursor: loading || !pdfFile ? 'not-allowed' : 'pointer',
              }}
            >
              <UploadCloud size={14} /> {loading ? 'Mengirim...' : loFileUrl ? 'Perbarui & Kirim Ulang PDF ke Kepala LKBH' : 'Kirim PDF Legal Opinion ke Kepala LKBH'}
            </button>
          </div>
        </form>
      )}

      {/* KEPALA LKBH: Preview PDF Legal Opinion + Check/Uncheck Sebaran + Selesaikan Gelar Kasus */}
      {role === 'KEPALA_LKBH' && stage === 'GELAR_KASUS_LO_SENT' && normalizedLoUrl && (
        <div
          style={{
            padding: 16,
            borderRadius: 10,
            background: '#f8fafc',
            border: '1.5px solid #cbd5e1',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
              <FileText size={16} color="#1d4ed8" /> Preview Legal Opinion dari Sekretaris: {loFileName}
            </div>
            <FileActionButtons
              fileUrl={normalizedLoUrl}
              fileName={loFileName || 'Legal_Opinion.pdf'}
              previewLabel="Preview Layar Penuh"
              downloadLabel="Unduh PDF"
            />
          </div>

          <iframe
            src={normalizedLoUrl}
            title={`Preview ${loFileName}`}
            style={{ width: '100%', height: 360, border: '1px solid #cbd5e1', borderRadius: 8, background: '#fff' }}
          />

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
              <strong style={{ fontSize: 12, color: '#0f172a' }}>
                Sebarkan Legal Opinion ke Pejabat Peserta Gelar Kasus ({selectedIds.length} / {invitedOfficials.length})
              </strong>
              <button
                type="button"
                onClick={toggleAll}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1',
                  background: '#f8fafc', fontSize: 11, fontWeight: 700, cursor: 'pointer',
                }}
              >
                {allSelected ? <CheckSquare size={12} /> : <Square size={12} />}
                {allSelected ? 'Hapus Semua' : 'Pilih Semua'}
              </button>
            </div>
            <div style={{ maxHeight: 160, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
              {invitedOfficials.map((u) => {
                const checked = selectedIds.includes(u.id);
                return (
                  <label
                    key={u.id}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                      padding: '6px 8px', borderRadius: 6, cursor: 'pointer',
                      background: checked ? '#f0fdf4' : '#f8fafc',
                      border: '1px solid #e2e8f0', fontSize: 12,
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input type="checkbox" checked={checked} onChange={() => toggleRecipient(u.id)} />
                      <strong>{u.name}</strong>
                      <span style={{ color: '#64748b' }}>({u.email})</span>
                    </span>
                    <span style={{ fontSize: 10, fontWeight: 700, color: '#3730a3' }}>
                      {ROLE_LABELS[u.role] || u.role}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={loading || selectedIds.length === 0}
            onClick={handleComplete}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '11px 16px',
              borderRadius: 8,
              border: 'none',
              background: '#16a34a',
              color: '#fff',
              fontSize: 13,
              fontWeight: 700,
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            <CheckCircle2 size={16} /> {loading ? 'Menyelesaikan...' : `Selesaikan Gelar Kasus & Sebar Legal Opinion (${selectedIds.length} Pejabat)`}
          </button>
        </div>
      )}

      {/* KEPALA LKBH: Tombol Hapus hanya tampil jika Legal Opinion belum keluar */}
      {role === 'KEPALA_LKBH' && !loFileUrl && stage !== 'GELAR_KASUS_SELESAI' && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            disabled={loading}
            onClick={handleDelete}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 12px',
              borderRadius: 8,
              border: '1px solid #fecaca',
              background: '#fef2f2',
              color: '#b91c1c',
              fontSize: 12,
              fontWeight: 700,
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            <Trash2 size={14} /> Hapus Jadwal Gelar Kasus
          </button>
        </div>
      )}
    </div>
  );
}
