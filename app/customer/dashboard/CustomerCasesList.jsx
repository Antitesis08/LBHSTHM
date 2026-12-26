'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FilePlus2,
  Filter,
  FolderOpen,
  Star,
} from 'lucide-react';
import CaseStepper from '../../../src/components/CaseStepper';

function statusBadge(status, hasRating = false) {
  if (status === 'SELESAI' && hasRating) {
    return { label: 'Selesai ✓', bg: '#ECFDF3', color: 'var(--txt-success)', border: '#A7D7B8', accent: 'ui-card-accent-forest' };
  }
  const map = {
    DIAJUKAN: { label: 'Diajukan', bg: '#FDF8EC', color: 'var(--txt-warning)', border: '#E5D2A3', accent: 'ui-card-accent-gold' },
    DIVERIFIKASI: { label: 'Diverifikasi', bg: '#F0F6FC', color: 'var(--txt-info)', border: '#BDD6EE', accent: 'ui-card-accent-forest' },
    DITUGASKAN: { label: 'Petugas Ditunjuk', bg: '#ECFDF3', color: 'var(--txt-success)', border: '#A7D7B8', accent: 'ui-card-accent-forest' },
    PROSES: { label: 'Sedang Diproses', bg: '#F0F6FC', color: 'var(--txt-info)', border: '#BDD6EE', accent: 'ui-card-accent-forest' },
    MENUNGGU_DOKUMEN: { label: 'Perlu Revisi Berkas', bg: '#FEF2F2', color: 'var(--txt-danger)', border: '#FCA5A5', accent: 'ui-card-accent-danger' },
    MENUNGGU_VERIFIKASI_SEKRETARIS: { label: 'Verifikasi Akhir', bg: '#FDF8EC', color: 'var(--txt-warning)', border: '#E5D2A3', accent: 'ui-card-accent-gold' },
    SELESAI: { label: 'Selesai · Isi Rating', bg: '#FDF8EC', color: 'var(--txt-warning)', border: '#D8C28A', accent: 'ui-card-accent-gold' },
    DITOLAK: { label: 'Ditolak', bg: '#FEF2F2', color: 'var(--txt-danger)', border: '#FCA5A5', accent: 'ui-card-accent-danger' },
  };
  return map[status] || { label: status, bg: '#FAF6F0', color: 'var(--txt-primary)', border: '#CFC4B2', accent: 'ui-card-accent-forest' };
}

export default function CustomerCasesList({ cases = [] }) {
  const shouldReduceMotion = useReducedMotion();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sectionOpen, setSectionOpen] = useState(true);
  const [collapsedIds, setCollapsedIds] = useState({});

  const filteredCases = useMemo(() => {
    if (statusFilter === 'ALL') return cases;
    if (statusFilter === 'ACTIVE') {
      return cases.filter((c) => !['SELESAI', 'DITOLAK', 'MENUNGGU_DOKUMEN'].includes(c.status));
    }
    if (statusFilter === 'ACTION') {
      return cases.filter((c) => c.status === 'MENUNGGU_DOKUMEN' || (c.status === 'SELESAI' && !c.hasRating));
    }
    if (statusFilter === 'COMPLETED') {
      return cases.filter((c) => c.status === 'SELESAI');
    }
    if (statusFilter === 'REJECTED') {
      return cases.filter((c) => c.status === 'DITOLAK');
    }
    return cases;
  }, [cases, statusFilter]);

  const toggleCard = (id) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Section Header + Filter & Hide/Show Controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <button
          type="button"
          onClick={() => setSectionOpen((prev) => !prev)}
          aria-expanded={sectionOpen}
          title={sectionOpen ? 'Sembunyikan daftar perkara' : 'Tampilkan daftar perkara'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            background: 'none',
            border: 'none',
            padding: '4px 6px 4px 0',
            cursor: 'pointer',
            color: 'var(--txt-primary)',
          }}
        >
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: 'var(--paper)',
              border: '1.5px solid var(--card-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--txt-brand)',
              boxShadow: 'var(--card-shadow)',
              transition: 'transform 180ms var(--ease-out)',
              transform: sectionOpen ? 'rotate(0deg)' : 'rotate(-90deg)',
            }}
          >
            <ChevronDown size={16} strokeWidth={2.2} />
          </span>
          <h2 style={{ fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-lg)', fontWeight: 600, margin: 0, color: 'var(--txt-primary)' }}>
            Daftar Perkara ({filteredCases.length}{statusFilter !== 'ALL' ? ` dari ${cases.length}` : ''})
          </h2>
        </button>

        {cases.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {/* Status Filter Dropdown */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: 'var(--paper)',
                border: '1.5px solid var(--card-border)',
                borderRadius: 9,
                padding: '0 12px',
                height: 38,
                boxShadow: 'var(--card-shadow)',
              }}
            >
              <Filter size={14} color="var(--forest-surface)" />
              <select
                aria-label="Filter status perkara"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  if (!sectionOpen) setSectionOpen(true);
                }}
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: 'var(--fs-sm)',
                  fontWeight: 500,
                  color: 'var(--txt-primary)',
                  outline: 'none',
                  cursor: 'pointer',
                  paddingRight: 4,
                }}
              >
                <option value="ALL">Semua Status ({cases.length})</option>
                <option value="ACTIVE">Sedang Diproses</option>
                <option value="ACTION">Perlu Tindak Lanjut</option>
                <option value="COMPLETED">Perkara Selesai</option>
                {cases.some((c) => c.status === 'DITOLAK') && (
                  <option value="REJECTED">Ditolak</option>
                )}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Cases Area */}
      <AnimatePresence initial={false}>
        {sectionOpen && (
          <motion.div
            key="cases-list-wrap"
            initial={shouldReduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            {cases.length === 0 ? (
              <div className="ui-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 12,
                    background: 'var(--surface-warm)',
                    color: 'var(--txt-brand)',
                    display: 'grid',
                    placeItems: 'center',
                    margin: '0 auto 12px',
                  }}
                >
                  <FolderOpen size={22} strokeWidth={1.75} />
                </div>
                <h3 style={{ fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-lg)', fontWeight: 600, margin: '0 0 8px', color: 'var(--txt-primary)' }}>
                  Belum ada pengajuan perkara
                </h3>
                <p style={{ margin: '0 auto 20px', maxWidth: 420, fontSize: 'var(--fs-base)', color: 'var(--txt-muted)', lineHeight: 1.55 }}>
                  Layanan bantuan hukum LKBH STHM sepenuhnya gratis (Pro Bono). Mulai ajukan permohonan pertama Anda sekarang.
                </p>
                <Link href="/customer/pengajuan" className="cust-primary-cta">
                  <FilePlus2 size={18} strokeWidth={1.75} /> Buat Pengajuan Pertama
                </Link>
              </div>
            ) : filteredCases.length === 0 ? (
              <div className="ui-card" style={{ textAlign: 'center', padding: '32px 24px' }}>
                <p style={{ margin: '0 0 12px', fontSize: 'var(--fs-base)', color: 'var(--txt-muted)' }}>
                  Tidak ada perkara pada kategori filter yang dipilih.
                </p>
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    border: '1.5px solid var(--card-border)',
                    background: 'var(--surface-subtle)',
                    color: 'var(--txt-primary)',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Tampilkan Semua Perkara
                </button>
              </div>
            ) : (
              filteredCases.map((c) => {
                const badge = statusBadge(c.status, c.hasRating);
                const isCardCollapsed = Boolean(collapsedIds[c.id]);

                return (
                  <article key={c.id} className={`cust-case-card ${badge.accent}`}>
                    <div
                      className="cust-case-head"
                      style={
                        isCardCollapsed
                          ? { paddingBottom: 0, marginBottom: 0, borderBottom: 'none' }
                          : undefined
                      }
                    >
                      <div style={{ minWidth: 0, flex: '1 1 320px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className="cust-case-code">{c.code}</span>
                          <span
                            style={{
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 600,
                              padding: '4px 10px',
                              borderRadius: 6,
                              background: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`,
                            }}
                          >
                            {badge.label}
                          </span>
                          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontVariantNumeric: 'tabular-nums' }}>
                            Diajukan {c.createdLabel}
                          </span>
                        </div>
                        <h3 className="cust-case-title">{c.title}</h3>
                      </div>

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                        {c.status === 'SELESAI' && !c.hasRating && (
                          <Link href="/customer/rating" className="cust-case-cta-gold">
                            <Star size={15} strokeWidth={1.75} /> Isi Rating
                          </Link>
                        )}
                        <Link href={`/customer/kasus/${c.id}`} className="cust-case-cta">
                          Buka Detail <ArrowRight size={15} strokeWidth={1.75} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleCard(c.id)}
                          aria-expanded={!isCardCollapsed}
                          title={isCardCollapsed ? 'Tampilkan progres perkara' : 'Sembunyikan progres perkara'}
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 8,
                            border: '1.5px solid var(--card-border)',
                            background: 'var(--surface-subtle)',
                            color: 'var(--txt-secondary)',
                            display: 'grid',
                            placeItems: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          {isCardCollapsed ? <ChevronDown size={17} /> : <ChevronUp size={17} />}
                        </button>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {!isCardCollapsed && (
                        <motion.div
                          key={`stepper-${c.id}`}
                          initial={shouldReduceMotion ? false : { opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          style={{ overflow: 'hidden' }}
                        >
                          <CaseStepper
                            status={c.status}
                            hasRating={c.hasRating}
                            consultant={c.consultant}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </article>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
