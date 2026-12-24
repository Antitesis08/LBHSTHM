'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ClipboardList,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  Scale,
  Calendar,
  ArrowRight,
  ShieldCheck,
  FileCheck,
  Download
} from 'lucide-react';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

const SERVICE_LABELS = {
  KONSULTASI_HUKUM: 'Konsultasi Hukum',
  PENDAMPINGAN_HUKUM: 'Pendampingan Hukum',
  LEGAL_OPINION: 'Legal Opinion',
  MEDIASI: 'Mediasi Perkara',
  PENDAFTARAN_HKI: 'Pendaftaran HKI',
  PRO_BONO: 'Bantuan Hukum Pro Bono',
};

function statusBadge(status) {
  const map = {
    DIAJUKAN: { label: 'Diajukan', bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
    DIVERIFIKASI: { label: 'Diverifikasi', bg: '#dbeafe', color: '#1e40af', border: '#bfdbfe' },
    DITUGASKAN: { label: 'Ditugaskan Kepala', bg: '#e0e7ff', color: '#3730a3', border: '#c7d2fe' },
    PROSES: { label: 'Dalam Penanganan', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
    MENUNGGU_DOKUMEN: { label: 'Menunggu Dokumen', bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
    MENUNGGU_VERIFIKASI_SEKRETARIS: { label: 'Verifikasi Sekretariat', bg: '#fff7ed', color: '#c2410c', border: '#fed7aa' },
    SELESAI: { label: 'Selesai / Tuntas', bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
    DITOLAK: { label: 'Ditolak', bg: '#fee2e2', color: '#991b1b', border: '#fecaca' },
  };
  return map[status] || { label: status, bg: '#f3f4f6', color: '#374151', border: '#e5e7eb' };
}

export default function ConsultantCasesClient({ cases = [], user }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('ACTIVE');
  const [searchTerm, setSearchTerm] = useState('');

  const filterTabs = [
    {
      key: 'ACTIVE',
      label: 'Kasus Aktif',
      count: cases.filter((c) => ['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN', 'MENUNGGU_VERIFIKASI_SEKRETARIS'].includes(c.status)).length,
    },
    {
      key: 'WAITING_REVIEW',
      label: 'Menunggu Verifikasi Sekretariat',
      count: cases.filter((c) => c.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS').length,
    },
    {
      key: 'COMPLETED',
      label: 'Riwayat Selesai',
      count: cases.filter((c) => c.status === 'SELESAI').length,
    },
  ];

  const filteredCases = cases.filter((item) => {
    // Tab filtering
    if (activeTab === 'ACTIVE' && !['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN', 'MENUNGGU_VERIFIKASI_SEKRETARIS'].includes(item.status)) {
      return false;
    }
    if (activeTab === 'WAITING_REVIEW' && item.status !== 'MENUNGGU_VERIFIKASI_SEKRETARIS') {
      return false;
    }
    if (activeTab === 'COMPLETED' && item.status !== 'SELESAI') {
      return false;
    }

    // Search query filtering
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      item.code.toLowerCase().includes(q) ||
      (item.title && item.title.toLowerCase().includes(q)) ||
      (item.client?.name && item.client.name.toLowerCase().includes(q)) ||
      (item.sprinNumber && item.sprinNumber.toLowerCase().includes(q)) ||
      (item.serviceType && item.serviceType.toLowerCase().includes(q))
    );
  });

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', paddingBottom: 60 }}>
      {/* Page Header */}
      <div style={{ marginBottom: 20 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          SOP-02: Manajemen Penugasan Petugas / Petugas & Pelayanan Hukum
        </span>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a', margin: '4px 0 8px' }}>
          Daftar Kasus Ditugaskan oleh Kepala LKBH
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: '#64748b' }}>
          Daftar perkara resmi yang telah didisposisikan oleh Kepala LKBH STHM melalui Surat Perintah (SPRIN). Klik perkara untuk membuka workspace penanganan, menyusun arahan, dan mengunggah dokumen hasil penyelesaian perkara.
        </p>
      </div>

      {/* Template Surat Kuasa Khusus (SKK) — Lampiran E */}
      <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '14px 18px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#166534' }}>
            Template Resmi Surat Kuasa Khusus (SKK) — Lampiran E LKBH STHM
          </div>
          <div style={{ fontSize: 12, color: '#15803d', marginTop: 2 }}>
            Unduh format baku Surat Kuasa Khusus (.docx) untuk pendampingan perkara Perdata maupun Pidana/Militer.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a
            href="/templates/Template_Surat_Kuasa_Khusus_Perdata_LKBH_STHM.docx"
            download
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 8, background: '#15803d', color: '#fff', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}
          >
            <Download size={14} /> Unduh Template SKK Perdata (.docx)
          </a>
          <a
            href="/templates/Template_Surat_Kuasa_Khusus_Pidana_LKBH_STHM.docx"
            download
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 8, background: '#fff', border: '1px solid #15803d', color: '#15803d', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}
          >
            <Download size={14} /> Unduh Template SKK Pidana (.docx)
          </a>
        </div>
      </div>

      {/* Control Bar: Search & Filter Tabs */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '16px 20px', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {filterTabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 14px',
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: '1px solid',
                    borderColor: isActive ? 'var(--primary, #3b4a2e)' : '#e2e8f0',
                    background: isActive ? 'var(--primary, #3b4a2e)' : '#f8fafc',
                    color: isActive ? '#fff' : '#475569',
                    transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease',
                  }}
                >
                  {tab.label}
                  <span
                    style={{
                      background: isActive ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                      color: isActive ? '#fff' : '#334155',
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 999,
                    }}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search box */}
          <div style={{ position: 'relative', minWidth: 260 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari kode, klien, sprin..."
              style={{
                width: '100%',
                padding: '8px 12px 8px 36px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>
      </div>

      {/* Cases List — 2-level Grouped by Client */}
      <GroupedCaseAccordion
        cases={filteredCases}
        groupByUser={true}
        enableFilters={false}
        pendingMode="CONSULTANT"
        emptyMessage={
          searchTerm
            ? 'Tidak ditemukan perkara yang sesuai dengan kata kunci pencarian Anda.'
            : 'Belum ada kasus pada kategori filter ini.'
        }
        renderDetail={(item) => {
          const isLitigasi = item.caseCategory
            ? item.caseCategory === 'LITIGASI'
            : item.serviceType && item.serviceType !== 'KONSULTASI_HUKUM';
          return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 12, color: '#475569' }}>
              {item.sprinNumber && <span><strong>SPRIN:</strong> {item.sprinNumber}</span>}
              <span><strong>Kategori:</strong> {isLitigasi ? 'Litigasi' : 'Non-Litigasi'}</span>
              <span><strong>Layanan:</strong> Pro Bono</span>
              <span><strong>Diajukan:</strong> {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(item.createdAt))}</span>
              {item.documents?.length > 0 && <span><strong>Berkas:</strong> {item.documents.length} Dokumen</span>}
            </div>
            {item.description && (
              <p style={{ margin: 0, fontSize: 12, color: '#475569', lineHeight: 1.55 }}>{item.description}</p>
            )}
            {item.closingRejectionReason && item.status === 'PROSES' && (
              <div style={{ padding: '8px 12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, fontSize: 12, color: '#991b1b' }}>
                <strong>Catatan Revisi Sekretaris:</strong> &ldquo;{item.closingRejectionReason}&rdquo;
              </div>
            )}
            {item.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS' && (
              <div style={{ padding: '8px 12px', background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 6, fontSize: 12, color: '#9a3412' }}>
                Dokumen hasil <strong>&ldquo;{item.closingDocName || 'Dokumen Hasil'}&rdquo;</strong> sedang ditelaah Sekretariat.
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => router.push(`/consultant/kasus/${item.id}`)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 14px',
                  borderRadius: 6,
                  border: 'none',
                  background: 'var(--primary, #3b4a2e)',
                  color: '#fff',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Buka Kasus <ArrowRight size={14} />
              </button>
            </div>
          </div>
          );
        }}
      />
    </div>
  );
}
