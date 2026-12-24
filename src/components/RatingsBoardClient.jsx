'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Star, Trash2, ShieldCheck } from 'lucide-react';
import PageBreadcrumbs from './PageBreadcrumbs';
import { showToast } from './GlobalToast';

export default function RatingsBoardClient({
  ratings: initialRatings = [],
  canDelete = false,
  homeHref = '/admin/dashboard',
  homeLabel = 'Dashboard',
}) {
  const router = useRouter();
  const [ratings, setRatings] = useState(initialRatings);
  const [deletingId, setDeletingId] = useState(null);

  const count = ratings.length;
  const avg = count > 0 ? ratings.reduce((acc, r) => acc + r.rating, 0) / count : 0;

  const handleDelete = async (id) => {
    if (!canDelete) return;
    const confirmed = window.confirm('Apakah Anda yakin ingin menghapus rating klien ini?');
    if (!confirmed) return;

    setDeletingId(id);
    try {
      const res = await fetch(`/api/ratings/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus rating.');
      setRatings((prev) => prev.filter((r) => r.id !== id));
      showToast(data.message || 'Rating berhasil dihapus.', 'success');
      router.refresh();
    } catch (err) {
      showToast(err.message || 'Terjadi kesalahan saat menghapus rating.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px 80px' }}>
      <PageBreadcrumbs
        items={[
          { label: homeLabel, href: homeHref },
          { label: 'Rating Kepuasan Klien' },
        ]}
        backHref={homeHref}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
            Evaluasi mutu pelayanan bantuan hukum
          </span>
          <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, color: 'var(--ink)', margin: '6px 0 6px', letterSpacing: '-0.02em' }}>
            Rating &amp; Testimoni Kepuasan Klien
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
            {canDelete
              ? 'Super Admin dapat memantau seluruh rating kepuasan klien yang masuk dan menghapus data rating apabila diperlukan.'
              : 'Daftar penilaian dan testimoni kepuasan klien atas layanan LKBH STHM.'}
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: '#fdfbf3',
            border: '1px solid #ead9a2',
            borderRadius: 12,
            padding: '12px 16px',
          }}
        >
          <Star size={24} strokeWidth={1.75} color="var(--gold)" fill="var(--gold)" />
          <div>
            <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 22, fontWeight: 600, color: 'var(--ink)', lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
              {count > 0 ? avg.toFixed(2) : '—'} / 5.0
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>{count} rating masuk</div>
          </div>
        </div>
      </div>

      {!canDelete && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12.5, color: '#475569', marginBottom: 18 }}>
          <ShieldCheck size={16} color="#0369a1" />
          <span>Mode tampilan saja: Anda dapat melihat seluruh rating klien yang masuk. Hak penghapusan rating hanya dimiliki oleh Super Admin.</span>
        </div>
      )}

      {ratings.length === 0 ? (
        <div style={{ background: '#fff', border: '1px dashed #cbd5e1', borderRadius: 12, padding: 40, textAlign: 'center', color: '#64748b', fontSize: 14 }}>
          Belum ada rating kepuasan klien yang masuk.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 14 }}>
          {ratings.map((r) => (
            <div
              key={r.id}
              style={{
                background: '#fff',
                border: '1px solid #e2e8f0',
                borderRadius: 12,
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>{r.clientName}</div>
                  <div style={{ fontSize: 11.5, color: '#64748b' }}>
                    <strong>{r.caseCode}</strong> — {r.caseTitle}
                  </div>
                </div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    color: '#b45309',
                    fontSize: 12.5,
                    fontWeight: 800,
                  }}
                >
                  <Star size={13} fill="#fbbf24" color="#d97706" /> {r.rating}/5
                </span>
              </div>

              <p style={{ margin: '4px 0', fontSize: 13, color: '#334155', lineHeight: 1.55, fontStyle: r.comment ? 'normal' : 'italic' }}>
                {r.comment || 'Klien tidak menuliskan komentar tambahan.'}
              </p>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
                <span style={{ fontSize: 11, color: '#94a3b8' }}>
                  {new Date(r.createdAt).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                </span>
                {canDelete && (
                  <button
                    type="button"
                    disabled={deletingId === r.id}
                    onClick={() => handleDelete(r.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '5px 10px',
                      borderRadius: 6,
                      border: '1px solid #fecaca',
                      background: '#fef2f2',
                      color: '#b91c1c',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: deletingId === r.id ? 'wait' : 'pointer',
                    }}
                  >
                    <Trash2 size={13} /> {deletingId === r.id ? 'Menghapus...' : 'Hapus Rating'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
