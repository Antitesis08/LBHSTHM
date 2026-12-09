'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../lib/inputSanitizer';

export default function SendAuditReportForm() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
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
      const m = 'Ketentuan sistem: file laporan pengawasan wajib berformat PDF (.pdf).';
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
      router.refresh();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
      setTimeout(() => setMsg({ type: '', text: '' }), 5000);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Kirim File Cetakan Hasil Pengawasan</h2>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
        Judul Laporan Pengawasan
        <input
          value={title}
          onChange={(e) => setTitle(filterSafeTextInput(e.target.value, (m) => setMsg({ type: 'error', text: m })))}
          required
          placeholder="Misal: Laporan Hasil Audit Kepatuhan SOP Triwulan I 2026"
          style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
        />
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
        Catatan / Ringkasan Aduan & Temuan (Opsional)
        <textarea
          value={notes}
          onChange={(e) => setNotes(filterSafeTextInput(e.target.value, (m) => setMsg({ type: 'error', text: m })))}
          rows={3}
          placeholder="Ringkasan temuan pengawasan atau rekomendasi tindak lanjut."
          style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
        />
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
        File Cetakan Laporan (Wajib PDF)
        <input type="file" accept="application/pdf,.pdf" required onChange={(e) => setFile(e.target.files?.[0] || null)} />
      </label>
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: 13 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input type="checkbox" checked={sentToPembina} onChange={(e) => setSentToPembina(e.target.checked)} />
          Kirim ke Ketua Pembina (Ketua STHM)
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input type="checkbox" checked={sentToKepala} onChange={(e) => setSentToKepala(e.target.checked)} />
          Kirim ke Kepala LKBH STHM
        </label>
      </div>
      <button
        type="submit"
        disabled={loading}
        style={{ alignSelf: 'flex-start', padding: '10px 18px', borderRadius: 8, border: 'none', background: '#0f172a', color: '#fff', fontSize: 13, fontWeight: 700, cursor: loading ? 'wait' : 'pointer' }}
      >
        {loading ? 'Mengirim...' : 'Kirim File Laporan Pengawasan'}
      </button>
      {msg.text && (
        <div style={{ padding: '9px 12px', borderRadius: 8, fontSize: 12.5, fontWeight: 600, background: msg.type === 'error' ? '#fee2e2' : '#dcfce7', color: msg.type === 'error' ? '#991b1b' : '#166534', border: `1px solid ${msg.type === 'error' ? '#fecaca' : '#bbf7d0'}` }}>
          {msg.text}
        </div>
      )}
    </form>
  );
}
