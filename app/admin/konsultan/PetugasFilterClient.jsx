'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Search, Users, Scale, Briefcase, Plus } from 'lucide-react';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';

export default function PetugasFilterClient({ consultants = [], isSuperAdmin }) {
  const [division, setDivision] = useState('ALL');
  const [search, setSearch] = useState('');

  const filtered = consultants.filter((c) => {
    const div = (c.division || '').toUpperCase();
    if (division === 'LITIGASI' && div !== 'LITIGASI') return false;
    if (division === 'NON_LITIGASI' && div !== 'NON_LITIGASI') return false;
    if (search.trim() && !c.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
    return true;
  });

  const litigasiCount = consultants.filter((c) => (c.division || '').toUpperCase() === 'LITIGASI').length;
  const nonLitigasiCount = consultants.filter((c) => (c.division || '').toUpperCase() === 'NON_LITIGASI').length;

  const tabs = [
    { key: 'ALL', label: `Semua Petugas (${consultants.length})`, icon: Users },
    { key: 'LITIGASI', label: `Litigasi (${litigasiCount})`, icon: Scale },
    { key: 'NON_LITIGASI', label: `Non-Litigasi (${nonLitigasiCount})`, icon: Briefcase },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageBreadcrumbs
        items={[
          { label: isSuperAdmin ? 'Dashboard Super Admin' : 'Dashboard Kepala', href: isSuperAdmin ? '/super-admin/dashboard' : '/admin/dashboard' },
          { label: 'Daftar Petugas' },
        ]}
        backHref={isSuperAdmin ? '/super-admin/dashboard' : '/admin/dashboard'}
      />

      {/* Clean Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Daftar Petugas LKBH STHM</h1>
          <p className="cust-page-sub">
            Daftar advokat dan petugas bantuan hukum berdasarkan bidang Litigasi dan Non-Litigasi.
          </p>
        </div>
        {isSuperAdmin && (
          <Link href="/admin/konsultan/tambah" className="btn-primary">
            <Plus size={15} /> Tambah Petugas
          </Link>
        )}
      </div>

      {/* 3 Sliding Tabs */}
      <div className="cust-tabs-bar" role="tablist">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = division === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setDivision(tab.key)}
              className={`cust-tab-btn${active ? ' is-active' : ''}`}
            >
              {active && (
                <motion.span
                  layoutId="adminPetugasDivisionTab"
                  className="cust-tab-pill-bg"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search + Numbered Table Card */}
      <section className="ui-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="ui-filter-bar" style={{ marginBottom: 0 }}>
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
              placeholder="Cari nama petugas..."
              aria-label="Cari nama petugas"
            />
          </div>
        </div>

        <div className="ui-table-card">
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                  <th>Nama Petugas</th>
                  <th style={{ width: 180 }}>Bidang</th>
                  <th style={{ width: 160, textAlign: 'center' }}>Status Ketersediaan</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--txt-muted)', fontSize: 'var(--fs-sm)' }}>
                      Tidak ada petugas pada kategori yang dipilih.
                    </td>
                  </tr>
                ) : (
                  filtered.map((c, idx) => {
                    const isLit = (c.division || '').toUpperCase() === 'LITIGASI';
                    return (
                      <tr key={c.id}>
                        <td className="ui-table-num">{idx + 1}</td>
                        <td style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>{c.name}</td>
                        <td>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '4px 10px',
                              borderRadius: 6,
                              background: isLit ? 'var(--status-info-bg)' : 'var(--status-warning-bg)',
                              color: isLit ? 'var(--txt-info)' : 'var(--txt-warning)',
                              border: `1px solid ${isLit ? 'var(--status-info-border)' : 'var(--status-warning-border)'}`,
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 600,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {isLit ? 'Litigasi' : 'Non-Litigasi'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '4px 10px',
                              borderRadius: 6,
                              background: c.isAvailable ? 'var(--status-success-bg)' : 'var(--status-danger-bg)',
                              color: c.isAvailable ? 'var(--txt-success)' : 'var(--txt-danger)',
                              border: `1px solid ${c.isAvailable ? 'var(--status-success-border)' : 'var(--status-danger-border)'}`,
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 600,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <span
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: '50%',
                                background: c.isAvailable ? 'var(--status-success-solid)' : 'var(--status-danger-solid)',
                              }}
                            />
                            {c.isAvailable ? 'Aktif' : 'Nonaktif'}
                          </span>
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
    </div>
  );
}
