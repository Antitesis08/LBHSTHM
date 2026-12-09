'use client';

import { useState } from 'react';
import { FileText, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import InlineNotice from '../../../src/components/InlineNotice';

const DRAFT_TYPES = [
  { value: 'RESUME_KASUS', label: 'Resume Kasus Awal (SOP-KH-03)' },
  { value: 'LEGAL_OPINION', label: 'Draf Legal Opinion (SOP-KH-04)' },
  { value: 'SOMASI', label: 'Draf Somasi (SOP-KH-04)' },
  { value: 'KONTRAK', label: 'Draf Kontrak / Perjanjian (SOP-KH-04)' },
  { value: 'MEDIASI', label: 'Materi Mediasi / Negosiasi (SOP-KH-04)' },
  { value: 'DOKUMEN_SIDANG', label: 'Draf Dokumen Sidang / Gugatan / Eksepsi / Pledoi (SOP-KH-05)' },
];

const STATUS_BADGE = {
  MENUNGGU_EVALUASI: { label: 'Menunggu Evaluasi Advokat', bg: '#fef3c7', color: '#92400e' },
  REVISI: { label: 'Perlu Revisi', bg: '#fee2e2', color: '#991b1b' },
  DISETUJUI: { label: 'Disetujui Pembimbing', bg: '#dcfce7', color: '#166534' },
};

export default function DraftingClient({ initialDrafts, cases, canEvaluate }) {
  const [drafts, setDrafts] = useState(initialDrafts || []);
  const [form, setForm] = useState({ caseId: '', draftType: 'LEGAL_OPINION', title: '', content: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const showMsg = (text) => {
    setMsg(text);
    if (text) setTimeout(() => setMsg(''), 5000);
  };
  const [evalTarget, setEvalTarget] = useState(null);
  const [evalStatus, setEvalStatus] = useState('DISETUJUI');
  const [evalNotes, setEvalNotes] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/klinik-hukum/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan draf.');
      setDrafts((prev) => [data.draft, ...prev]);
      setForm({ caseId: '', draftType: 'LEGAL_OPINION', title: '', content: '' });
      showMsg('Draf berhasil dikirim untuk evaluasi Advokat Pembimbing.');
    } catch (err) {
      showMsg(`Gagal: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleEvaluate(e) {
    e.preventDefault();
    if (!evalTarget) return;
    try {
      const res = await fetch('/api/klinik-hukum/drafts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: evalTarget.id, status: evalStatus, evaluationNotes: evalNotes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan evaluasi.');
      setDrafts((prev) => prev.map((d) => (d.id === evalTarget.id ? data.draft : d)));
      setEvalTarget(null);
      setEvalNotes('');
      showMsg('Lembar evaluasi draf berhasil disimpan.');
    } catch (err) {
      showMsg(`Gagal: ${err.message}`);
    }
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '16px 0 64px' }}>
      <div style={{ marginBottom: 20 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#7c3aed', background: '#f5f3ff', padding: '4px 10px', borderRadius: 6 }}>
          SOP-KH-03, SOP-KH-04 & SOP-KH-05 · Legal Research, Drafting & Evaluasi
        </span>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: '6px 0 4px', fontFamily: 'Space Grotesk' }}>
          Penyusunan Draf Hukum & Lembar Evaluasi Advokat Pembimbing
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          Ruang penyusunan Resume Kasus Awal, Draf Legal Opinion, Somasi, Kontrak, Materi Mediasi, hingga Draf Dokumen Persidangan di bawah supervisi dan koreksi Advokat Pembimbing.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, marginBottom: 22 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={16} /> Susun / Ajukan Draf Baru
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10, marginBottom: 10 }}>
          <select value={form.draftType} onChange={(e) => setForm({ ...form, draftType: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, background: '#fff' }}>
            {DRAFT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <select value={form.caseId} onChange={(e) => setForm({ ...form, caseId: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, background: '#fff' }}>
            <option value="">-- Kaitkan dengan Perkara (Opsional) --</option>
            {cases.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
          </select>
          <input required placeholder="Judul Draf *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
        </div>
        <textarea
          required
          rows={5}
          placeholder="Uraikan analisis fakta, dasar hukum, isu hukum, identifikasi conflict of interest, atau isi draf dokumen hukum..."
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          style={{ width: '100%', padding: 10, borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box', marginBottom: 10 }}
        />
        <button type="submit" disabled={saving} className="button primary">
          {saving ? 'Mengirim...' : 'Kirim Draf untuk Evaluasi'}
        </button>
        <InlineNotice notice={msg} />
      </form>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {drafts.length === 0 ? (
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 32, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
            Belum ada draf hukum yang diajukan.
          </div>
        ) : (
          drafts.map((d) => {
            const st = STATUS_BADGE[d.status] || STATUS_BADGE.MENUNGGU_EVALUASI;
            const typeLabel = DRAFT_TYPES.find((t) => t.value === d.draftType)?.label || d.draftType;
            return (
              <div key={d.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 5, background: '#f5f3ff', color: '#6d28d9' }}>{typeLabel}</span>
                      {d.case && <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 5, background: '#f1f5f9', color: '#334155' }}>{d.case.code}</span>}
                    </div>
                    <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>{d.title}</h4>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      Disusun oleh: <strong>{d.authorName}</strong> · {new Date(d.createdAt).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                    </div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: st.bg, color: st.color }}>
                    {st.label}
                  </span>
                </div>
                <p style={{ margin: '8px 0', fontSize: 13, color: '#334155', whiteSpace: 'pre-wrap', background: '#f8fafc', padding: 12, borderRadius: 8 }}>
                  {d.content}
                </p>
                {d.evaluationNotes && (
                  <div style={{ marginTop: 8, padding: 10, borderRadius: 8, background: '#eff6ff', border: '1px solid #bfdbfe', fontSize: 12.5, color: '#1e3a8a' }}>
                    <strong>Lembar Evaluasi ({d.evaluatorName || 'Advokat Pembimbing'}):</strong> {d.evaluationNotes}
                  </div>
                )}
                {canEvaluate && (
                  <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setEvalTarget(d);
                        setEvalStatus(d.status === 'REVISI' ? 'REVISI' : 'DISETUJUI');
                        setEvalNotes(d.evaluationNotes || '');
                      }}
                      className="button outline"
                      style={{ fontSize: 12, padding: '6px 12px' }}
                    >
                      Isi Lembar Evaluasi Advokat
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {evalTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 1000 }}>
          <form onSubmit={handleEvaluate} style={{ background: '#fff', borderRadius: 12, padding: 22, maxWidth: 520, width: '100%' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700 }}>Lembar Evaluasi Draf — {evalTarget.title}</h3>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Keputusan Evaluasi</label>
            <select value={evalStatus} onChange={(e) => setEvalStatus(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 7, border: '1px solid #cbd5e1', marginBottom: 12 }}>
              <option value="DISETUJUI">Disetujui Pembimbing</option>
              <option value="REVISI">Perlu Revisi</option>
            </select>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Catatan Koreksi & Masukan</label>
            <textarea rows={4} required value={evalNotes} onChange={(e) => setEvalNotes(e.target.value)} placeholder="Tuliskan catatan koreksi substansi hukum, format, atau rekomendasi..." style={{ width: '100%', padding: 8, borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box', marginBottom: 14 }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setEvalTarget(null)} className="button outline">Batal</button>
              <button type="submit" className="button primary">Simpan Evaluasi</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
