'use client';

import { useState } from 'react';
import Link from 'next/link';
import FileActionButtons from '../../../src/components/FileActionButtons';
import {
  GraduationCap,
  Scale,
  FileText,
  Calendar,
  Eye,
  CheckCircle2,
  Clock,
  UserCheck,
  Download,
  AlertCircle,
  ExternalLink
} from 'lucide-react';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

export default function ParalegalDashboardClient({ cases, user }) {
  const [selectedCase, setSelectedCase] = useState(null);
  const completedCount = cases.filter((c) => c.status === 'SELESAI').length;
  const activeCount = Math.max(0, cases.length - completedCount);
  const totalHearings = cases.reduce((sum, c) => sum + (c.hearings?.length || 0), 0);
  const totalDocs = cases.reduce((sum, c) => sum + (c.documents?.length || 0), 0);

  const statusBadge = (st) => {
    switch (st) {
      case 'DIPROSES':
        return { label: 'Dalam Pendampingan', bg: '#eff6ff', color: '#1d4ed8' };
      case 'SELESAI':
        return { label: 'Perkara Selesai', bg: '#f0fdf4', color: '#15803d' };
      case 'DITUGASKAN':
        return { label: 'Petugas Ditugaskan', bg: '#fefce8', color: '#a16207' };
      case 'DIVERIFIKASI':
        return { label: 'Terverifikasi (LO Siap)', bg: '#faf5ff', color: '#7e22ce' };
      default:
        return { label: st, bg: '#f1f5f9', color: '#475569' };
    }
  };

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px 80px' }}>
      {/* Header Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)',
          color: '#fff',
          borderRadius: 12,
          padding: '24px 28px',
          marginBottom: 24,
          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <GraduationCap size={22} color="#93c5fd" />
          <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#93c5fd' }}>
            Portal Paralegal Tersertifikasi LKBH STHM
          </span>
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 6px', fontFamily: 'Space Grotesk' }}>
          Selamat Datang, {user?.name || 'Paralegal Tersertifikasi'}
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#e0e7ff', maxWidth: 680, lineHeight: 1.5 }}>
          Ruang kerja paralegal tersertifikasi (tenaga bantuan hukum non-sarjana yang memiliki sertifikasi hukum sah dan pengetahuan hukum) untuk asistensi advokasi, penelaahan alat bukti, dan pendampingan sidang di bawah supervisi petugas LKBH STHM.
        </p>
      </div>

      {/* Chart.js Metrics */}
      <DashboardChartSection
        title="Ringkasan Aktivitas Asistensi Paralegal"
        charts={[
          {
            title: 'Aktivitas Asistensi Paralegal Tersertifikasi',
            type: 'bar',
            labels: ['Kasus Aktif', 'Kasus Selesai', 'Agenda Sidang', 'Berkas Perkara'],
            values: [activeCount, completedCount, totalHearings, totalDocs],
            colors: ['#1d4ed8', '#16a34a', '#d97706', '#7c3aed'],
          },
        ]}
        highlights={[
          { label: 'Perkara Asistensi', value: cases.length, accent: '#1e3a8a' },
          { label: 'Agenda Sidang', value: totalHearings, accent: '#d97706' },
          { label: 'Status Sertifikasi', value: 'Aktif', accent: '#15803d' },
        ]}
      />

      {/* Case List — 2-level Grouped by Client */}
      <h2 style={{ fontSize: 18, fontWeight: 800, margin: '0 0 14px', fontFamily: 'Space Grotesk' }}>
        Daftar Perkara yang Ditugaskan
      </h2>

      <GroupedCaseAccordion
        cases={cases}
        groupByUser={true}
        pendingMode="PARALEGAL"
        emptyMessage="Belum ada perkara yang ditugaskan kepada Anda."
        renderRightSummary={(c) => `${c.documents?.length || 0} Berkas`}
        renderDetail={(c) => {
          const pdfUrl = c.powerOfAttorneyUrl
            ? c.powerOfAttorneyUrl.startsWith('/') || c.powerOfAttorneyUrl.startsWith('http')
              ? c.powerOfAttorneyUrl
              : `/${c.powerOfAttorneyUrl}`
            : '';
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12, color: '#475569' }}>
                <div>Klien: <strong>{c.client?.name}</strong> ({c.client?.phone || '-'})</div>
                {c.consultant && <div>Petugas Pembimbing: <strong>{c.consultant.user.name}</strong></div>}
                <div>Dokumen: <strong>{c.documents?.length || 0} Berkas</strong></div>
              </div>
              {pdfUrl && (
                <details style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 8, padding: '8px 12px' }}>
                  <summary style={{ cursor: 'pointer', fontSize: 12, fontWeight: 700, color: '#15803d', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span>Preview PDF Surat Perintah / Surat Kuasa ({c.sprinNumber || 'SPRIN'})</span>
                    <FileActionButtons
                      fileUrl={pdfUrl}
                      fileName={`Surat_Tugas_${c.sprinNumber || c.code}.pdf`}
                      previewLabel="Preview Layar Penuh"
                      downloadLabel="Unduh PDF"
                      variant="green"
                    />
                  </summary>
                  <div style={{ marginTop: 10 }}>
                    <iframe
                      src={pdfUrl}
                      title={`Surat Tugas ${c.code}`}
                      style={{ width: '100%', height: 280, border: '1px solid #bbf7d0', borderRadius: 8, background: '#fff' }}
                    />
                  </div>
                </details>
              )}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setSelectedCase(c)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#fff', border: '1px solid #cbd5e1', padding: '7px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  <Eye size={14} /> Telaah Berkas ({c.documents?.length || 0})
                </button>
                <Link
                  href="/paralegal/observasi"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--olive, #3b4a2e)', color: '#fff', textDecoration: 'none', padding: '7px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}
                >
                  <Calendar size={14} /> Catatan Sidang
                </Link>
              </div>
            </div>
          );
        }}
      />

      {/* Modal Telaah Berkas */}
      {selectedCase && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            zIndex: 1000
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: 24,
              maxWidth: 650,
              width: '100%',
              maxHeight: '85vh',
              overflowY: 'auto',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--olive, #3b4a2e)' }}>
                  {selectedCase.code}
                </span>
                <h3 style={{ margin: '2px 0 0', fontSize: 18, fontWeight: 700 }}>
                  Telaah Berkas & Alat Bukti Perkara
                </h3>
              </div>
              <button
                onClick={() => setSelectedCase(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#657068', fontSize: 18, fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, marginBottom: 16, fontSize: 13 }}>
              <strong>Uraian / Kronologi Kasus:</strong>
              <p style={{ margin: '4px 0 0', color: '#475569', lineHeight: 1.5 }}>
                {selectedCase.description || 'Tidak ada deskripsi tambahan.'}
              </p>
            </div>

            <h4 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700 }}>
              Daftar Dokumen Resmi & Bukti Klien
            </h4>

            {selectedCase.documents?.length === 0 ? (
              <div style={{ padding: 14, background: '#f9fafb', borderRadius: 6, fontSize: 12, color: '#6b7280', textAlign: 'center' }}>
                Belum ada dokumen yang diunggah.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {selectedCase.documents.map((doc) => (
                  <div
                    key={doc.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 14px',
                      background: '#fff',
                      border: '1px solid #e2e8f0',
                      borderRadius: 6
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <FileText size={18} color="#2563eb" />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{doc.fileName}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>
                          Kategori: {doc.fileType || 'Dokumen Kasus'} · {doc.fileSize ? `${Math.round(doc.fileSize / 1024)} KB` : ''}
                        </div>
                      </div>
                    </div>

                    <FileActionButtons
                      docId={doc.id}
                      fileUrl={doc.fileUrl}
                      fileName={doc.fileName}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
