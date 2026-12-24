'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  Filter,
  Printer,
  ShieldCheck,
  FileCheck
} from 'lucide-react';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

export default function KepatuhanClient({ cases }) {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const filteredCases = cases.filter((c) => {
    const matchSearch =
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.client.name.toLowerCase().includes(search.toLowerCase());

    if (filterStatus === 'ARCHIVED') return matchSearch && c.isArchived;
    if (filterStatus === 'ACTIVE') return matchSearch && !c.isArchived;
    return matchSearch;
  });

  const checkBadge = (passed, label) => {
    if (passed) {
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 11,
            fontWeight: 700,
            color: '#15803d',
            background: '#f0fdf4',
            padding: '2px 8px',
            borderRadius: 4
          }}
        >
          <CheckCircle2 size={13} /> {label || 'Lolos'}
        </span>
      );
    }
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          fontSize: 11,
          fontWeight: 700,
          color: '#b91c1c',
          background: '#fef2f2',
          padding: '2px 8px',
          borderRadius: 4
        }}
      >
        <XCircle size={13} /> Belum
      </span>
    );
  };

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px 80px' }}>
      <Link
        href="/pengawas/dashboard"
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#64748b', textDecoration: 'none', fontSize: 13, marginBottom: 16 }}
      >
        <ArrowLeft size={16} /> Kembali ke Dashboard Pengawas
      </Link>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
            Dewan Pengawas · SOP-01 s.d. SOP-06
          </span>
          <h1 style={{ fontSize: 26, fontWeight: 600, margin: '6px 0 4px', fontFamily: 'Space Grotesk, sans-serif', color: 'var(--ink)', letterSpacing: '-0.02em' }}>
            Audit Kepatuhan SOP AD/ART Per Kasus
          </h1>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14 }}>
            Uji kepatuhan 6 Standar Operasional Prosedur (SOP-01 s.d. SOP-06) LKBH STHM.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            backgroundColor: '#f8fafc',
            border: '1px solid #cbd5e1',
            padding: '8px 16px',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          <Printer size={16} /> Cetak Lembar Audit
        </button>
      </div>

      {/* Filter and Search */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 300px' }}>
          <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: 12, top: 12 }} />
          <input
            type="text"
            placeholder="Cari kode, nama perkara, klien..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: 8, border: '1px solid #d1d5db', fontSize: 14 }}
          />
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid #d1d5db', fontSize: 14, background: '#fff' }}
        >
          <option value="ALL">Semua Perkara ({cases.length})</option>
          <option value="ACTIVE">Perkara Aktif</option>
          <option value="ARCHIVED">Perkara Terarsip Permanen (Dossier)</option>
        </select>
      </div>

      {/* Audit Checklist — 2-level Grouped by Client */}
      <GroupedCaseAccordion
        cases={filteredCases}
        groupByUser={true}
        enableFilters={false}
        pendingMode="PENGAWAS"
        emptyMessage="Tidak ada perkara yang sesuai filter audit."
        renderRightSummary={(c) => {
          const passed = [
            !!c.registrationNumber,
            !!c.bagkNumber,
            !!c.conflictOfInterestCheck,
            !!c.consultantId,
            !!c.isArchived,
          ].filter(Boolean).length;
          return `${passed}/5 SOP`;
        }}
        renderDetail={(c) => (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 10 }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>SOP-01 Buku Induk</div>
              {checkBadge(!!c.registrationNumber, c.registrationNumber ? 'No. ' + c.registrationNumber.slice(-6) : null)}
            </div>
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 10 }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>SOP-02 BAGK Gelar</div>
              {checkBadge(!!c.bagkNumber, c.bagkNumber ? 'BAGK Ada' : null)}
            </div>
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 10 }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>SOP-02 Uji Konflik</div>
              {checkBadge(!!c.conflictOfInterestCheck, 'Bebas Konflik')}
            </div>
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 10 }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>SOP-03 Tim Petugas</div>
              {checkBadge(!!c.consultantId, c.consultant ? c.consultant.user.name : null)}
            </div>
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 10 }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>SOP-06 Dossier</div>
              {checkBadge(!!c.isArchived, c.dossierNumber || 'Arsip Siap')}
            </div>
          </div>
        )}
      />
    </div>
  );
}
