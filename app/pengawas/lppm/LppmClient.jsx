'use client';

import { Printer, FolderArchive, FileText } from 'lucide-react';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import DashboardChartSection from '../../../src/components/DashboardChartSection';

export default function LppmClient({ cases }) {
  const totalCases = cases.length;
  const closedCases = cases.filter((c) => c.isArchived || c.status === 'SELESAI').length;
  const archivedCases = cases.filter((c) => c.isArchived).length;
  const paralegalAssisted = cases.filter((c) => c.assignedParalegalId).length;

  const serviceMap = {};
  cases.forEach((c) => {
    const label = c.categoryLabel || 'Non-Litigasi';
    serviceMap[label] = (serviceMap[label] || 0) + 1;
  });
  const serviceLabels = Object.keys(serviceMap);
  const serviceValues = Object.values(serviceMap);

  return (
    <div className="cust-page">
      <div>
        <PageBreadcrumbs
          items={[
            { label: 'Audit Pengawasan', href: '/pengawas/dashboard' },
            { label: 'Data LPPM STHM' },
          ]}
          backHref="/pengawas/dashboard"
        />

        <div className="cust-header-row" style={{ marginTop: 8 }}>
          <div>
            <p className="cust-eyebrow">Tri Dharma Perguruan Tinggi STHM</p>
            <h1 className="cust-title">Laporan Pengabdian Masyarakat (LPPM)</h1>
            <p className="cust-subtitle">
              Rekapitulasi berkas perkara terarsip dan jam terbang asistensi klinik hukum untuk akreditasi institusi STHM.
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="cust-primary-cta"
            style={{ cursor: 'pointer' }}
          >
            <Printer size={16} /> Cetak Lembar LPPM
          </button>
        </div>
      </div>

      {/* Visualisasi Statistik LPPM */}
      <DashboardChartSection
        title="Ringkasan Statistik Pengabdian Masyarakat (LPPM STHM)"
        style={{ marginBottom: 0 }}
        charts={[
          {
            title: 'Capaian Pengabdian & Praktik Klinik Hukum',
            type: 'bar',
            labels: ['Total Pengabdian', 'Selesai / Inkracht', 'Asistensi Paralegal', 'Terarsip Dossier'],
            values: [totalCases, closedCases, paralegalAssisted, archivedCases],
            colors: ['#0F2A24', '#1F4E42', '#52806A', '#C59A3B'],
          },
          {
            title: 'Distribusi Jenis Layanan Pengabdian',
            type: 'doughnut',
            labels: serviceLabels.length > 0 ? serviceLabels : ['Belum Ada Data'],
            values: serviceValues.length > 0 ? serviceValues : [0],
            colors: ['#1F4E42', '#C59A3B', '#52806A'],
          },
        ]}
        highlights={[
          { label: 'Total Pengabdian', value: `${totalCases} Perkara`, accent: '#0F2A24' },
          { label: 'Selesai / Inkracht', value: `${closedCases} Perkara`, accent: '#1F4E42' },
          { label: 'Asistensi Paralegal', value: `${paralegalAssisted} Perkara`, accent: '#8A671F' },
        ]}
      />

      {/* Numbered Table of Disseminated Cases */}
      <section className="ui-card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontFamily: 'Poppins, sans-serif', fontSize: 16.5, fontWeight: 600, color: 'var(--ink)' }}>
            Daftar Rekapitulasi Perkara untuk Lembar Pengabdian LPPM ({cases.length})
          </h2>
        </div>

        <div className="ui-table-card">
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="ui-table-num" style={{ color: 'var(--cream-text)' }}>No</th>
                  <th style={{ minWidth: 165 }}>No. Registrasi</th>
                  <th style={{ minWidth: 260 }}>Judul Perkara &amp; Kategori</th>
                  <th style={{ minWidth: 180 }}>Petugas Pembimbing</th>
                  <th style={{ minWidth: 150 }}>Paralegal Asisten</th>
                  <th style={{ textAlign: 'center', minWidth: 160 }}>No. Dossier &amp; ZIP</th>
                </tr>
              </thead>
              <tbody>
                {cases.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--muted)' }}>
                      <FileText size={26} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
                      Belum ada perkara yang tercatat untuk rekapitulasi LPPM.
                    </td>
                  </tr>
                ) : (
                  cases.map((c, idx) => (
                    <tr key={c.id}>
                      <td className="ui-table-num">{idx + 1}</td>
                      <td>
                        <span className="cust-case-code" style={{ fontSize: 11.5, padding: '2px 8px' }}>
                          {c.registrationNumber || c.code}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--ink)', fontSize: 13.5, lineHeight: 1.4 }}>
                          {c.title}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                          Kategori: {c.categoryLabel || 'Non-Litigasi'}
                        </div>
                      </td>
                      <td style={{ color: 'var(--ink-secondary)', fontSize: 13 }}>
                        {c.consultant ? c.consultant.user.name : '-'}
                      </td>
                      <td style={{ color: 'var(--ink-secondary)', fontSize: 13 }}>
                        {c.paralegal ? c.paralegal.name : '-'}
                      </td>
                      <td style={{ textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                        <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' }}>
                          {c.dossierNumber || (c.isArchived ? 'DOSSIER-READY' : '-')}
                        </div>
                        {c.isArchived && (
                          <a
                            href={`/api/cases/${c.id}/dossier/download`}
                            className="ui-table-detail-btn"
                            style={{ textDecoration: 'none', marginTop: 6, height: 30, fontSize: 11.5 }}
                          >
                            <FolderArchive size={13} /> Unduh ZIP
                          </a>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
