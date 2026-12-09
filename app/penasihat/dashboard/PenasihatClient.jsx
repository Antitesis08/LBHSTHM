'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, Eye, FileText, CheckCircle2 } from 'lucide-react';
import FileActionButtons from '../../../src/components/FileActionButtons';
import FilePreviewModal from '../../../src/components/FilePreviewModal';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';

export default function PenasihatClient({ initialOpinions = [] }) {
  const router = useRouter();
  const [opinions, setOpinions] = useState(initialOpinions);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [previewBlob, setPreviewBlob] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const openLocalPreview = () => {
    if (!file) return;
    if (previewBlob?.url) URL.revokeObjectURL(previewBlob.url);
    setPreviewBlob({ url: URL.createObjectURL(file), name: file.name });
  };

  const closeLocalPreview = () => {
    if (previewBlob?.url) URL.revokeObjectURL(previewBlob.url);
    setPreviewBlob(null);
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    if (!selected) {
      setFile(null);
      return;
    }
    const isPdf = selected.type === 'application/pdf' || selected.name?.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      const errMsg = 'Ketentuan sistem: dokumen Legal Opinion wajib berformat PDF (.pdf).';
      showValidationAlert(errMsg);
      setMsg({ type: 'error', text: errMsg });
      e.target.value = '';
      setFile(null);
      return;
    }
    setFile(selected);
    setMsg({ type: '', text: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const titleErr = validateSafeText(title, { label: 'Judul Legal Opinion', minLength: 5 });
    const notesErr = validateSafeText(notes, { label: 'Catatan saran pendapat hukum', minLength: 10, required: false });
    if (titleErr || notesErr) {
      const m = titleErr || notesErr;
      showValidationAlert(m);
      setMsg({ type: 'error', text: m });
      return;
    }
    if (!file) {
      const m = 'Dokumen PDF Legal Opinion wajib dipilih sebelum dikirim ke Ketua LKBH.';
      showValidationAlert(m);
      setMsg({ type: 'error', text: m });
      return;
    }

    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.set('title', title.trim());
      fd.set('notes', notes.trim());
      fd.set('file', file);

      const res = await fetch('/api/penasihat/opinions', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirimkan Legal Opinion.');

      setOpinions((prev) => [
        { ...data.opinion, createdAt: data.opinion.createdAt || new Date().toISOString() },
        ...prev,
      ]);
      setTitle('');
      setNotes('');
      setFile(null);
      setMsg({ type: 'success', text: 'Dokumen PDF Legal Opinion berhasil dikirim secara resmi kepada Ketua / Kepala LKBH STHM.' });
      router.refresh();
    } catch (err) {
      showValidationAlert(err.message);
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#0f766e', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Dewan Penasihat — LKBH Sekolah Tinggi Hukum Militer
        </span>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '4px 0 6px' }}>
          Pengiriman Legal Opinion & Saran Pendapat Hukum ke Ketua LKBH
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          Unggah dokumen <strong>PDF Legal Opinion</strong> sebagai saran pendapat hukum resmi kepada Ketua / Kepala LKBH STHM bilamana dibutuhkan.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        style={{
          background: '#fff',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          padding: 22,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
          <FileText size={18} color="#0f766e" /> Kirim Dokumen Legal Opinion (Wajib PDF) ke Ketua LKBH
        </div>

        {msg.text && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              background: msg.type === 'error' ? '#fee2e2' : '#dcfce7',
              border: `1px solid ${msg.type === 'error' ? '#f87171' : '#86efac'}`,
              color: msg.type === 'error' ? '#991b1b' : '#166534',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {msg.type === 'success' && <CheckCircle2 size={16} />}
            <span>{msg.text}</span>
          </div>
        )}

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
          Judul / Perihal Legal Opinion *
          <input
            value={title}
            onChange={(e) => setTitle(filterSafeTextInput(e.target.value, (m) => setMsg({ type: 'error', text: m })))}
            placeholder="Misal: Saran Pendapat Hukum Perkara Sengketa Pertanahan"
            style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
          />
          <span style={{ fontSize: 11, fontWeight: 500, color: title.trim().length < 5 ? '#dc2626' : '#16a34a' }}>
            Minimal 5 karakter ({title.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
          </span>
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
          Ringkasan Saran / Pengantar (Opsional)
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(filterSafeTextInput(e.target.value, (m) => setMsg({ type: 'error', text: m })))}
            placeholder="Ringkasan pokok pertimbangan hukum yang disampaikan kepada Ketua LKBH."
            style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
          />
        </label>

        <div style={{ padding: 14, borderRadius: 10, background: '#f8fafc', border: '1px dashed #cbd5e1' }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
            Dokumen Legal Opinion (Wajib PDF) *
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <input type="file" accept="application/pdf,.pdf" onChange={handleFileChange} style={{ fontSize: 13 }} />
            {file && (
              <button
                type="button"
                onClick={openLocalPreview}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: '1px solid #bfdbfe',
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Eye size={14} /> Preview PDF
              </button>
            )}
          </div>
          {file && (
            <div style={{ marginTop: 6, fontSize: 12, color: '#15803d', fontWeight: 600 }}>
              File dipilih: {file.name} ({(file.size / 1024).toFixed(1)} KB)
            </div>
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
            padding: '10px 18px',
            borderRadius: 8,
            border: 'none',
            background: '#0f766e',
            color: '#fff',
            fontSize: 13,
            fontWeight: 700,
            cursor: loading ? 'wait' : 'pointer',
          }}
        >
          <UploadCloud size={16} /> {loading ? 'Mengirim...' : 'Kirim Legal Opinion ke Ketua LKBH'}
        </button>
      </form>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontWeight: 700, fontSize: 15 }}>
          Riwayat Legal Opinion Terkirim ke Ketua LKBH ({opinions.length})
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#fafafa', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                <th style={{ padding: '10px 14px' }}>Judul & Ringkasan</th>
                <th style={{ padding: '10px 14px' }}>Tujuan</th>
                <th style={{ padding: '10px 14px' }}>Tanggal Kirim</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>Dokumen PDF</th>
              </tr>
            </thead>
            <tbody>
              {opinions.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ padding: 26, textAlign: 'center', color: '#64748b' }}>
                    Belum ada dokumen Legal Opinion yang dikirim ke Ketua LKBH.
                  </td>
                </tr>
              ) : (
                opinions.map((op) => (
                  <tr key={op.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{op.title}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{op.fileName}</div>
                      {op.notes && <div style={{ fontSize: 12, color: '#334155', marginTop: 4 }}>{op.notes}</div>}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ padding: '3px 9px', borderRadius: 999, background: '#fef3c7', color: '#92400e', fontSize: 11, fontWeight: 700 }}>
                        Ketua / Kepala LKBH STHM
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#64748b', fontSize: 12, whiteSpace: 'nowrap' }}>
                      {new Date(op.createdAt).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <FileActionButtons fileUrl={op.fileUrl} fileName={op.fileName} previewLabel="Preview" downloadLabel="Unduh" />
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
