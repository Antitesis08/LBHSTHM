'use client';

import { useState } from 'react';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';

export default function PetugasFilterClient({ consultants, isSuperAdmin }) {
  const [division, setDivision] = useState('ALL'); // 'ALL' | 'LITIGASI' | 'NON_LITIGASI'
  const [search, setSearch] = useState('');

  const filtered = (consultants || []).filter((c) => {
    const div = (c.division || '').toUpperCase();
    if (division === 'LITIGASI' && div !== 'LITIGASI') return false;
    if (division === 'NON_LITIGASI' && div !== 'NON_LITIGASI') return false;
    if (search.trim() && !c.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
    return true;
  });

  const litigasiCount = (consultants || []).filter((c) => (c.division || '').toUpperCase() === 'LITIGASI').length;
  const nonLitigasiCount = (consultants || []).filter((c) => (c.division || '').toUpperCase() === 'NON_LITIGASI').length;

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: 24 }}>
      <PageBreadcrumbs
        items={[
          { label: isSuperAdmin ? 'Dashboard Super Admin' : 'Dashboard Kepala', href: isSuperAdmin ? '/super-admin/dashboard' : '/admin/dashboard' },
          { label: 'Pilih & Daftar Petugas' },
        ]}
        backHref={isSuperAdmin ? '/super-admin/dashboard' : '/admin/dashboard'}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 4px', color: '#0f172a' }}>Daftar Petugas</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: 13.5 }}>
            Filter daftar nama Petugas berdasarkan bidang Litigasi dan Non-Litigasi.
          </p>
        </div>
        {isSuperAdmin && (
          <a
            href="/admin/konsultan/tambah"
            style={{ background: '#3b4a2e', color: '#fff', padding: '10px 14px', borderRadius: 10, textDecoration: 'none', fontSize: 13, fontWeight: 600 }}
          >
            Tambah Petugas
          </a>
        )}
      </div>

      {/* Menu Filter Khusus Litigasi & Non-Litigasi */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { key: 'ALL', label: `Semua Petugas (${consultants.length})` },
            { key: 'LITIGASI', label: `Petugas Litigasi (${litigasiCount})` },
            { key: 'NON_LITIGASI', label: `Petugas Non-Litigasi (${nonLitigasiCount})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setDivision(tab.key)}
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                border: `1px solid ${division === tab.key ? '#1d4ed8' : '#cbd5e1'}`,
                background: division === tab.key ? '#eff6ff' : '#fff',
                color: division === tab.key ? '#1d4ed8' : '#475569',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama petugas..."
          style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, minWidth: 220 }}
        />
      </div>

      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead style={{ background: '#f8fafc' }}>
            <tr>
              <th style={{ textAlign: 'left', padding: 12, fontSize: 12.5, color: '#475569' }}>Nama Petugas</th>
              <th style={{ textAlign: 'left', padding: 12, fontSize: 12.5, color: '#475569' }}>Bidang</th>
              <th style={{ textAlign: 'left', padding: 12, fontSize: 12.5, color: '#475569' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={3} style={{ padding: 24, textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                  Tidak ada petugas pada kategori yang dipilih.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} style={{ borderTop: '1px solid #f1f5f9' }}>
                  <td style={{ padding: 12, fontWeight: 600, color: '#0f172a', fontSize: 13.5 }}>{c.name}</td>
                  <td style={{ padding: 12 }}>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: c.division === 'LITIGASI' ? '#fef3c7' : '#ccfbf1',
                        color: c.division === 'LITIGASI' ? '#92400e' : '#115e59',
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {c.division === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}
                    </span>
                  </td>
                  <td style={{ padding: 12 }}>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: c.isAvailable ? '#dcfce7' : '#f1f5f9',
                        color: c.isAvailable ? '#166534' : '#475569',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {c.isAvailable ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
