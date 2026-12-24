'use client';

import Link from 'next/link';
import { ArrowLeft, Printer, FolderArchive } from 'lucide-react';
import DashboardChartSection from '../../../src/components/DashboardChartSection';

export default function LppmClient({ cases }) {
  const totalCases = cases.length;
  const closedCases = cases.filter((c) => c.isArchived || c.status === 'SELESAI').length;
  const archivedCases = cases.filter((c) => c.isArchived).length;
  const paralegalAssisted = cases.filter((c) => c.assignedParalegalId).length;

  // Breakdown per kategori penanganan (Litigasi / Non-Litigasi)
  const serviceMap = {};
  cases.forEach((c) => {
    const label = c.categoryLabel || 'Non-Litigasi';
    serviceMap[label] = (serviceMap[label] || 0) + 1;
  });
  const serviceLabels = Object.keys(serviceMap);
  const serviceValues = Object.values(serviceMap);

  return (
    <div style={{ maxWidth: 1050, margin: '0 auto', padding: '24px 20px 80px' }}>
      <Link
        href="/pengawas/dashboard"
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#64748b', textDecoration: 'none', fontSize: 13, marginBottom: 16 }}
      >
        <ArrowLeft size={16} /> Kembali ke Dashboard Pengawas
      </Link>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#1e40af', background: '#eff6ff', padding: '4px 10px', borderRadius: 6 }}>
            Tri Dharma Perguruan Tinggi STHM
          </span>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: '6px 0 2px', fontFamily: 'Space Grotesk' }}>
            Sinkronisasi Laporan Pengabdian Masyarakat (LPPM)
          </h1>
          <p style={{ margin: 0, color: '#657068', fontSize: 13 }}>
            Rekapitulasi berkas perkara terarsip & jam terbang asistensi klinik hukum untuk akreditasi institusi STHM.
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
          <Printer size={16} /> Cetak Lembar LPPM
        </button>
      </div>

      {/* Visualisasi Chart.js LPPM */}
      <DashboardChartSection
        title="Ringkasan Statistik Pengabdian Masyarakat (LPPM STHM)"
        charts={[
          {
            title: 'Capaian Pengabdian & Praktik Klinik Hukum',
            type: 'bar',
            labels: ['Total Pengabdian', 'Selesai / Inkracht', 'Asistensi Paralegal', 'Terarsip Dossier'],
            values: [totalCases, closedCases, paralegalAssisted, archivedCases],
            colors: ['#22352b', '#3b4a2e', '#5a7690', '#c99d2b'],
          },
          {
            title: 'Distribusi Jenis Layanan Pengabdian',
            type: 'doughnut',
            labels: serviceLabels.length > 0 ? serviceLabels : ['Belum Ada Data'],
            values: serviceValues.length > 0 ? serviceValues : [0],
          },
        ]}
        highlights={[
          { label: 'Total Pengabdian', value: `${totalCases} Perkara`, accent: '#0f172a' },
          { label: 'Selesai / Inkracht', value: `${closedCases} Perkara`, accent: '#15803d' },
          { label: 'Asistensi Paralegal', value: `${paralegalAssisted} Perkara`, accent: '#2563eb' },
        ]}
      />

      {/* Table of Disseminated Cases */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Daftar Rekapitulasi Perkara untuk Lembar Pengabdian LPPM</h3>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#fafafa', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>No. Registrasi</th>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>Judul Perkara & Bidang</th>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>Petugas Pembimbing</th>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>Paralegal Asisten</th>
                <th style={{ padding: '10px 14px', fontWeight: 600, textAlign: 'center' }}>No. Dossier</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((c) => (
                <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '10px 14px', fontWeight: 700, color: 'var(--olive, #3b4a2e)' }}>
                    {c.registrationNumber || c.code}
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{c.title}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      Kategori: {c.categoryLabel || 'Non-Litigasi'}
                    </div>
                  </td>
                  <td style={{ padding: '10px 14px', color: '#334155' }}>
                    {c.consultant ? c.consultant.user.name : '-'}
                  </td>
                  <td style={{ padding: '10px 14px', color: '#334155' }}>
                    {c.paralegal ? c.paralegal.name : '-'}
                  </td>
                  <td style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 600, color: 'var(--olive-deep)', fontVariantNumeric: 'tabular-nums' }}>
                    <div>{c.dossierNumber || (c.isArchived ? 'DOSSIER-READY' : '-')}</div>
                    {c.isArchived && (
                      <a
                        href={`/api/cases/${c.id}/dossier/download`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          marginTop: 4,
                          padding: '4px 8px',
                          borderRadius: 5,
                          background: '#0f766e',
                          color: '#fff',
                          fontSize: 11,
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        <FolderArchive size={12} /> Unduh ZIP
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
