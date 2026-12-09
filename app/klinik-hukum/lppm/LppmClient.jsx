'use client';

import { useState } from 'react';
import { ShieldCheck, FileText, Plus, CheckCircle2 } from 'lucide-react';
import InlineNotice from '../../../src/components/InlineNotice';

export default function LppmClient({ initialReports, archivedCases, canWrite, canSync }) {
  const [reports, setReports] = useState(initialReports || []);
  const [form, setForm] = useState({
    caseId: '',
    anonymizedCode: '',
    caseCategory: 'Hukum Perdata',
    researchSummary: '',
    policyBriefTitle: '',
    policyBriefDraft: '',
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const showMsg = (text) => {
    setMsg(text);
    if (text) setTimeout(() => setMsg(''), 5000);
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/klinik-hukum/lppm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan laporan LPPM.');
      setReports((prev) => [data.report, ...prev]);
      setForm({
        caseId: '',
        anonymizedCode: '',
        caseCategory: 'Hukum Perdata',
        researchSummary: '',
        policyBriefTitle: '',
        policyBriefDraft: '',
      });
      showMsg('Dossier anonim & draf Policy Brief LPPM berhasil disimpan.');
    } catch (err) {
      showMsg(`Gagal: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleSync(id) {
    try {
      const res = await fetch('/api/klinik-hukum/lppm', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, syncStatus: 'TERSINKRON' }),
      });
      const data = await res.json();
      if (res.ok) {
        setReports((prev) => prev.map((r) => (r.id === id ? data.report : r)));
      }
    } catch {
      // ignore
    }
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '16px 0 64px' }}>
      <div style={{ marginBottom: 20 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#0f766e', background: '#f0fdfa', padding: '4px 10px', borderRadius: 6 }}>
          SOP-KH-07 · Pengarsipan Dossier Anonim & Sinergi LPPM STHM
        </span>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: '6px 0 4px', fontFamily: 'Space Grotesk' }}>
          Anonimisasi Dossier Inkracht, Data Riset & Draf Policy Brief LPPM
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          Menjaga kerahasiaan identitas Klien (anonimisasi) untuk arsip perkara inkracht sekaligus menyinkronkan temuan lapangan ke LPPM STHM untuk riset strategis & rekomendasi kebijakan (policy brief).
        </p>
      </div>

      {canWrite && (
        <form onSubmit={handleSubmit} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, marginBottom: 22 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={16} /> Susun Anonimisasi Dossier & Draf Policy Brief
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginBottom: 10 }}>
            <select value={form.caseId} onChange={(e) => setForm({ ...form, caseId: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, background: '#fff' }}>
              <option value="">-- Pilih Perkara Inkracht / Selesai (Opsional) --</option>
              {archivedCases.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
            </select>
            <input placeholder="Kode Anonim (kosongkan untuk otomatis)" value={form.anonymizedCode} onChange={(e) => setForm({ ...form, anonymizedCode: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <select value={form.caseCategory} onChange={(e) => setForm({ ...form, caseCategory: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, background: '#fff' }}>
              <option value="Hukum Perdata">Hukum Perdata</option>
              <option value="Hukum Pidana">Hukum Pidana</option>
              <option value="Hukum Tata Usaha Negara (TUN)">Hukum Tata Usaha Negara (TUN)</option>
              <option value="Hukum Militer & Tata Usaha Militer">Hukum Militer & Tata Usaha Militer</option>
            </select>
          </div>
          <input required placeholder="Judul Draf Policy Brief / Kajian LPPM *" value={form.policyBriefTitle} onChange={(e) => setForm({ ...form, policyBriefTitle: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box', marginBottom: 10 }} />
          <textarea required rows={3} placeholder="Ringkasan Data Riset Anonim (pastikan seluruh nama/NIK/identitas klien telah disamarkan) *" value={form.researchSummary} onChange={(e) => setForm({ ...form, researchSummary: e.target.value })} style={{ width: '100%', padding: 10, borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box', marginBottom: 10 }} />
          <textarea required rows={4} placeholder="Isi Draf Policy Brief & Rekomendasi Kebijakan untuk LPPM STHM *" value={form.policyBriefDraft} onChange={(e) => setForm({ ...form, policyBriefDraft: e.target.value })} style={{ width: '100%', padding: 10, borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box', marginBottom: 10 }} />
          <button type="submit" disabled={saving} className="button primary">
            {saving ? 'Menyimpan...' : 'Simpan Dossier Anonim & Policy Brief'}
          </button>
          <InlineNotice notice={msg} />
        </form>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {reports.length === 0 ? (
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 32, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
            Belum ada dossier anonim / draf Policy Brief LPPM yang tercatat.
          </div>
        ) : (
          reports.map((r) => (
            <div key={r.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                <div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 5, background: '#f0fdfa', color: '#0f766e' }}>
                      {r.anonymizedCode}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 5, background: '#f1f5f9', color: '#334155' }}>
                      {r.caseCategory}
                    </span>
                  </div>
                  <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>{r.policyBriefTitle}</h4>
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: r.syncStatus === 'TERSINKRON' ? '#dcfce7' : '#fef3c7', color: r.syncStatus === 'TERSINKRON' ? '#166534' : '#92400e' }}>
                  {r.syncStatus === 'TERSINKRON' ? 'Tersinkron ke LPPM STHM' : 'Siap Sinkronisasi LPPM'}
                </span>
              </div>
              <div style={{ fontSize: 12.5, color: '#334155', marginBottom: 8 }}>
                <strong>Ringkasan Riset Anonim:</strong> {r.researchSummary}
              </div>
              <div style={{ fontSize: 12.5, color: '#475569', background: '#f8fafc', padding: 10, borderRadius: 8, whiteSpace: 'pre-wrap' }}>
                <strong>Draf Policy Brief:</strong>{'\n'}{r.policyBriefDraft}
              </div>
              {canSync && r.syncStatus !== 'TERSINKRON' && (
                <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => handleSync(r.id)} className="button primary" style={{ fontSize: 12, padding: '6px 12px' }}>
                    <CheckCircle2 size={14} style={{ marginRight: 5 }} /> Tandai Tersinkron ke LPPM STHM
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
