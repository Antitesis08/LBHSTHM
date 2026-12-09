'use client';

import { useState } from 'react';
import { Star, CheckCircle2 } from 'lucide-react';

export default function RatingClient({ initialCases }) {
  const [cases, setCases] = useState(initialCases || []);
  const [selectedCaseId, setSelectedCaseId] = useState(initialCases[0]?.id || '');
  const [stars, setStars] = useState(initialCases[0]?.rating || 5);
  const [comment, setComment] = useState(initialCases[0]?.comment || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const handleSelect = (id) => {
    setSelectedCaseId(id);
    const found = cases.find((c) => c.id === id);
    setStars(found?.rating || 5);
    setComment(found?.comment || '');
    setMsg('');
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedCaseId) return;
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/ratings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: selectedCaseId, rating: stars, comment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan penilaian.');
      setCases((prev) =>
        prev.map((c) =>
          c.id === selectedCaseId
            ? { ...c, rating: stars, comment, ratedAt: new Date().toISOString() }
            : c
        )
      );
      setMsg('Terima kasih! Penilaian kepuasan layanan Anda telah tersimpan.');
    } catch (err) {
      setMsg(`Gagal: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '16px 0 64px' }}>
      <div style={{ marginBottom: 20 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#15803d', background: '#f0fdf4', padding: '4px 10px', borderRadius: 6 }}>
          Evaluasi Mutu Pelayanan LKBH STHM
        </span>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: '6px 0 4px', fontFamily: 'Space Grotesk' }}>
          Rating Kepuasan Layanan Klien
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          Berikan penilaian dan masukan atas pelayanan bantuan hukum LKBH STHM untuk membantu kami meningkatkan kualitas layanan.
        </p>
      </div>

      {msg && (
        <div style={{ marginBottom: 16, padding: '10px 14px', borderRadius: 8, background: msg.startsWith('Gagal') ? '#fef2f2' : '#f0fdf4', color: msg.startsWith('Gagal') ? '#991b1b' : '#166534', border: '1px solid #cbd5e1', fontSize: 13 }}>
          {msg}
        </div>
      )}

      {cases.length === 0 ? (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 32, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
          Anda belum memiliki perkara yang dapat dinilai.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 18 }}>
          <form onSubmit={handleSubmit} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Pilih Perkara</label>
            <select
              value={selectedCaseId}
              onChange={(e) => handleSelect(e.target.value)}
              style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, background: '#fff', marginBottom: 16 }}
            >
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title} ({c.rating ? `Sudah Dinilai: ${c.rating}/5` : 'Belum Dinilai'})
                </option>
              ))}
            </select>

            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Tingkat Kepuasan</label>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStars(n)}
                  style={{
                    background: n <= stars ? '#fef3c7' : '#f8fafc',
                    border: `1px solid ${n <= stars ? '#f59e0b' : '#cbd5e1'}`,
                    borderRadius: 8,
                    padding: '8px 12px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontWeight: 700,
                    color: n <= stars ? '#b45309' : '#64748b',
                  }}
                >
                  <Star size={16} fill={n <= stars ? '#f59e0b' : 'none'} color={n <= stars ? '#f59e0b' : '#94a3b8'} />
                  {n}
                </button>
              ))}
            </div>

            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Ulasan / Saran Perbaikan (Opsional)</label>
            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tuliskan pengalaman, apresiasi, atau saran Anda terhadap pelayanan LKBH STHM..."
              style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box', marginBottom: 14 }}
            />

            <button type="submit" disabled={saving} className="button primary">
              {saving ? 'Menyimpan...' : 'Kirim Penilaian'}
            </button>
          </form>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700 }}>Riwayat Penilaian Anda</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {cases.map((c) => (
                <div key={c.id} style={{ padding: 12, borderRadius: 8, border: '1px solid #f1f5f9', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{c.code} — {c.title}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>Petugas: {c.petugasName}</div>
                    {c.comment && <div style={{ fontSize: 12.5, color: '#334155', marginTop: 4 }}>&ldquo;{c.comment}&rdquo;</div>}
                  </div>
                  {c.rating > 0 ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: '#dcfce7', color: '#166534' }}>
                      <CheckCircle2 size={14} /> {c.rating} / 5 Bintang
                    </span>
                  ) : (
                    <span style={{ fontSize: 11.5, color: '#94a3b8' }}>Belum dinilai</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
