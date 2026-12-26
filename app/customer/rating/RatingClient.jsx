'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Star, CheckCircle2, MessageSquareHeart } from 'lucide-react';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import { showToast } from '../../../src/components/GlobalToast';

const RATING_SCALE = [
  { value: 1, label: 'Sangat Kurang' },
  { value: 2, label: 'Kurang' },
  { value: 3, label: 'Cukup' },
  { value: 4, label: 'Puas' },
  { value: 5, label: 'Sangat Puas' },
];

export default function RatingClient({ initialCases }) {
  const shouldReduceMotion = useReducedMotion();
  const [cases, setCases] = useState(initialCases || []);
  const unratedCases = cases.filter((c) => !c.rating);
  const [selectedCaseId, setSelectedCaseId] = useState(unratedCases[0]?.id || '');
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSelect = (id) => {
    setSelectedCaseId(id);
    setStars(5);
    setComment('');
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const targetId = selectedCaseId || unratedCases[0]?.id;
    if (!targetId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/ratings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: targetId, rating: stars, comment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan penilaian.');

      const updated = cases.map((c) =>
        c.id === targetId
          ? { ...c, rating: stars, comment, ratedAt: new Date().toISOString() }
          : c
      );
      setCases(updated);
      const nextUnrated = updated.find((c) => !c.rating);
      setSelectedCaseId(nextUnrated?.id || '');
      setStars(5);
      setComment('');
      showToast('Terima kasih! Penilaian kepuasan layanan Anda telah tersimpan.', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan penilaian.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="cust-page" style={{ maxWidth: 920, paddingBottom: 48 }}>
      <div>
        <PageBreadcrumbs
          items={[
            { label: 'Kasus Saya', href: '/customer/dashboard' },
            { label: 'Rating Kepuasan' },
          ]}
          backHref="/customer/dashboard"
        />

        <div className="cust-header-row" style={{ marginTop: 8 }}>
          <div>
            <p className="cust-eyebrow">Evaluasi Layanan</p>
            <h1 className="cust-title">Rating Kepuasan Layanan</h1>
            <p className="cust-subtitle">
              Masukan Anda membantu LKBH STHM meningkatkan kualitas pendampingan hukum.
            </p>
          </div>
        </div>
      </div>

      {cases.length === 0 ? (
        <div
          className="ui-card"
          style={{
            padding: '48px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div className="cust-kpi-icon" style={{ width: 48, height: 48 }}>
            <MessageSquareHeart size={22} />
          </div>
          <h2 style={{ margin: '4px 0 0', fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--txt-primary)' }}>
            Belum Ada Perkara yang Selesai
          </h2>
          <p style={{ margin: 0, fontSize: 'var(--fs-base)', color: 'var(--txt-muted)', maxWidth: 420, lineHeight: 1.6 }}>
            Penilaian dapat diberikan setelah seluruh tahapan perkara Anda dinyatakan selesai oleh LKBH STHM.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Form hanya tampil jika masih ada perkara selesai yang belum dinilai */}
          {unratedCases.length > 0 && (
            <form onSubmit={handleSubmit} className="ui-card ui-card-accent-gold">
              <h2 style={{ margin: '0 0 18px', fontSize: 'var(--fs-lg)', fontWeight: 600, fontFamily: 'Poppins, sans-serif', color: 'var(--txt-primary)' }}>
                Beri Penilaian Perkara Selesai
              </h2>

              <label style={{ display: 'block', fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', marginBottom: 6 }}>
                Pilih Perkara
              </label>
              <select
                value={selectedCaseId || unratedCases[0]?.id || ''}
                onChange={(e) => handleSelect(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 14px',
                  borderRadius: 10,
                  border: '1.5px solid var(--card-border)',
                  fontSize: 'var(--fs-base)',
                  background: '#fff',
                  color: 'var(--txt-primary)',
                  marginBottom: 20,
                }}
              >
                {unratedCases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>

              <label style={{ display: 'block', fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', marginBottom: 10 }}>
                Seberapa puas Anda dengan layanan kami?
              </label>
              <div className="cust-star-grid">
                {RATING_SCALE.map((item) => {
                  const isFilled = item.value <= stars;
                  const isSelected = item.value === stars;
                  return (
                    <motion.button
                      key={item.value}
                      type="button"
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                      onClick={() => setStars(item.value)}
                      className={`cust-star-btn ${isSelected ? 'is-selected' : ''}`}
                      aria-pressed={isSelected}
                    >
                      <Star
                        size={22}
                        fill={isFilled ? '#D8A93A' : 'none'}
                        color={isFilled ? '#B4831D' : '#9E907F'}
                      />
                      <span style={{ fontSize: 'var(--fs-md)', fontWeight: 700, fontFamily: 'Poppins, sans-serif', color: 'var(--txt-primary)' }}>
                        {item.value}
                      </span>
                      <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: isSelected ? 'var(--forest-deep)' : 'var(--muted)', textAlign: 'center' }}>
                        {item.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <label style={{ display: 'block', fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', marginBottom: 6 }}>
                Ulasan atau Saran (Opsional)
              </label>
              <textarea
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Ceritakan pengalaman atau saran Anda untuk peningkatan layanan LKBH STHM..."
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: 10,
                  border: '1.5px solid var(--card-border)',
                  fontSize: 'var(--fs-base)',
                  lineHeight: 1.6,
                  boxSizing: 'border-box',
                  marginBottom: 18,
                  background: '#fff',
                  color: 'var(--txt-primary)',
                }}
              />

              <button type="submit" disabled={saving} className="cust-primary-cta" style={{ cursor: saving ? 'wait' : 'pointer' }}>
                {saving ? 'Menyimpan...' : 'Kirim Penilaian'}
              </button>
            </form>
          )}

          <div className="ui-card">
            <h3 style={{ margin: '0 0 16px', fontSize: 'var(--fs-md)', fontWeight: 600, fontFamily: 'Poppins, sans-serif', color: 'var(--txt-primary)' }}>
              Riwayat Penilaian Anda
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {cases.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: '16px 18px',
                    borderRadius: 12,
                    border: '1.5px solid var(--line)',
                    background: 'var(--surface-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 14,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ minWidth: 0, flex: '1 1 260px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)' }}>{c.code}</span>
                      <span style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)' }}>{c.title}</span>
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>Petugas: {c.petugasName}</div>
                    {c.comment && (
                      <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', margin: '8px 0 0', lineHeight: 1.5 }}>
                        &ldquo;{c.comment}&rdquo;
                      </p>
                    )}
                  </div>
                  {c.rating > 0 ? (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        padding: '6px 12px',
                        borderRadius: 999,
                        background: '#ECFDF3',
                        color: 'var(--txt-success)',
                        border: '1px solid #A7D7B8',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <CheckCircle2 size={14} /> {c.rating} / 5 Bintang
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        padding: '5px 10px',
                        borderRadius: 999,
                        background: '#FDF8EC',
                        color: 'var(--txt-warning)',
                        border: '1px solid #D8C28A',
                      }}
                    >
                      Menunggu Penilaian
                    </span>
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
