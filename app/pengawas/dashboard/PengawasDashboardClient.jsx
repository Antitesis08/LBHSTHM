'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import FileActionButtons from '../../../src/components/FileActionButtons';
import DrawerQuickNav from '../../../src/components/DrawerQuickNav';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';
import {
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Send,
  X,
  CheckCircle2,
} from 'lucide-react';

export default function PengawasDashboardClient({ metrics, cases }) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedSop, setSelectedSop] = useState(null);
  const [auditNotes, setAuditNotes] = useState('');
  const [sendToPembina, setSendToPembina] = useState(true);
  const [sendToKepala, setSendToKepala] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState({ type: '', text: '', fileUrl: '' });

  const formatRupiah = (val) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const sopMatrix = [
    {
      key: 'SOP-01',
      title: 'Registrasi Buku Induk',
      summary: `${metrics.registeredCases} Terdaftar`,
      nonCompliant: cases
        .filter((c) => !c.registrationNumber)
        .map((c) => ({ ...c, issue: 'Belum tercatat Nomor Registrasi Buku Induk oleh Sekretaris.' })),
    },
    {
      key: 'SOP-02',
      title: 'Gelar Perkara & Uji Konflik',
      summary: `${metrics.conflictCheckedCases} Lolos Uji`,
      nonCompliant: cases
        .filter((c) => !c.bagkNumber || !c.conflictOfInterestCheck)
        .map((c) => {
          const issues = [];
          if (!c.bagkNumber) issues.push('Nomor BAGK belum terbit');
          if (!c.conflictOfInterestCheck) issues.push('Belum lolos uji benturan kepentingan');
          return { ...c, issue: issues.join('; ') + '.' };
        }),
    },
    {
      key: 'SOP-04',
      title: 'Keuangan Pro Bono & Lampiran F',
      summary: formatRupiah(metrics.totalExpense),
      nonCompliant: cases
        .filter((c) => !c.isProBono || (c.expenses || []).some((e) => !e.receiptUrl))
        .map((c) => {
          const issues = [];
          if (!c.isProBono) issues.push('Tidak berstatus Pro Bono (Zero Fee)');
          const missing = (c.expenses || []).filter((e) => !e.receiptUrl).length;
          if (missing > 0) issues.push(`${missing} pengeluaran belum memiliki bukti kuitansi`);
          return { ...c, issue: issues.join('; ') + '.' };
        }),
    },
    {
      key: 'SOP-06',
      title: 'Pengarsipan Dossier & LPPM',
      summary: `${metrics.archivedCases} Terarsip`,
      nonCompliant: cases
        .filter((c) => c.status === 'SELESAI' && !c.isArchived)
        .map((c) => ({ ...c, issue: 'Perkara berstatus SELESAI namun belum diarsipkan ke Dossier Permanen.' })),
    },
  ];

  const activeMatrix = sopMatrix.find((m) => m.key === selectedSop) || null;

  // Close drawer on Escape & lock scroll while open
  useEffect(() => {
    if (!activeMatrix) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedSop(null);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeMatrix]);

  const handleOpenMatrix = (key) => {
    setSelectedSop(key);
    setAuditNotes('');
    setSendToPembina(true);
    setSendToKepala(true);
    setSendResult({ type: '', text: '', fileUrl: '' });
  };

  const handleSendAuditPdf = async () => {
    if (!activeMatrix) return;
    const notesErr = validateSafeText(auditNotes, {
      label: 'Catatan tindak lanjut pengawas',
      minLength: 10,
      required: false,
    });
    if (notesErr) {
      showValidationAlert(notesErr);
      setSendResult({ type: 'error', text: notesErr, fileUrl: '' });
      return;
    }
    if (!sendToPembina && !sendToKepala) {
      const m = 'Pilih minimal satu penerima (Ketua Pembina atau Kepala LKBH).';
      showValidationAlert(m);
      setSendResult({ type: 'error', text: m, fileUrl: '' });
      return;
    }
    setSending(true);
    setSendResult({ type: '', text: '', fileUrl: '' });
    try {
      const res = await fetch('/api/audit/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sopKey: activeMatrix.key,
          notes: auditNotes,
          sentToPembina: sendToPembina,
          sentToKepala: sendToKepala,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim PDF hasil audit.');
      setSendResult({
        type: 'success',
        text: `PDF hasil audit ${activeMatrix.key} (${data.findingsCount} temuan) berhasil dibuat & dikirim ke penerima terpilih.`,
        fileUrl: data.report?.fileUrl || '',
      });
      setAuditNotes('');
    } catch (err) {
      setSendResult({ type: 'error', text: err.message || 'Terjadi kesalahan koneksi.', fileUrl: '' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="cust-page">
      {/* 1. Clean Header Bar */}
      <div className="cust-header-row">
        <div>
          <p className="cust-eyebrow">Dewan Pengawas LKBH STHM · Pasal 18 Bab VII AD/ART</p>
          <h1 className="cust-title">Audit Pengawasan &amp; Integritas</h1>
          <p className="cust-subtitle">
            Supervisi kepatuhan SOP AD/ART, jaminan bantuan hukum cuma-cuma (zero fee), dan pelaporan audit ke pimpinan.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 12px',
              borderRadius: 999,
              background: 'var(--status-success-bg)',
              border: '1px solid var(--status-success-border)',
              color: 'var(--txt-success)',
              fontSize: 'var(--fs-xs)',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            <ShieldCheck size={15} /> Zero-Fee 100% Patuh
          </span>
          <Link href="/pengawas/kepatuhan" className="cust-primary-cta">
            Audit Per Perkara <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      {/* 2. Grafik Kepatuhan SOP */}
      <DashboardChartSection
        title="Visualisasi Kepatuhan SOP AD/ART"
        style={{ marginBottom: 0 }}
        charts={[
          {
            title: 'Capaian Kepatuhan SOP',
            type: 'bar',
            labels: ['Registrasi', 'BAGK', 'Bebas Konflik', 'Paralegal', 'Dossier'],
            values: [
              metrics.registeredCases,
              metrics.bagkCases,
              metrics.conflictCheckedCases,
              metrics.paralegalAssistedCases,
              metrics.archivedCases,
            ],
            colors: ['#1F4E42', '#2E6B52', '#52806A', '#C59A3B', '#0F2A24'],
          },
          {
            title: 'Skor Kepatuhan (%)',
            type: 'doughnut',
            labels: ['Patuh SOP (%)', 'Belum Patuh (%)'],
            values: [metrics.sopCompliancePct, Math.max(0, 100 - metrics.sopCompliancePct)],
            colors: ['#15803D', '#E5DDD0'],
          },
        ]}
        highlights={[
          { label: 'Skor SOP', value: `${metrics.sopCompliancePct}%`, accent: '#166534' },
          { label: 'Total Perkara', value: metrics.totalCases, accent: '#0F2A24' },
          { label: 'Arsip Dossier', value: metrics.archivedCases, accent: '#0F2A24', href: '/arsip-dossier' },
          {
            label: 'Kepuasan Klien',
            value: metrics.ratingCount > 0 ? `${metrics.averageRating}/5 (${metrics.ratingCount})` : 'Belum ada',
            accent: '#8A671F',
            href: '/rating-klien',
          },
        ]}
      />

      {/* 3. Matriks 4 SOP (2x2 Ringkas — klik buka Slide-Over Drawer) */}
      <section className="ui-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, margin: 0, fontFamily: 'Poppins, sans-serif', color: 'var(--txt-primary)' }}>
              Matriks Supervisi 4 SOP Utama
            </h2>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
              Klik kartu SOP untuk meninjau daftar temuan dan mengirim PDF hasil audit ke pimpinan
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 14 }}>
          {sopMatrix.map((item) => {
            const hasViolation = item.nonCompliant.length > 0;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleOpenMatrix(item.key)}
                className="ui-card-interactive-lift"
                style={{
                  textAlign: 'left',
                  border: `1.5px solid ${hasViolation ? '#F3C6C6' : 'var(--card-border)'}`,
                  borderLeft: `4px solid ${hasViolation ? 'var(--status-danger-solid)' : 'var(--status-success-solid)'}`,
                  background: 'var(--paper)',
                  borderRadius: 12,
                  padding: '16px 18px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  boxShadow: 'var(--card-shadow)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className={`ui-sop-code-badge ${hasViolation ? 'is-fail' : 'is-pass'}`}>
                    {item.key}
                  </span>
                  <span
                    style={{
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 600,
                      padding: '3px 9px',
                      borderRadius: 6,
                      background: hasViolation ? 'var(--status-danger-bg)' : 'var(--status-success-bg)',
                      color: hasViolation ? 'var(--txt-danger)' : 'var(--txt-success)',
                      border: `1px solid ${hasViolation ? 'var(--status-danger-border)' : 'var(--status-success-border)'}`,
                    }}
                  >
                    {hasViolation ? `${item.nonCompliant.length} Temuan` : '100% Patuh'}
                  </span>
                </div>

                <div>
                  <div style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--txt-primary)', lineHeight: 1.35 }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-brand)', marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
                    {item.summary}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid var(--line)', fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-brand)' }}>
                  <span>Periksa &amp; Kirim Audit</span>
                  <ArrowRight size={14} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Slide-Over Detail Drawer untuk Temuan SOP + Quick SOP Switcher */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {activeMatrix && (
              <motion.div
                key="sop-drawer-backdrop"
                className="ui-case-drawer-backdrop"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18 }}
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) setSelectedSop(null);
                }}
                role="dialog"
                aria-modal="true"
                aria-label={`Detail Temuan ${activeMatrix.key}`}
              >
                <DrawerQuickNav
                  items={sopMatrix}
                  currentIndex={sopMatrix.findIndex((m) => m.key === activeMatrix.key)}
                  onSelectIndex={(idx) => {
                    if (sopMatrix[idx]) handleOpenMatrix(sopMatrix[idx].key);
                  }}
                  getItemLabel={(item) => `${item.key} · ${item.title}`}
                  disabled={sending}
                />
                <motion.aside
                  key="sop-drawer-panel"
                  className="ui-case-drawer"
                  initial={prefersReducedMotion ? false : { x: '100%' }}
                  animate={{ x: 0 }}
                  exit={prefersReducedMotion ? undefined : { x: '100%' }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Forest Cream Header + Quick Switcher SOP-01..06 */}
                  <div className="ui-case-drawer-head">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {sopMatrix.map((m) => {
                          const isCurrent = m.key === activeMatrix.key;
                          return (
                            <button
                              key={m.key}
                              type="button"
                              onClick={() => handleOpenMatrix(m.key)}
                              style={{
                                padding: '4px 10px',
                                borderRadius: 7,
                                fontSize: 'var(--fs-xs)',
                                fontWeight: 600,
                                cursor: 'pointer',
                                border: `1px solid ${isCurrent ? 'var(--gold-cream)' : 'rgba(242,238,227,0.22)'}`,
                                background: isCurrent ? 'rgba(216,194,138,0.22)' : 'rgba(255,255,255,0.08)',
                                color: isCurrent ? 'var(--gold-cream)' : 'var(--cream-text)',
                              }}
                            >
                              {m.key}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedSop(null)}
                        className="ui-case-drawer-close"
                        aria-label="Tutup panel audit SOP"
                        title="Tutup (Esc)"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <div>
                      <h2 style={{ margin: 0, fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--txt-on-dark)', lineHeight: 1.35 }}>
                        {activeMatrix.key} · {activeMatrix.title}
                      </h2>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 4 }}>
                        Capaian: <strong style={{ color: 'var(--txt-on-dark)' }}>{activeMatrix.summary}</strong> ·{' '}
                        {activeMatrix.nonCompliant.length === 0
                          ? '100% Patuh (0 Temuan)'
                          : `${activeMatrix.nonCompliant.length} Perkara Belum Patuh`}
                      </div>
                    </div>
                  </div>

                  {/* Drawer Body */}
                  <div className="ui-case-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* 1. Panel Generate PDF & Kirim Hasil Audit */}
                    <div
                      style={{
                        background: 'var(--paper)',
                        border: '1.5px solid var(--card-border)',
                        borderLeft: '4px solid var(--forest-deep)',
                        borderRadius: 12,
                        padding: '16px 18px',
                        boxShadow: 'var(--card-shadow)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                        Generate PDF &amp; Kirim Hasil Audit {activeMatrix.key}
                      </div>

                      {sendResult.text && (
                        <div
                          style={{
                            padding: '10px 12px',
                            borderRadius: 8,
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            background: sendResult.type === 'error' ? 'var(--status-danger-bg)' : 'var(--status-success-bg)',
                            color: sendResult.type === 'error' ? 'var(--txt-danger)' : 'var(--txt-success)',
                            border: `1px solid ${sendResult.type === 'error' ? 'var(--status-danger-border)' : 'var(--status-success-border)'}`,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            flexWrap: 'wrap',
                          }}
                        >
                          <span>{sendResult.text}</span>
                          {sendResult.fileUrl && (
                            <FileActionButtons
                              fileUrl={sendResult.fileUrl}
                              fileName={`Laporan_Audit_${activeMatrix.key}.pdf`}
                              previewLabel="Preview PDF"
                              downloadLabel="Unduh PDF"
                              variant="green"
                            />
                          )}
                        </div>
                      )}

                      <textarea
                        rows={2}
                        value={auditNotes}
                        onChange={(e) =>
                          setAuditNotes(
                            filterSafeTextInput(e.target.value, (m) =>
                              setSendResult({ type: 'error', text: m, fileUrl: '' })
                            )
                          )
                        }
                        placeholder="Catatan atau rekomendasi tindak lanjut Dewan Pengawas (opsional)..."
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: '1.5px solid var(--card-border)',
                          fontSize: 'var(--fs-sm)',
                          boxSizing: 'border-box',
                        }}
                      />

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-secondary)' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                            <input type="checkbox" checked={sendToPembina} onChange={(e) => setSendToPembina(e.target.checked)} style={{ accentColor: 'var(--forest-deep)' }} />
                            Ketua Pembina
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                            <input type="checkbox" checked={sendToKepala} onChange={(e) => setSendToKepala(e.target.checked)} style={{ accentColor: 'var(--forest-deep)' }} />
                            Kepala LKBH
                          </label>
                        </div>

                        <button
                          type="button"
                          disabled={sending}
                          onClick={handleSendAuditPdf}
                          className="cust-primary-cta"
                          style={{ height: 38, padding: '0 14px', fontSize: 'var(--fs-sm)', cursor: sending ? 'wait' : 'pointer' }}
                        >
                          <Send size={14} /> {sending ? 'Mengirim...' : 'Generate PDF & Kirim'}
                        </button>
                      </div>
                    </div>

                    {/* 2. Daftar Temuan Ketidaksesuaian */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                        Daftar Temuan ({activeMatrix.nonCompliant.length})
                      </div>

                      {activeMatrix.nonCompliant.length === 0 ? (
                        <div
                          style={{
                            padding: 16,
                            borderRadius: 12,
                            background: 'var(--status-success-bg)',
                            border: '1px solid var(--status-success-border)',
                            color: 'var(--txt-success)',
                            fontSize: 'var(--fs-sm)',
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <CheckCircle2 size={18} />
                          <span>Seluruh perkara telah mematuhi {activeMatrix.key} ({activeMatrix.title}).</span>
                        </div>
                      ) : (
                        activeMatrix.nonCompliant.map((c) => (
                          <div
                            key={c.id}
                            style={{
                              background: 'var(--paper)',
                              border: '1px solid #F3C6C6',
                              borderLeft: '4px solid var(--status-danger-solid)',
                              borderRadius: 10,
                              padding: '13px 15px',
                              boxShadow: 'var(--card-shadow)',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px' }}>{c.code}</span>
                              <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 600, padding: '2px 8px', borderRadius: 6, background: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: '1px solid var(--status-warning-border)' }}>
                                {c.status.replaceAll('_', ' ')}
                              </span>
                            </div>
                            <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', marginTop: 6, lineHeight: 1.4 }}>
                              {c.title}
                            </div>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 3 }}>
                              Pemohon: {c.client?.name || '-'} · Petugas: {c.consultant?.user?.name || 'Belum ditugaskan'}
                            </div>
                            <div style={{ marginTop: 8, padding: '6px 10px', borderRadius: 7, background: 'var(--status-danger-bg)', color: 'var(--txt-danger)', fontSize: 'var(--fs-xs)', fontWeight: 600 }}>
                              <AlertTriangle size={12} style={{ display: 'inline', marginRight: 5, verticalAlign: 'middle' }} />
                              {c.issue}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
