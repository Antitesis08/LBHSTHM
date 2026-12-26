'use client';

import Link from 'next/link';
import {
  Calendar,
  FileText,
  ShieldCheck,
  UserCheck,
  User,
  FolderOpen,
  ArrowUpRight,
} from 'lucide-react';
import FileActionButtons from '../../../src/components/FileActionButtons';
import SafePdfIframe from '../../../src/components/SafePdfIframe';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';
import DocumentList from '../../../src/components/DocumentList';

export default function ParalegalDashboardClient({ cases = [], user }) {
  const completedCount = cases.filter((c) => c.status === 'SELESAI').length;
  const activeCount = Math.max(0, cases.length - completedCount);
  const totalHearings = cases.reduce((sum, c) => sum + (c.hearings?.length || 0), 0);
  const totalDocs = cases.reduce((sum, c) => sum + (c.documents?.length || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Clean Page Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">
            Ruang Kerja Asistensi — {user?.name || 'Paralegal Tersertifikasi'}
          </h1>
          <p className="cust-page-sub">
            Asistensi advokasi, penelaahan alat bukti, dan observasi persidangan di bawah supervisi Petugas LKBH STHM.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 12px',
              borderRadius: 8,
              background: 'var(--success-bg, #ECFDF3)',
              color: 'var(--txt-success)',
              border: '1px solid var(--success-border, #A7D7B8)',
              fontSize: 'var(--fs-xs)',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            <ShieldCheck size={15} strokeWidth={2} />
            Sertifikasi: Aktif
          </span>
          <Link
            href="/paralegal/observasi"
            className="btn-primary"
          >
            <Calendar size={15} strokeWidth={1.9} />
            Observasi Kasus
          </Link>
        </div>
      </div>

      {/* Ringkasan Aktivitas (Forest Cream Chart) */}
      <DashboardChartSection
        title="Ringkasan Aktivitas Asistensi"
        charts={[
          {
            title: 'Distribusi Aktivitas Paralegal Tersertifikasi',
            type: 'bar',
            labels: ['Kasus Aktif', 'Kasus Selesai', 'Agenda Sidang', 'Berkas Perkara'],
            values: [activeCount, completedCount, totalHearings, totalDocs],
            colors: ['#1F4E42', '#15803D', '#B6914B', '#4B5563'],
          },
        ]}
        highlights={[
          { label: 'Perkara Asistensi', value: cases.length, accent: '#1F4E42' },
          { label: 'Agenda Sidang', value: totalHearings, accent: '#854D0E' },
          { label: 'Total Berkas', value: totalDocs, accent: '#15803D' },
        ]}
      />

      {/* Daftar Perkara yang Ditugaskan */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ fontSize: 'var(--fs-lg)', fontWeight: 700, margin: 0, color: 'var(--txt-primary)' }}>
              Daftar Perkara yang Ditugaskan
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>
              Klik tombol Detail pada perkara untuk menelaah kronologi, Surat Perintah, dan seluruh alat bukti.
            </p>
          </div>
        </div>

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
            const docsCount = c.documents?.length || 0;
            const hearingsCount = c.hearings?.length || 0;

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Top Action Bar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                    Ringkasan &amp; Telaah Berkas Perkara
                  </span>
                  <Link
                    href="/paralegal/observasi"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      textDecoration: 'none',
                      padding: '8px 14px',
                      borderRadius: 8,
                      background: 'var(--forest-deep)',
                      color: 'var(--txt-on-dark)',
                      fontSize: 'var(--fs-sm)',
                      fontWeight: 600,
                    }}
                  >
                    <Calendar size={14} /> Buka Observasi Kasus <ArrowUpRight size={14} />
                  </Link>
                </div>

                {/* 2x2 Highlight Info Card */}
                <div
                  className="ui-card"
                  style={{
                    padding: '14px 16px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                    gap: 14,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                      <User size={13} /> Pemohon
                    </div>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                      {c.client?.name || '-'}
                    </div>
                    {c.client?.phone && (
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                        {c.client.phone}
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                      <UserCheck size={13} /> Petugas Pembimbing
                    </div>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                      {c.consultant?.user?.name || 'Belum ditugaskan'}
                    </div>
                    {c.sprinNumber && (
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                        {c.sprinNumber}
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                      <FolderOpen size={13} /> Dokumen &amp; Agenda
                    </div>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                      {docsCount} Berkas · {hearingsCount} Agenda
                    </div>
                  </div>
                </div>

                {/* Uraian / Kronologi Kasus */}
                {c.description && (
                  <div className="ui-card" style={{ padding: '14px 16px' }}>
                    <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)', marginBottom: 6 }}>
                      Uraian / Kronologi Kasus
                    </div>
                    <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                      {c.description}
                    </p>
                  </div>
                )}

                {/* Surat Perintah (SPRIN) */}
                {pdfUrl && (
                  <div
                    className="ui-card"
                    style={{
                      padding: '12px 16px',
                      background: 'var(--success-bg, #ECFDF3)',
                      borderColor: 'var(--success-border, #A7D7B8)',
                    }}
                  >
                    <details>
                      <summary
                        style={{
                          cursor: 'pointer',
                          fontSize: 'var(--fs-sm)',
                          fontWeight: 600,
                          color: 'var(--txt-success)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <FileText size={15} /> Surat Perintah Tugas (SPRIN)
                        </span>
                        <FileActionButtons
                          fileUrl={pdfUrl}
                          fileName={`Surat_Perintah_${c.sprinNumber || c.code}.pdf`}
                          previewLabel="Preview"
                          downloadLabel="Unduh PDF"
                          variant="green"
                        />
                      </summary>
                      <div style={{ marginTop: 12 }}>
                        <SafePdfIframe
                          src={pdfUrl}
                          title={`Surat Perintah ${c.code}`}
                          style={{
                            width: '100%',
                            height: 280,
                            border: '1px solid var(--success-border, #A7D7B8)',
                            borderRadius: 8,
                          }}
                        />
                      </div>
                    </details>
                  </div>
                )}

                {/* Telaah Berkas & Alat Bukti Langsung di Drawer */}
                <div className="ui-card" style={{ padding: '14px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 8 }}>
                    <h4 style={{ margin: 0, fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                      <FileText size={16} color="var(--forest-deep)" />
                      Telaah Berkas &amp; Alat Bukti ({docsCount})
                    </h4>
                  </div>
                  <DocumentList
                    docs={c.documents || []}
                    canArchive={false}
                    hideInternalCategories={false}
                  />
                </div>
              </div>
            );
          }}
        />
      </section>
    </div>
  );
}
