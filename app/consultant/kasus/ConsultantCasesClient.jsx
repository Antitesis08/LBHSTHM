'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  FileText,
  ArrowRight,
  Download,
  Calendar,
  FolderOpen,
  Scale,
  AlertCircle,
  Clock,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

export default function ConsultantCasesClient({ cases = [] }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('ACTIVE');

  const filterTabs = useMemo(
    () => [
      {
        key: 'ACTIVE',
        label: 'Kasus Aktif',
        icon: ClipboardList,
        count: cases.filter((c) =>
          ['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN', 'MENUNGGU_VERIFIKASI_SEKRETARIS'].includes(c.status)
        ).length,
      },
      {
        key: 'WAITING_REVIEW',
        label: 'Verifikasi Sekretariat',
        icon: Clock,
        count: cases.filter((c) => c.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS').length,
      },
      {
        key: 'COMPLETED',
        label: 'Riwayat Selesai',
        icon: CheckCircle2,
        count: cases.filter((c) => c.status === 'SELESAI').length,
      },
    ],
    [cases]
  );

  const tabCases = useMemo(() => {
    return cases.filter((item) => {
      if (
        activeTab === 'ACTIVE' &&
        !['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN', 'MENUNGGU_VERIFIKASI_SEKRETARIS'].includes(item.status)
      ) {
        return false;
      }
      if (activeTab === 'WAITING_REVIEW' && item.status !== 'MENUNGGU_VERIFIKASI_SEKRETARIS') {
        return false;
      }
      if (activeTab === 'COMPLETED' && item.status !== 'SELESAI') {
        return false;
      }
      return true;
    });
  }, [cases, activeTab]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Clean Page Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Daftar Kasus Ditugaskan</h1>
          <p className="cust-page-sub">
            Perkara resmi yang didisposisikan oleh Kepala LKBH STHM melalui Surat Perintah (SPRIN). Klik Detail untuk meninjau atau membuka workspace penanganan.
          </p>
        </div>
      </div>

      {/* Compact 1-Row SKK Template Banner (Dignified Emerald) */}
      <div
        style={{
          background: 'var(--success-bg, #ECFDF3)',
          border: '1px solid var(--success-border, #A7D7B8)',
          borderRadius: 10,
          padding: '12px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <FileText size={18} color="#15803D" style={{ flexShrink: 0 }} />
          <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-success)', lineHeight: 1.45 }}>
            <strong>Template Surat Kuasa Khusus (SKK) — Lampiran E:</strong> Unduh format baku (.docx) untuk pendampingan Perdata maupun Pidana/Militer.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flexShrink: 0 }}>
          <a
            href="/templates/Template_Surat_Kuasa_Khusus_Perdata_LKBH_STHM.docx"
            download
            className="btn-primary"
            style={{ height: 34, padding: '0 12px', fontSize: 'var(--fs-xs)', borderRadius: 8 }}
          >
            <Download size={13} /> SKK Perdata (.docx)
          </a>
          <a
            href="/templates/Template_Surat_Kuasa_Khusus_Pidana_LKBH_STHM.docx"
            download
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              height: 34,
              padding: '0 12px',
              borderRadius: 8,
              background: 'var(--bg-card)',
              border: '1px solid var(--brand-primary)',
              color: 'var(--txt-brand)',
              fontSize: 'var(--fs-xs)',
              fontWeight: 600,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            <Download size={13} /> SKK Pidana (.docx)
          </a>
        </div>
      </div>

      {/* 3 Sliding Tabs */}
      <div className="cust-tabs-bar" role="tablist">
        {filterTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`cust-tab-btn${active ? ' is-active' : ''}`}
            >
              {active && (
                <motion.span
                  layoutId="consultantCasesTab"
                  className="cust-tab-pill-bg"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <Icon size={15} />
              <span>
                {tab.label} ({tab.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Cases List — Standard Filter Bar + Per-Client Collapsible Tables */}
      <GroupedCaseAccordion
        cases={tabCases}
        groupByUser={true}
        enableFilters={true}
        pendingMode="CONSULTANT"
        emptyMessage="Belum ada kasus pada kategori tab ini."
        renderDetail={(item) => {
          const isLitigasi = item.caseCategory
            ? item.caseCategory === 'LITIGASI'
            : item.serviceType && item.serviceType !== 'KONSULTASI_HUKUM';

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Top Action Bar inside Drawer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                  Ringkasan Perkara &amp; Akses Workspace
                </span>
                <button
                  type="button"
                  onClick={() => router.push(`/consultant/kasus/${item.id}`)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 15px',
                    borderRadius: 8,
                    border: '1px solid var(--brand-primary)',
                    background: 'var(--brand-primary)',
                    color: 'var(--txt-on-dark)',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Buka Workspace Kasus <ArrowRight size={14} />
                </button>
              </div>

              {/* Highlight Info Card */}
              <div
                className="ui-card"
                style={{
                  padding: '14px 16px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: 14,
                }}
              >
                <div>
                  <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                    <Scale size={13} /> Kategori &amp; Layanan
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    {isLitigasi ? 'Litigasi' : 'Non-Litigasi'} · Pro Bono
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                    <Calendar size={13} /> Tanggal Pengajuan
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(item.createdAt))}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                    <FolderOpen size={13} /> SPRIN &amp; Berkas
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    {item.sprinNumber || 'SPRIN Terbit'} · {item.documents?.length || 0} Berkas
                  </div>
                </div>
              </div>

              {item.closingRejectionReason && item.status === 'PROSES' && (
                <div
                  style={{
                    padding: '11px 14px',
                    background: 'var(--status-danger-bg)',
                    border: '1px solid var(--status-danger-border)',
                    borderRadius: 8,
                    fontSize: 'var(--fs-sm)',
                    color: 'var(--txt-danger)',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                  }}
                >
                  <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong>Catatan Revisi Sekretaris:</strong> &ldquo;{item.closingRejectionReason}&rdquo;
                  </div>
                </div>
              )}

              {item.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS' && (
                <div
                  style={{
                    padding: '11px 14px',
                    background: 'var(--status-warning-bg)',
                    border: '1px solid var(--status-warning-border)',
                    borderRadius: 8,
                    fontSize: 'var(--fs-sm)',
                    color: 'var(--txt-warning)',
                  }}
                >
                  Dokumen hasil <strong>&ldquo;{item.closingDocName || 'Dokumen Hasil'}&rdquo;</strong> sedang ditelaah oleh Sekretariat.
                </div>
              )}

              {item.description && (
                <div className="ui-card" style={{ padding: '14px 16px' }}>
                  <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)', marginBottom: 6 }}>
                    Uraian / Kronologi Perkara
                  </div>
                  <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                    {item.description}
                  </p>
                </div>
              )}
            </div>
          );
        }}
      />
    </div>
  );
}
