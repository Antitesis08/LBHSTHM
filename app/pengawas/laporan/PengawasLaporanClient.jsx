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
        <span className="cust-case-code" style={{ fontSize: 13 }}>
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
                  <th className="ui-table-num" style={{ color: 'var(--cream-text)' }}>No</th>
                  <th style={{ minWidth: 280 }}>Judul &amp; Catatan Laporan</th>
                  <th style={{ minWidth: 210 }}>Tujuan Pengiriman</th>
                  <th style={{ minWidth: 160 }}>Tanggal Kirim</th>
                  <th style={{ textAlign: 'center', minWidth: 170 }}>Berkas</th>
                </tr>
              </thead>
              <tbody>
                {reports.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--muted)' }}>
                      <FileText size={26} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
                      Belum ada file laporan hasil pengawasan yang dikirim.
                    </td>
                  </tr>
                ) : (
                  reports.map((r, idx) => (
                    <tr key={r.id}>
                      <td className="ui-table-num">{idx + 1}</td>
                      <td style={{ maxWidth: 420 }}>
                        <div style={{ fontWeight: 600, color: 'var(--ink)', fontSize: 14 }}>{r.title}</div>
                        {r.fileName && (
                          <div style={{ fontSize: 12, color: 'var(--forest-surface)', marginTop: 2, fontWeight: 500 }}>
                            {r.fileName}
                          </div>
                        )}
                        {r.notes && (
                          <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 5, lineHeight: 1.55 }}>
                            {r.notes}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {r.sentToPembina && (
                            <span style={{ padding: '3px 9px', borderRadius: 6, background: '#EDF5F0', border: '1px solid #B8D4C4', color: '#0F2A24', fontSize: 11.5, fontWeight: 600 }}>
                              Ketua Pembina STHM
                            </span>
                          )}
                          {r.sentToKepala && (
                            <span style={{ padding: '3px 9px', borderRadius: 6, background: '#FDF8EC', border: '1px solid #E5D2A3', color: '#7A5312', fontSize: 11.5, fontWeight: 600 }}>
                              Kepala LKBH STHM
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ color: 'var(--muted)', fontSize: 12.5, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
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
                          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Tanpa PDF</span>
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
