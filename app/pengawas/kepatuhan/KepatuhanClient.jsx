'use client';

import { useState } from 'react';
import { CheckCircle2, XCircle, Printer } from 'lucide-react';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

export default function KepatuhanClient({ cases }) {
  const [archiveFilter, setArchiveFilter] = useState('ALL');

  const filteredCases = cases.filter((c) => {
    if (archiveFilter === 'ARCHIVED') return c.isArchived;
    if (archiveFilter === 'ACTIVE') return !c.isArchived;
    return true;
  });

  const checkBadge = (passed, label) => {
    if (passed) {
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 'var(--fs-xs)',
            fontWeight: 600,
            color: 'var(--txt-success)',
            background: 'var(--status-success-bg)',
            border: '1px solid var(--status-success-border)',
            padding: '3px 9px',
            borderRadius: 6,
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
          gap: 5,
          fontSize: 'var(--fs-xs)',
          fontWeight: 600,
          color: 'var(--txt-danger)',
          background: 'var(--status-danger-bg)',
          border: '1px solid var(--status-danger-border)',
          padding: '3px 9px',
          borderRadius: 6,
        }}
      >
        <XCircle size={13} /> Belum
      </span>
    );
  };

  return (
    <div className="cust-page">
      <div>
        <PageBreadcrumbs
          items={[
            { label: 'Audit Pengawasan', href: '/pengawas/dashboard' },
            { label: 'Kepatuhan SOP' },
          ]}
          backHref="/pengawas/dashboard"
        />

        <div className="cust-header-row" style={{ marginTop: 8 }}>
          <div>
            <p className="cust-eyebrow">Dewan Pengawas · SOP-01 s.d. SOP-06</p>
            <h1 className="cust-title">Audit Kepatuhan SOP Per Kasus</h1>
            <p className="cust-subtitle">
              Uji kelengkapan administrasi dan kesesuaian 6 Standar Operasional Prosedur AD/ART LKBH STHM.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <select
              aria-label="Filter status arsip"
              value={archiveFilter}
              onChange={(e) => setArchiveFilter(e.target.value)}
              className="ui-filter-select"
              style={{ height: 42 }}
            >
              <option value="ALL">Semua Perkara ({cases.length})</option>
              <option value="ACTIVE">Perkara Aktif</option>
              <option value="ARCHIVED">Terarsip Permanen (Dossier)</option>
            </select>

            <button
              type="button"
              onClick={() => window.print()}
              className="cust-primary-cta"
              style={{ cursor: 'pointer' }}
            >
              <Printer size={16} /> Cetak Lembar Audit
            </button>
          </div>
        </div>
      </div>

      {/* Audit Checklist per Customer (Default Tertutup + Slide-Over Drawer) */}
      <section className="ui-card" style={{ padding: 20 }}>
        <GroupedCaseAccordion
          cases={filteredCases}
          groupByUser={true}
          enableFilters={true}
          pendingMode="NONE"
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
          renderDetail={(c) => {
            const checklist = [
              {
                code: 'SOP-01',
                title: 'Buku Induk Registrasi',
                passed: Boolean(c.registrationNumber),
                value: c.registrationNumber || 'Belum tercatat',
              },
              {
                code: 'SOP-02',
                title: 'BAGK Gelar Kasus',
                passed: Boolean(c.bagkNumber),
                value: c.bagkNumber || 'Belum terbit',
              },
              {
                code: 'SOP-02',
                title: 'Uji Benturan Kepentingan',
                passed: Boolean(c.conflictOfInterestCheck),
                value: c.conflictOfInterestCheck ? 'Bebas konflik' : 'Belum diverifikasi',
              },
              {
                code: 'SOP-03',
                title: 'Tim Petugas / Advokat',
                passed: Boolean(c.consultantId),
                value: c.consultant?.user?.name || 'Belum ditugaskan',
              },
              {
                code: 'SOP-06',
                title: 'Arsip Dossier Permanen',
                passed: Boolean(c.isArchived),
                value: c.isArchived ? c.dossierNumber || 'Terarsip' : 'Belum diarsipkan',
              },
            ];

            const passedCount = checklist.filter((item) => item.passed).length;
            const pct = Math.round((passedCount / checklist.length) * 100);

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Ringkasan Skor 1 Baris */}
                <div
                  style={{
                    background: 'var(--paper)',
                    border: '1.5px solid var(--card-border)',
                    borderRadius: 12,
                    padding: '14px 16px',
                    boxShadow: 'var(--card-shadow)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                      Kepatuhan SOP: <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{passedCount}/{checklist.length} ({pct}%)</strong>
                    </span>
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: 999,
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        background: pct === 100 ? 'var(--status-success-bg)' : 'var(--status-warning-bg)',
                        color: pct === 100 ? 'var(--txt-success)' : 'var(--txt-warning)',
                        border: `1px solid ${pct === 100 ? 'var(--status-success-border)' : 'var(--status-warning-border)'}`,
                      }}
                    >
                      {pct === 100 ? 'Lengkap' : `Kurang ${checklist.length - passedCount}`}
                    </span>
                  </div>
                  <div style={{ height: 7, borderRadius: 999, background: 'var(--surface-warm)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: pct === 100 ? 'var(--status-success-solid)' : '#C59A3B',
                      }}
                    />
                  </div>
                </div>

                {/* 5 Baris SOP Ringkas ke Bawah */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {checklist.map((item, idx) => (
                    <div
                      key={`${item.code}-${idx}`}
                      className={`ui-sop-row ${item.passed ? 'is-pass' : 'is-fail'}`}
                      style={{ padding: '12px 14px', alignItems: 'center' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 240px', minWidth: 0 }}>
                        <span className={`ui-sop-code-badge ${item.passed ? 'is-pass' : 'is-fail'}`}>
                          {item.code}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)', lineHeight: 1.3 }}>
                            {item.title}
                          </div>
                          <div style={{ fontSize: 'var(--fs-xs)', color: item.passed ? 'var(--muted)' : 'var(--txt-danger)', marginTop: 2 }}>
                            {item.value}
                          </div>
                        </div>
                      </div>

                      <div style={{ flexShrink: 0 }}>
                        {checkBadge(item.passed, item.passed ? 'Lolos' : 'Belum')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          }}
        />
      </section>
    </div>
  );
}
