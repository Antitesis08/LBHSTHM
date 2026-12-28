'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Archive,
  Calendar,
  CheckCircle2,
  Eye,
  FileCheck2,
  FolderOpen,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import ZipDownloadButton from '../../src/components/ZipDownloadButton';
import DossierFilesFilterPanel from '../../src/components/DossierFilesFilterPanel';
import DrawerQuickNav from '../../src/components/DrawerQuickNav';

function formatTanggal(iso) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '-';
  }
}

export default function ArsipDossierClient({ dossiers = [] }) {
  const prefersReducedMotion = useReducedMotion();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);
  const [markedRowId, setMarkedRowId] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dossiers.filter((d) => {
      if (categoryFilter !== 'ALL' && d.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        String(d.dossierNumber || '').toLowerCase().includes(q) ||
        String(d.code || '').toLowerCase().includes(q) ||
        String(d.anonymizedCode || '').toLowerCase().includes(q) ||
        String(d.title || '').toLowerCase().includes(q) ||
        String(d.lawField || '').toLowerCase().includes(q)
      );
    });
  }, [dossiers, search, categoryFilter]);

  const selected = useMemo(
    () => (selectedId ? dossiers.find((d) => d.id === selectedId) || null : null),
    [dossiers, selectedId]
  );

  // Close drawer on Escape & lock body scroll while open
  useEffect(() => {
    if (!selected) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedId(null);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selected]);

  const litigasiCount = dossiers.filter((d) => d.category === 'LITIGASI').length;
  const nonLitigasiCount = dossiers.filter((d) => d.category !== 'LITIGASI').length;
  const hasActiveFilters = search.trim().length > 0 || categoryFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('ALL');
  };

  const statItems = [
    {
      label: 'Total Dossier Tersimpan',
      value: dossiers.length,
      icon: Archive,
      accent: 'var(--forest-deep)',
      iconBg: 'var(--surface-subtle)',
      iconColor: 'var(--forest-deep)',
      iconBorder: 'var(--line)',
    },
    {
      label: 'Dossier Litigasi',
      value: litigasiCount,
      icon: Scale,
      accent: '#1F4E42',
      iconBg: '#EDF5F0',
      iconColor: '#1F4E42',
      iconBorder: '#B8D4C4',
    },
    {
      label: 'Dossier Non-Litigasi',
      value: nonLitigasiCount,
      icon: FileCheck2,
      accent: '#C59A3B',
      iconBg: '#FDF8EC',
      iconColor: '#8A671F',
      iconBorder: '#E5D2A3',
    },
  ];

  return (
    <div className="cust-page">
      {/* Header Bar */}
      <div className="cust-header-row">
        <div>
          <p className="cust-eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Archive size={15} strokeWidth={1.8} /> Buku Induk Arsip Dossier LKBH STHM
          </p>
          <h1 className="cust-title">Arsip Dossier Perkara Selesai</h1>
          <p className="cust-subtitle">
            Seluruh dossier perkara yang telah selesai diverifikasi dan tersimpan sebagai arsip resmi dapat dilihat detailnya serta diunduh dalam paket ZIP.
          </p>
        </div>
      </div>

      {/* 3 Compact Horizontal Mini Stats (1 Row) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 14,
        }}
      >
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="cust-mini-stat"
              style={{
                background: 'var(--paper)',
                borderWidth: '1.5px',
                borderLeft: `3.5px solid ${item.accent}`,
                boxShadow: 'var(--card-shadow)',
              }}
            >
              <span
                className="cust-mini-stat-icon"
                style={{
                  background: item.iconBg,
                  color: item.iconColor,
                  borderColor: item.iconBorder,
                }}
              >
                <Icon size={17} strokeWidth={1.85} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="cust-mini-stat-label">{item.label}</div>
                <div className="cust-mini-stat-value">{item.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 1-Row Filter Toolbar + Numbered Operational Table */}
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
              placeholder="Cari No. Dossier, kode perkara, kode anonim, atau judul..."
              aria-label="Cari arsip dossier"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter kategori dossier"
            className="ui-filter-select"
          >
            <option value="ALL">Semua Kategori ({dossiers.length})</option>
            <option value="LITIGASI">Litigasi ({litigasiCount})</option>
            <option value="NON_LITIGASI">Non-Litigasi ({nonLitigasiCount})</option>
          </select>

          {hasActiveFilters && (
            <button type="button" onClick={resetFilters} className="ui-filter-toggle">
              <RotateCcw size={14} /> Reset
            </button>
          )}
        </div>

        <div className="ui-table-card">
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                  <th style={{ minWidth: 310 }}>No. Dossier &amp; Perkara</th>
                  <th style={{ minWidth: 165 }}>Kategori &amp; Bidang</th>
                  <th style={{ minWidth: 170 }}>Tanggal Arsip &amp; Berkas</th>
                  <th style={{ textAlign: 'center', minWidth: 210 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
                      <FolderOpen size={28} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
                      <div style={{ fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                        {dossiers.length === 0
                          ? 'Belum ada dossier perkara selesai yang tersimpan.'
                          : 'Tidak ada dossier yang sesuai dengan pencarian.'}
                      </div>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="ui-filter-toggle"
                          style={{ marginTop: 12 }}
                        >
                          <RotateCcw size={13} /> Tampilkan Semua Dossier
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filtered.map((d, idx) => {
                    const isLit = d.category === 'LITIGASI';
                    const zipName = `Dossier_${(d.dossierNumber && d.dossierNumber !== '-' ? d.dossierNumber : d.code || d.id).replace(/[^a-zA-Z0-9._-]/g, '_')}.zip`;
                    const isRowSelected = selectedId ? selectedId === d.id : markedRowId === d.id;
                    return (
                      <tr key={d.id} className={`is-clickable${isRowSelected ? ' is-selected' : ''}`} onClick={() => setMarkedRowId((prev) => (prev === d.id ? null : d.id))}>
                        <td className="ui-table-num">{idx + 1}</td>

                        <td style={{ maxWidth: 440 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                            {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: 'var(--fs-xs)',
                                fontWeight: 600,
                                padding: '3px 9px',
                                borderRadius: 6,
                                background: 'var(--status-success-bg)',
                                color: 'var(--txt-success)',
                                border: '1px solid var(--status-success-border)',
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              <CheckCircle2 size={12} /> {d.dossierNumber}
                            </span>
                            <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px' }}>
                              {d.code}
                            </span>
                          </div>

                          <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)', lineHeight: 1.45 }}>
                            {d.title}
                          </div>

                          {d.anonymizedCode && d.anonymizedCode !== '-' && (
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 4 }}>
                              Kode Anonim: <strong style={{ color: 'var(--txt-secondary)' }}>{d.anonymizedCode}</strong>
                            </div>
                          )}
                        </td>

                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 5 }}>
                            <span
                              style={{
                                fontSize: 'var(--fs-xs)',
                                fontWeight: 600,
                                padding: '4px 10px',
                                borderRadius: 6,
                                background: isLit ? 'var(--status-info-bg)' : 'var(--status-warning-bg)',
                                color: isLit ? 'var(--txt-info)' : 'var(--txt-warning)',
                                border: `1px solid ${isLit ? 'var(--status-info-border)' : 'var(--status-warning-border)'}`,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {d.categoryLabel}
                            </span>
                            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                              Bidang: <strong style={{ color: 'var(--txt-secondary)' }}>{d.lawField}</strong>
                            </span>
                          </div>
                        </td>

                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)', fontVariantNumeric: 'tabular-nums' }}>
                            {formatTanggal(d.archivedAt)}
                          </div>
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 3 }}>
                            {d.documents.length} berkas terlampir
                          </div>
                        </td>

                        <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                            <button
                              type="button"
                              onClick={() => setSelectedId(d.id)}
                              className="ui-table-detail-btn"
                            >
                              <Eye size={14} strokeWidth={1.85} /> Detail
                            </button>
                            <ZipDownloadButton
                              href={`/api/cases/${d.id}/dossier/download`}
                              defaultFileName={zipName}
                              label="ZIP"
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Slide-Over Detail Drawer (createPortal onto document.body) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selected && (
              <motion.div
                key="dossier-drawer-backdrop"
                className="ui-case-drawer-backdrop"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18 }}
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) setSelectedId(null);
                }}
                role="dialog"
                aria-modal="true"
                aria-label={`Detail Dossier ${selected.dossierNumber}`}
              >
                <DrawerQuickNav
                  items={filtered}
                  currentIndex={filtered.findIndex((d) => d.id === selected.id)}
                  onSelectIndex={(idx) => {
                    if (filtered[idx]) setSelectedId(filtered[idx].id);
                  }}
                  getItemLabel={(item) => `${item.dossierNumber || item.code || 'Dossier'} · ${item.title || ''}`}
                />
                <motion.aside
                  key="dossier-drawer-panel"
                  className="ui-case-drawer"
                  initial={prefersReducedMotion ? false : { x: '100%' }}
                  animate={{ x: 0 }}
                  exit={prefersReducedMotion ? undefined : { x: '100%' }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Forest Cream Drawer Header */}
                  <div className="ui-case-drawer-head">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            fontVariantNumeric: 'tabular-nums',
                            padding: '3px 10px',
                            borderRadius: 6,
                            background: 'rgba(216,194,138,0.2)',
                            border: '1px solid rgba(216,194,138,0.48)',
                            color: 'var(--txt-on-dark)',
                          }}
                        >
                          <CheckCircle2 size={13} /> {selected.dossierNumber}
                        </span>
                        <span
                          style={{
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            padding: '3px 10px',
                            borderRadius: 6,
                            background: 'rgba(255,255,255,0.12)',
                            color: 'var(--txt-on-dark)',
                            border: '1px solid rgba(255,255,255,0.2)',
                          }}
                        >
                          {selected.categoryLabel}
                        </span>
                        <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontVariantNumeric: 'tabular-nums' }}>
                          {selected.code}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedId(null)}
                        className="ui-case-drawer-close"
                        aria-label="Tutup panel dossier"
                        title="Tutup (Esc)"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <div>
                      <h2 style={{ margin: 0, fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--txt-on-dark)', lineHeight: 1.35 }}>
                        {selected.title}
                      </h2>
                    </div>
                  </div>

                  {/* Drawer Body */}
                  <div className="ui-case-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Baris Atas: Label + Tombol Unduh ZIP di Kanan Atas */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                        Informasi Arsip Dossier
                      </span>
                      <ZipDownloadButton
                        href={`/api/cases/${selected.id}/dossier/download`}
                        defaultFileName={`Dossier_${(selected.dossierNumber && selected.dossierNumber !== '-' ? selected.dossierNumber : selected.code || selected.id).replace(/[^a-zA-Z0-9._-]/g, '_')}.zip`}
                        label="Unduh Paket Dossier (ZIP)"
                      />
                    </div>

                    {/* 1. Kartu Sorotan Utama 2x2 (Kode Anonim, Bidang Hukum, Petugas, Tanggal Arsip) */}
                    <div
                      style={{
                        background: 'var(--paper)',
                        border: '1.5px solid var(--card-border)',
                        borderLeft: '4px solid var(--forest-deep)',
                        borderRadius: 12,
                        padding: '16px 18px',
                        boxShadow: 'var(--card-shadow)',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                        gap: 16,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <span className="cust-kpi-icon" style={{ width: 34, height: 34 }}>
                          <ShieldCheck size={16} />
                        </span>
                        <div>
                          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--txt-muted)' }}>Kode Anonim</div>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', marginTop: 2, lineHeight: 1.3 }}>
                            {selected.anonymizedCode}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <span className="cust-kpi-icon" style={{ width: 34, height: 34 }}>
                          <Scale size={16} />
                        </span>
                        <div>
                          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--txt-muted)' }}>Bidang Hukum</div>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', marginTop: 2, lineHeight: 1.3 }}>
                            {selected.lawField}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <span className="cust-kpi-icon" style={{ width: 34, height: 34 }}>
                          <UserCheck size={16} />
                        </span>
                        <div>
                          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--txt-muted)' }}>Petugas Penanggung Jawab</div>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', marginTop: 2, lineHeight: 1.35 }}>
                            {selected.consultantName}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <span className="cust-kpi-icon" style={{ width: 34, height: 34 }}>
                          <Calendar size={16} />
                        </span>
                        <div>
                          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--txt-muted)' }}>Tanggal Diarsipkan</div>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
                            {formatTanggal(selected.archivedAt)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 2. Ringkasan Riset & Policy Brief LPPM */}
                    {(selected.policyBriefTitle || selected.researchSummary || selected.policyBriefDraft) && (
                      <div
                        style={{
                          background: 'var(--paper)',
                          border: '1.5px solid var(--card-border)',
                          borderLeft: '4px solid var(--status-success-solid)',
                          borderRadius: 12,
                          padding: '15px 18px',
                          boxShadow: 'var(--card-shadow)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-success)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <ShieldCheck size={14} /> Ringkasan Riset &amp; Policy Brief LPPM
                        </div>
                        {selected.policyBriefTitle && (
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)', lineHeight: 1.4 }}>
                            {selected.policyBriefTitle}
                          </div>
                        )}
                        {selected.researchSummary && (
                          <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.6 }}>
                            {selected.researchSummary}
                          </div>
                        )}
                        {selected.policyBriefDraft && (
                          <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', lineHeight: 1.6, paddingTop: 6, borderTop: '1px solid var(--line)' }}>
                            <strong style={{ color: 'var(--txt-secondary)' }}>Catatan / Draf:</strong> {selected.policyBriefDraft}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3. Ringkasan Penyelesaian Perkara */}
                    {selected.closingNotes && (
                      <div
                        style={{
                          background: 'var(--paper)',
                          border: '1.5px solid var(--card-border)',
                          borderLeft: '4px solid #C59A3B',
                          borderRadius: 12,
                          padding: '15px 18px',
                          boxShadow: 'var(--card-shadow)',
                        }}
                      >
                        <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--txt-muted)', marginBottom: 4 }}>
                          Ringkasan Penyelesaian Perkara
                        </div>
                        <div style={{ fontSize: 'var(--fs-base)', fontWeight: 500, color: 'var(--txt-primary)', lineHeight: 1.65 }}>
                          {selected.closingNotes}
                        </div>
                      </div>
                    )}

                    {/* 4. Berkas di Dalam Dossier */}
                    <div
                      style={{
                        background: 'var(--paper)',
                        border: '1.5px solid var(--card-border)',
                        borderRadius: 12,
                        padding: '16px 18px',
                        boxShadow: 'var(--card-shadow)',
                      }}
                    >
                      <h3 style={{ margin: '0 0 12px', fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                        Berkas di Dalam Dossier ({selected.documents.length})
                      </h3>
                      <DossierFilesFilterPanel caseId={selected.id} documents={selected.documents} />
                    </div>
                  </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
