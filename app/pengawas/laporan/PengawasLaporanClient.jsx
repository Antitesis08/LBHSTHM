'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Send, History, FileText } from 'lucide-react';
import SendAuditReportForm from '../../../src/components/SendAuditReportForm';
import FileActionButtons from '../../../src/components/FileActionButtons';

export default function PengawasLaporanClient({ reports = [] }) {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState('SEND');

  return (
    <div className="cust-page">
      <div className="cust-header-row">
        <div>
          <p className="cust-eyebrow">Dewan Pengawas · Pelaporan Resmi ke Pimpinan</p>
          <h1 className="cust-title">Pengiriman Laporan Hasil Pengawasan</h1>
          <p className="cust-subtitle">
            Unggah file cetakan hasil pengawasan atau aduan audit untuk dikirimkan ke Ketua Pembina dan/atau Kepala LKBH STHM.
          </p>
        </div>
        <span className="cust-case-code" style={{ fontSize: 'var(--fs-sm)' }}>
          {reports.length} Laporan Terkirim
        </span>
      </div>

      {/* Sliding Pill Tabs (Forest Cream) */}
      <div className="cust-tabs-bar" style={{ marginBottom: 0, alignSelf: 'flex-start' }} role="tablist" aria-label="Tab Laporan Pengawas">
        {[
          { key: 'SEND', label: 'Kirim Laporan Pengawasan', icon: Send },
          { key: 'HISTORY', label: `Riwayat Terkirim (${reports.length})`, icon: History },
        ].map((tab) => {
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
                  layoutId="pengawas-laporan-tab"
                  className="cust-tab-pill-bg"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 32 }
                  }
                />
              )}
              <tab.icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'SEND' ? (
        <SendAuditReportForm />
      ) : (
        <div className="ui-table-card">
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                  <th style={{ minWidth: 280 }}>Judul &amp; Catatan Laporan</th>
                  <th style={{ minWidth: 210 }}>Tujuan Pengiriman</th>
                  <th style={{ minWidth: 160 }}>Tanggal Kirim</th>
                  <th style={{ textAlign: 'center', minWidth: 170 }}>Berkas</th>
                </tr>
              </thead>
              <tbody>
                {reports.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
                      <FileText size={26} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
                      Belum ada file laporan hasil pengawasan yang dikirim.
                    </td>
                  </tr>
                ) : (
                  reports.map((r, idx) => (
                    <tr key={r.id}>
                      <td className="ui-table-num">{idx + 1}</td>
                      <td style={{ maxWidth: 420 }}>
                        <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-base)' }}>{r.title}</div>
                        {r.fileName && (
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-brand)', marginTop: 2, fontWeight: 500 }}>
                            {r.fileName}
                          </div>
                        )}
                        {r.notes && (
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', marginTop: 5, lineHeight: 1.55 }}>
                            {r.notes}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {r.sentToPembina && (
                            <span style={{ padding: '3px 9px', borderRadius: 6, background: 'var(--bg-tint-green)', border: '1px solid var(--border-brand)', color: 'var(--txt-primary)', fontSize: 'var(--fs-xs)', fontWeight: 600 }}>
                              Ketua Pembina STHM
                            </span>
                          )}
                          {r.sentToKepala && (
                            <span style={{ padding: '3px 9px', borderRadius: 6, background: 'var(--status-warning-bg)', border: '1px solid var(--status-warning-border)', color: 'var(--txt-warning)', fontSize: 'var(--fs-xs)', fontWeight: 600 }}>
                              Kepala LKBH STHM
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ color: 'var(--txt-muted)', fontSize: 'var(--fs-xs)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                        {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
                          new Date(r.createdAt)
                        )}
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        {r.fileUrl ? (
                          <FileActionButtons
                            fileUrl={r.fileUrl}
                            fileName={r.fileName || 'Laporan_Pengawasan.pdf'}
                            previewLabel="Preview"
                            downloadLabel="Unduh"
                            variant="green"
                          />
                        ) : (
                          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>Tanpa PDF</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
