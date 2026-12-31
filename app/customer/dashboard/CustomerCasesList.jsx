'use client';

import { Fragment, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Eye,
  FilePlus2,
  FolderOpen,
  RotateCcw,
  Search,
  Star,
} from 'lucide-react';
import CaseStepper from '../../../src/components/CaseStepper';

function statusBadge(status, hasRating = false) {
  if (status === 'SELESAI' && hasRating) {
    return { label: 'Selesai ✓', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' };
  }
  const map = {
    DIAJUKAN: { label: 'Diajukan', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' },
    DIVERIFIKASI: { label: 'Diverifikasi', bg: 'var(--status-info-bg)', color: 'var(--txt-info)', border: 'var(--status-info-border)' },
    DITUGASKAN: { label: 'Petugas Ditunjuk', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' },
    PROSES: { label: 'Sedang Diproses', bg: 'var(--status-info-bg)', color: 'var(--txt-info)', border: 'var(--status-info-border)' },
    MENUNGGU_DOKUMEN: { label: 'Perlu Revisi Berkas', bg: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: 'var(--status-danger-border)' },
    MENUNGGU_VERIFIKASI_SEKRETARIS: { label: 'Verifikasi Akhir', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' },
    SELESAI: { label: 'Selesai · Isi Rating', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--brand-gold)' },
    DITOLAK: { label: 'Ditolak', bg: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: 'var(--status-danger-border)' },
  };
  return map[status] || { label: status, bg: 'var(--bg-subtle)', color: 'var(--txt-primary)', border: 'var(--border-strong)' };
}

function isActionNeeded(c) {
  return c.status === 'MENUNGGU_DOKUMEN' || (c.status === 'SELESAI' && !c.hasRating);
}

export default function CustomerCasesList({ cases = [] }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [onlyAction, setOnlyAction] = useState(false);

  const actionCount = useMemo(() => cases.filter(isActionNeeded).length, [cases]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (onlyAction && !isActionNeeded(c)) return false;
      if (statusFilter === 'ACTIVE' && ['SELESAI', 'DITOLAK', 'MENUNGGU_DOKUMEN'].includes(c.status)) return false;
      if (statusFilter === 'ACTION' && !isActionNeeded(c)) return false;
      if (statusFilter === 'COMPLETED' && c.status !== 'SELESAI') return false;
      if (statusFilter === 'REJECTED' && c.status !== 'DITOLAK') return false;
      if (q) {
        const hay = [c.code, c.title, c.consultant?.name, statusBadge(c.status, c.hasRating).label]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cases, search, statusFilter, onlyAction]);

  return (
    <section className="ui-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h2 style={{ margin: 0, fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
            Daftar Perkara &amp; Progres Tahapan ({filteredCases.length}{filteredCases.length !== cases.length ? ` dari ${cases.length}` : ''})
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
            Pantau langsung progres 7 tahap pada setiap perkara, atau klik Detail untuk melihat berkas, jadwal sidang, dan diskusi petugas.
          </p>
        </div>
      </div>

      {/* Standard 1-Row Filter Bar */}
      {cases.length > 0 && (
        <div className="ui-filter-bar" style={{ marginBottom: 0 }}>
          <div className="ui-filter-search">
            <Search
              size={16}
              color="var(--txt-muted)"
              style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode perkara, judul permohonan, atau nama petugas..."
            />
          </div>

          <select
            className="ui-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">Semua Status ({cases.length})</option>
            <option value="ACTIVE">Sedang Diproses</option>
            <option value="ACTION">Perlu Tindak Lanjut ({actionCount})</option>
            <option value="COMPLETED">Perkara Selesai</option>
            {cases.some((c) => c.status === 'DITOLAK') && <option value="REJECTED">Ditolak</option>}
          </select>

          <button
            type="button"
            className={`ui-filter-toggle${onlyAction ? ' is-active' : ''}`}
            onClick={() => setOnlyAction((v) => !v)}
          >
            <span className="ui-btn-action-dot" aria-hidden="true" />
            <span>Perlu Aksi ({actionCount})</span>
          </button>

          {(search || statusFilter !== 'ALL' || onlyAction) && (
            <button
              type="button"
              className="ui-filter-toggle"
              onClick={() => {
                setSearch('');
                setStatusFilter('ALL');
                setOnlyAction(false);
              }}
            >
              <RotateCcw size={14} /> Reset
            </button>
          )}
        </div>
      )}

      {/* Empty States Rendered Outside Table (Zero Horizontal Clipping on Mobile) */}
      {cases.length === 0 ? (
        <div className="ui-table-card" style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
          <FolderOpen size={28} style={{ display: 'block', margin: '0 auto 10px', opacity: 0.55 }} />
          <div style={{ fontWeight: 600, color: 'var(--txt-primary)', marginBottom: 6, fontSize: 'var(--fs-base)' }}>
            Belum ada permohonan bantuan hukum
          </div>
          <div style={{ fontSize: 'var(--fs-xs)', marginBottom: 16, lineHeight: 1.55, maxWidth: 420, marginInline: 'auto' }}>
            Ajukan permohonan baru untuk mendapatkan pendampingan pro bono dari LKBH STHM.
          </div>
          <Link href="/customer/pengajuan" className="btn-primary">
            <FilePlus2 size={15} /> Ajukan Bantuan Hukum
          </Link>
        </div>
      ) : filteredCases.length === 0 ? (
        <div className="ui-table-card" style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--txt-muted)', fontSize: 'var(--fs-sm)' }}>
          Tidak ada perkara yang cocok dengan filter pencarian Anda.
        </div>
      ) : (
        <div className="ui-table-card">
          {/* Desktop Table (> 640px) */}
          <div className="ui-table-wrap ui-desktop-table-wrap">
            <table className="ui-table ui-table-no-zebra">
              <thead>
                <tr>
                  <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                  <th style={{ minWidth: 270 }}>Kode &amp; Judul Perkara</th>
                  <th style={{ minWidth: 190 }}>Petugas Pendamping</th>
                  <th style={{ minWidth: 165, textAlign: 'center' }}>Status</th>
                  <th style={{ minWidth: 170, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredCases.map((c, idx) => {
                  const badge = statusBadge(c.status, c.hasRating);
                  const needsAction = isActionNeeded(c);
                  const needsRating = c.status === 'SELESAI' && !c.hasRating;
                  return (
                    <Fragment key={c.id}>
                      {/* Main Case Row (No column spans both rows cleanly) */}
                      <tr style={{ backgroundColor: 'var(--bg-card)' }}>
                        <td
                          rowSpan={2}
                          className="ui-table-num"
                          style={{
                            verticalAlign: 'top',
                            paddingTop: 18,
                            background: 'var(--bg-card)',
                            borderBottom: 'none',
                            borderRight: '1px solid var(--line)',
                          }}
                        >
                          {idx + 1}
                        </td>
                        <td style={{ borderBottom: 'none', paddingTop: 16, paddingBottom: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginBottom: 4 }}>
                            <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px' }}>
                              {c.code}
                            </span>
                            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                              {c.createdLabel}
                            </span>
                          </div>
                          <div style={{ fontWeight: 700, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)', lineHeight: 1.4 }}>
                            {c.title}
                          </div>
                        </td>
                        <td style={{ borderBottom: 'none', paddingTop: 16, paddingBottom: 10 }}>
                          {c.consultant ? (
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>
                                {c.consultant.name}
                              </div>
                              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                                {c.consultant.type === 'ADVOKAT' ? 'Advokat' : 'Pengacara Publik'}
                              </div>
                            </div>
                          ) : (
                            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                              Menunggu penugasan petugas
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center', verticalAlign: 'middle', borderBottom: 'none', paddingTop: 16, paddingBottom: 10 }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 700,
                              padding: '4px 10px',
                              borderRadius: 999,
                              background: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center', verticalAlign: 'middle', borderBottom: 'none', paddingTop: 16, paddingBottom: 10 }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <Link
                              href={`/customer/kasus/${c.id}`}
                              className="ui-table-detail-btn"
                              style={{ textDecoration: 'none' }}
                            >
                              <Eye size={14} />
                              <span>Detail</span>
                              {needsAction && <span className="ui-btn-action-dot" aria-label="Perlu Tindak Lanjut" />}
                            </Link>
                            {needsRating && (
                              <Link
                                href="/customer/rating"
                                className="ui-download-btn"
                                style={{
                                  minHeight: 34,
                                  background: 'var(--status-warning-bg)',
                                  color: 'var(--txt-warning)',
                                  borderColor: 'var(--brand-gold)',
                                }}
                              >
                                <Star size={13} /> Rating
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Wrapped Timeline Card Sub-Row starting from Column 2 (colSpan=4) */}
                      <tr style={{ backgroundColor: 'var(--bg-card)' }}>
                        <td
                          colSpan={4}
                          style={{
                            padding: '4px 18px 16px',
                            background: 'var(--bg-card)',
                            borderTop: 'none',
                            borderBottom: 'none',
                            borderRight: 'none',
                          }}
                        >
                          <div
                            style={{
                              background: 'var(--bg-subtle)',
                              border: '1.5px solid #D5C8B7',
                              borderRadius: 11,
                              padding: '12px 16px',
                              boxShadow: '0 1px 4px rgba(15, 42, 36, 0.05)',
                            }}
                          >
                            <CaseStepper
                              status={c.status}
                              consultant={null}
                              hasRating={c.hasRating}
                              showRatingPrompt={false}
                            />
                          </div>
                        </td>
                      </tr>

                      {/* Distinct Forest Green Separator Between Cases */}
                      {idx < filteredCases.length - 1 && (
                        <tr aria-hidden="true">
                          <td
                            colSpan={5}
                            style={{
                              padding: 0,
                              height: 2.5,
                              background: 'var(--brand-primary)',
                              borderTop: 'none',
                              borderBottom: 'none',
                              borderRight: 'none',
                            }}
                          />
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Case Cards (<= 640px) */}
          <div className="ui-mobile-card-list">
            {filteredCases.map((c, idx) => {
              const badge = statusBadge(c.status, c.hasRating);
              const needsAction = isActionNeeded(c);
              const needsRating = c.status === 'SELESAI' && !c.hasRating;
              return (
                <div key={`mob-cust-${c.id}`} className="ui-mobile-case-card">
                  <div className="ui-mobile-case-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-brand)', fontVariantNumeric: 'tabular-nums' }}>
                        #{idx + 1}
                      </span>
                      <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px' }}>
                        {c.code}
                      </span>
                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                        {c.createdLabel}
                      </span>
                    </div>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: badge.bg,
                        color: badge.color,
                        border: `1px solid ${badge.border}`,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div style={{ fontWeight: 700, fontSize: 'var(--fs-base)', color: 'var(--txt-primary)', lineHeight: 1.4 }}>
                    {c.title}
                  </div>

                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)' }}>
                    <strong>Petugas:</strong>{' '}
                    {c.consultant
                      ? `${c.consultant.name} (${c.consultant.type === 'ADVOKAT' ? 'Advokat' : 'Pengacara Publik'})`
                      : 'Menunggu penugasan petugas'}
                  </div>

                  <div
                    style={{
                      background: 'var(--bg-subtle)',
                      border: '1px solid #D5C8B7',
                      borderRadius: 10,
                      padding: '10px 10px',
                    }}
                  >
                    <CaseStepper
                      status={c.status}
                      consultant={null}
                      hasRating={c.hasRating}
                      showRatingPrompt={false}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <Link
                      href={`/customer/kasus/${c.id}`}
                      className="ui-table-detail-btn ui-mobile-full-cta"
                      style={{ textDecoration: 'none' }}
                    >
                      <Eye size={15} />
                      <span>Lihat Detail Perkara</span>
                      {needsAction && <span className="ui-btn-action-dot" aria-label="Perlu Tindak Lanjut" />}
                    </Link>
                    {needsRating && (
                      <Link
                        href="/customer/rating"
                        className="ui-download-btn ui-mobile-full-cta"
                        style={{
                          background: 'var(--status-warning-bg)',
                          color: 'var(--txt-warning)',
                          borderColor: 'var(--brand-gold)',
                        }}
                      >
                        <Star size={14} /> Isi Rating Kepuasan
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
