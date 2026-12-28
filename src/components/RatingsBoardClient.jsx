'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Star, Trash2, Search, RotateCcw, MessageSquareQuote, Briefcase } from 'lucide-react';
import PageBreadcrumbs from './PageBreadcrumbs';
import { showToast } from './GlobalToast';

const STAR_BAR_COLORS = {
  5: '#15803D',
  4: '#3D705B',
  3: '#C59A3B',
  2: '#D97706',
  1: '#991B1B',
};

function renderStars(score, size = 16) {
  const rounded = Math.round(score);
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }} aria-label={`${score} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          fill={n <= rounded ? '#D8A93A' : 'none'}
          color={n <= rounded ? '#C08E1E' : '#CFC4B2'}
          strokeWidth={1.8}
        />
      ))}
    </span>
  );
}

export default function RatingsBoardClient({
  ratings: initialRatings = [],
  canDelete = false,
  homeHref = '/admin/dashboard',
  homeLabel = 'Dashboard',
}) {
  const router = useRouter();
  const [ratings, setRatings] = useState(initialRatings);
  const [deletingId, setDeletingId] = useState(null);
  const [search, setSearch] = useState('');
  const [starFilter, setStarFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('NEWEST');

  const count = ratings.length;
  const avg = count > 0 ? ratings.reduce((acc, r) => acc + r.rating, 0) / count : 0;

  const distribution = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    ratings.forEach((r) => {
      const k = Math.min(5, Math.max(1, Math.round(r.rating || 0)));
      counts[k] += 1;
    });
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      total: counts[star],
      pct: count > 0 ? Math.round((counts[star] / count) * 100) : 0,
    }));
  }, [ratings, count]);

  const filteredRatings = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = ratings.filter((r) => {
      if (starFilter !== 'ALL' && Number(r.rating) !== Number(starFilter)) return false;
      if (!q) return true;
      return (
        (r.clientName || '').toLowerCase().includes(q) ||
        (r.caseCode || '').toLowerCase().includes(q) ||
        (r.caseTitle || '').toLowerCase().includes(q) ||
        (r.consultantName || '').toLowerCase().includes(q) ||
        (r.comment || '').toLowerCase().includes(q)
      );
    });

    if (sortBy === 'HIGHEST') {
      return [...list].sort((a, b) => b.rating - a.rating || new Date(b.createdAt) - new Date(a.createdAt));
    }
    if (sortBy === 'LOWEST') {
      return [...list].sort((a, b) => a.rating - b.rating || new Date(b.createdAt) - new Date(a.createdAt));
    }
    return [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [ratings, search, starFilter, sortBy]);

  const hasActiveFilters = search.trim().length > 0 || starFilter !== 'ALL' || sortBy !== 'NEWEST';

  const resetFilters = () => {
    setSearch('');
    setStarFilter('ALL');
    setSortBy('NEWEST');
  };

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
    <div className="cust-page">
      <div>
        <PageBreadcrumbs
          items={[
            { label: homeLabel, href: homeHref },
            { label: 'Rating Kepuasan Klien' },
          ]}
          backHref={homeHref}
        />

        <div className="cust-header-row" style={{ marginTop: 8 }}>
          <div>
            <p className="cust-eyebrow">Evaluasi Mutu Pelayanan · LKBH STHM</p>
            <h1 className="cust-title">Rating &amp; Ulasan Klien</h1>
            <p className="cust-subtitle">
              {canDelete
                ? 'Pantau indeks kepuasan pemohon bantuan hukum dan kelola ulasan yang masuk.'
                : 'Ringkasan indeks kepuasan serta testimoni pemohon atas pendampingan hukum LKBH STHM.'}
            </p>
          </div>
          <span className="cust-case-code" style={{ fontSize: 'var(--fs-sm)' }}>
            {count} Ulasan Terverifikasi
          </span>
        </div>
      </div>

      {/* 3-Column Unified Summary Card (Inspired by Reference, Forest Cream + Warm Cream) */}
      <section className="ui-card" style={{ padding: '22px 26px' }}>
        <div className="ui-rating-summary">
          {/* Col 1: Total Penilaian */}
          <div className="ui-rating-col">
            <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-secondary)' }}>
              Total Penilaian
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: 'var(--fs-2xl)',
                  fontWeight: 700,
                  color: 'var(--txt-primary)',
                  lineHeight: 1.1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {count}
              </span>
              <span
                style={{
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 600,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: 'var(--bg-tint-green)',
                  color: 'var(--txt-primary)',
                  border: '1px solid #9CC5AE',
                }}
              >
                Pro Bono
              </span>
            </div>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
              Penilaian dari perkara selesai
            </span>
          </div>

          {/* Col 2: Rata-rata Kepuasan */}
          <div className="ui-rating-col">
            <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-secondary)' }}>
              Rata-rata Kepuasan
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: 'var(--fs-2xl)',
                  fontWeight: 700,
                  color: 'var(--txt-primary)',
                  lineHeight: 1.1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {count > 0 ? avg.toFixed(1) : '0.0'}
              </span>
              {renderStars(avg, 18)}
            </div>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
              Skala 1.0 hingga 5.0 bintang
            </span>
          </div>

          {/* Col 3: Clickable 5 -> 1 Distribution Bars */}
          <div className="ui-rating-col" style={{ gap: 4 }}>
            {distribution.map((row) => {
              const isSelected = starFilter === String(row.star);
              return (
                <button
                  key={row.star}
                  type="button"
                  onClick={() => setStarFilter((prev) => (prev === String(row.star) ? 'ALL' : String(row.star)))}
                  className={`ui-rating-bar-btn${isSelected ? ' is-active' : ''}`}
                  title={`Filter ulasan ${row.star} bintang`}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)', fontVariantNumeric: 'tabular-nums' }}>
                    <Star size={12} fill="#D8A93A" color="#C08E1E" /> {row.star}
                  </span>
                  <span className="ui-rating-track">
                    <span
                      className="ui-rating-fill"
                      style={{
                        width: `${row.pct}%`,
                        background: STAR_BAR_COLORS[row.star],
                        minWidth: row.total > 0 ? 8 : 0,
                      }}
                    />
                  </span>
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-secondary)', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {row.total}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Filter Toolbar + 2-Column Editorial Review Feed */}
      <section className="ui-card" style={{ padding: 20 }}>
        <div className="ui-filter-bar">
          <div className="ui-filter-search">
            <Search
              size={16}
              color="var(--muted)"
              style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama pemohon, kode perkara, petugas, atau isi ulasan..."
              aria-label="Cari ulasan klien"
            />
          </div>

          <select
            aria-label="Filter bintang"
            value={starFilter}
            onChange={(e) => setStarFilter(e.target.value)}
            className="ui-filter-select"
          >
            <option value="ALL">Semua Bintang ({count})</option>
            {[5, 4, 3, 2, 1].map((s) => (
              <option key={s} value={String(s)}>
                {s} Bintang
              </option>
            ))}
          </select>

          <select
            aria-label="Urutkan ulasan"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="ui-filter-select"
          >
            <option value="NEWEST">Terbaru</option>
            <option value="HIGHEST">Rating Tertinggi</option>
            <option value="LOWEST">Rating Terendah</option>
          </select>

          {hasActiveFilters && (
            <button type="button" onClick={resetFilters} className="ui-filter-toggle">
              <RotateCcw size={14} /> Reset
            </button>
          )}
        </div>

        <div className="ui-table-card">
          {filteredRatings.length === 0 ? (
            <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
              <MessageSquareQuote size={28} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
              <div style={{ fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                {ratings.length === 0
                  ? 'Belum ada rating kepuasan klien yang masuk.'
                  : 'Tidak ada ulasan yang sesuai dengan filter.'}
              </div>
              {hasActiveFilters && (
                <button type="button" onClick={resetFilters} className="ui-filter-toggle" style={{ marginTop: 12 }}>
                  <RotateCcw size={13} /> Tampilkan Semua Ulasan
                </button>
              )}
            </div>
          ) : (
            <div>
              {filteredRatings.map((r) => {
                const initials = (r.clientName || 'K')
                  .split(' ')
                  .filter(Boolean)
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <article key={r.id} className="ui-review-row">
                    {/* Left Column: Client Identity & Case Metadata */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 11,
                          background: 'var(--forest-deep)',
                          color: 'var(--txt-on-dark)',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: 'var(--fs-base)',
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {initials}
                      </div>

                      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)', lineHeight: 1.3 }}>
                          {r.clientName}
                        </div>
                        <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px', alignSelf: 'flex-start' }}>
                          {r.caseCode}
                        </span>
                        {r.consultantName && r.consultantName !== '-' && (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                            <Briefcase size={12} style={{ flexShrink: 0 }} />
                            <span>{r.consultantName}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Column: Stars + Date + Case Title + Comment */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          {renderStars(r.rating, 16)}
                          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)', fontVariantNumeric: 'tabular-nums' }}>
                            {r.rating}.0
                          </span>
                          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontVariantNumeric: 'tabular-nums' }}>
                            · {new Date(r.createdAt).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                          </span>
                        </div>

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
                              borderRadius: 7,
                              border: '1px solid var(--status-danger-border)',
                              background: 'var(--status-danger-bg)',
                              color: 'var(--txt-danger)',
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 600,
                              cursor: deletingId === r.id ? 'wait' : 'pointer',
                            }}
                          >
                            <Trash2 size={13} /> {deletingId === r.id ? 'Menghapus...' : 'Hapus'}
                          </button>
                        )}
                      </div>

                      <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)', lineHeight: 1.4 }}>
                        {r.caseTitle}
                      </div>

                      <p
                        style={{
                          margin: 0,
                          fontSize: 'var(--fs-sm)',
                          color: r.comment ? 'var(--ink-secondary)' : 'var(--muted)',
                          lineHeight: 1.65,
                          fontStyle: r.comment ? 'normal' : 'italic',
                        }}
                      >
                        {r.comment || 'Pemohon tidak menuliskan ulasan tambahan.'}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
