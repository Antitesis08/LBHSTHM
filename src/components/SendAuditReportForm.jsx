'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Send, UploadCloud, CheckCircle2, Trash2 } from 'lucide-react';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../lib/inputSanitizer';

export default function SendAuditReportForm() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [sentToPembina, setSentToPembina] = useState(true);
  const [sentToKepala, setSentToKepala] = useState(true);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  async function handleSubmit(e) {
    e.preventDefault();
    const titleErr = validateSafeText(title, { label: 'Judul laporan pengawasan', minLength: 5 });
    const notesErr = validateSafeText(notes, { label: 'Catatan laporan pengawasan', minLength: 10, required: false });
    if (titleErr || notesErr) {
      const m = titleErr || notesErr;
      showValidationAlert(m);
      setMsg({ type: 'error', text: m });
      return;
    }
    if (!file) {
      const m = 'File cetakan laporan wajib dipilih.';
      showValidationAlert(m);
      setMsg({ type: 'error', text: m });
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      const m = 'File laporan pengawasan wajib berformat PDF (.pdf).';
      showValidationAlert(m);
      setMsg({ type: 'error', text: m });
      return;
    }
    setLoading(true);
    setMsg({ type: '', text: '' });

    try {
      const fd = new FormData();
      fd.set('title', title);
      fd.set('notes', notes);
      fd.set('sentToPembina', String(sentToPembina));
      fd.set('sentToKepala', String(sentToKepala));
      fd.set('file', file);

      const res = await fetch('/api/audit/reports', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim laporan.');

      setMsg({ type: 'success', text: 'Laporan hasil pengawasan berhasil dikirim ke penerima terpilih.' });
      setTimeout(() => setMsg({ type: '', text: '' }), 5000);
      setTitle('');
      setNotes('');
      setFile(null);
      setFileKey((k) => k + 1);
      router.refresh();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
      setTimeout(() => setMsg({ type: '', text: '' }), 5000);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="ui-card ui-card-accent-forest" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 style={{ margin: 0, fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--txt-primary)' }}>
          Kirim File Cetakan Hasil Pengawasan
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>
          Lampirkan laporan PDF resmi dan pilih pimpinan tujuan pengiriman.
        </p>
      </div>

      {msg.text && (
        <div
          style={{
            padding: '11px 14px',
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

      <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
        Judul Laporan Pengawasan
        <input
          value={title}
          onChange={(e) => setTitle(filterSafeTextInput(e.target.value, (m) => setMsg({ type: 'error', text: m })))}
          required
          placeholder="Misal: Laporan Hasil Audit Kepatuhan SOP Triwulan II 2026"
          style={{ padding: '11px 14px', borderRadius: 10, border: '1.5px solid var(--card-border)', fontSize: 'var(--fs-base)' }}
        />
      </label>

      <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
        Catatan / Ringkasan Temuan (Opsional)
        <textarea
          value={notes}
          onChange={(e) => setNotes(filterSafeTextInput(e.target.value, (m) => setMsg({ type: 'error', text: m })))}
          rows={3}
          placeholder="Ringkasan temuan pengawasan atau rekomendasi tindak lanjut..."
          style={{ padding: '11px 14px', borderRadius: 10, border: '1.5px solid var(--card-border)', fontSize: 'var(--fs-base)', lineHeight: 1.55 }}
        />
      </label>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
          File Cetakan Laporan (Wajib PDF)
        </span>
        {file ? (
          <div className="cust-file-chip">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <CheckCircle2 size={18} color="var(--txt-info)" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-info)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {file.name}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setFileKey((k) => k + 1);
              }}
              aria-label="Hapus file laporan"
              style={{ background: 'none', border: 'none', color: 'var(--txt-danger)', cursor: 'pointer', padding: 4 }}
            >
              <Trash2 size={15} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="cust-dropzone-btn"
            onClick={() => document.getElementById('pengawas-report-pdf')?.click()}
          >
            <span className="cust-dropzone-icon"><UploadCloud size={18} /></span>
            <span>Pilih File Laporan Pengawasan (PDF)</span>
          </button>
        )}
        <input
          id="pengawas-report-pdf"
          key={fileKey}
          type="file"
          accept="application/pdf,.pdf"
          required
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          style={{ display: 'none' }}
        />
      </div>

      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: 'var(--fs-sm)', fontWeight: 500, color: 'var(--txt-secondary)' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input type="checkbox" checked={sentToPembina} onChange={(e) => setSentToPembina(e.target.checked)} style={{ accentColor: 'var(--forest-deep)', width: 16, height: 16 }} />
          Kirim ke Ketua Pembina (Ketua STHM)
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input type="checkbox" checked={sentToKepala} onChange={(e) => setSentToKepala(e.target.checked)} style={{ accentColor: 'var(--forest-deep)', width: 16, height: 16 }} />
          Kirim ke Kepala LKBH STHM
        </label>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="cust-primary-cta"
        style={{ alignSelf: 'flex-start', cursor: loading ? 'wait' : 'pointer' }}
      >
        <Send size={15} /> {loading ? 'Mengirim...' : 'Kirim File Laporan Pengawasan'}
      </button>
    </form>
  );
}
