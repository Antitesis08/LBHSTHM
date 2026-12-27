'use client';

import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Wallet,
  Send,
  CheckCircle2,
  RotateCcw,
  Eye,
  Upload,
  X,
  AlertCircle,
  ClipboardCheck,
  Plus,
  Clock,
  ArrowRight,
  Receipt,
} from 'lucide-react';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import ReceiptPreviewModal from '../../../src/components/ReceiptPreviewModal';
import { showToast } from '../../../src/components/GlobalToast';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';

const formatNominalInput = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};
const parseNominalDigits = (val) => String(val || '').replace(/\D/g, '');
const formatRupiah = (val) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val || 0);

const STATUS_META = {
  DISALURKAN: { label: 'Dana Disalurkan', bg: '#eff6ff', border: '#bfdbfe', color: '#1d4ed8' },
  MENUNGGU_VERIFIKASI: { label: 'Menunggu Verifikasi', bg: '#fffbeb', border: '#fcd34d', color: '#b45309' },
  PERLU_REVISI: { label: 'Perlu Revisi Petugas', bg: '#fef2f2', border: '#fca5a5', color: '#b91c1c' },
  TERVERIFIKASI: { label: 'Terverifikasi & Selesai', bg: '#f0fdf4', border: '#86efac', color: '#15803d' },
};

export default function AnggaranClient({
  initialFundings = [],
  cases = [],
  initialBalance = { totalIncome: 0, totalExpense: 0, netBalance: 0 },
  readOnly = false,
}) {
  const router = useRouter();
  const [fundings, setFundings] = useState(initialFundings);
  const [balance, setBalance] = useState(initialBalance);
  const [activeTab, setActiveTab] = useState(
    initialFundings.some((f) => f.status === 'MENUNGGU_VERIFIKASI') ? 'verifikasi' : 'penyaluran'
  );
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [previewReceipt, setPreviewReceipt] = useState(null);

  // Disbursement Modal state
  const [showDisburseModal, setShowDisburseModal] = useState(false);
  const [disbursing, setDisbursing] = useState(false);
  const [disburseForm, setDisburseForm] = useState({
    caseId: '',
    recipientId: '',
    stageLabel: 'Tahap Awal',
    amount: '',
    purpose: '',
    disbursedAt: new Date().toISOString().slice(0, 10),
  });
  const [disburseReceipt, setDisburseReceipt] = useState(null);

  // Verification Panel state
  const [selectedFundingId, setSelectedFundingId] = useState(
    initialFundings.find((f) => f.status === 'MENUNGGU_VERIFIKASI')?.id || null
  );
  const [verifyNotes, setVerifyNotes] = useState('');
  const [flaggedExpenseIds, setFlaggedExpenseIds] = useState([]);
  const [refundReceiptFile, setRefundReceiptFile] = useState(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!showDisburseModal) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setShowDisburseModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showDisburseModal]);

  const notify = (text, type = 'info') => showToast(text, type, 4500);

  const selectedCaseForDisburse = useMemo(
    () => cases.find((c) => c.id === disburseForm.caseId) || null,
    [cases, disburseForm.caseId]
  );

  const summary = useMemo(() => {
    const totalDisbursed = fundings.reduce((s, f) => s + Number(f.amount || 0), 0);
    const totalPending = fundings.filter((f) => f.status === 'MENUNGGU_VERIFIKASI').length;
    const totalRefunded = fundings.reduce((s, f) => s + Number(f.refundAmount || 0), 0);
    const totalVerified = fundings.filter((f) => f.status === 'TERVERIFIKASI').length;
    return { totalDisbursed, totalPending, totalRefunded, totalVerified };
  }, [fundings]);

  const filteredFundings = useMemo(() => {
    if (statusFilter === 'ALL') return fundings;
    return fundings.filter((f) => f.status === statusFilter);
  }, [fundings, statusFilter]);

  const openDisburseModal = (prefill = null) => {
    setDisburseReceipt(null);
    if (prefill) {
      setDisburseForm({
        caseId: prefill.caseId || '',
        recipientId: prefill.recipientId || '',
        stageLabel: prefill.stageLabel || 'Dana Susulan (Top-Up)',
        amount: prefill.amount ? String(Math.round(prefill.amount)) : '',
        purpose: prefill.purpose || '',
        disbursedAt: new Date().toISOString().slice(0, 10),
      });
    } else {
      setDisburseForm({
        caseId: '',
        recipientId: '',
        stageLabel: 'Tahap Awal',
        amount: '',
        purpose: '',
        disbursedAt: new Date().toISOString().slice(0, 10),
      });
    }
    setShowDisburseModal(true);
  };

  const handleDisburseSubmit = async (e) => {
    e.preventDefault();
    if (!disburseForm.caseId) {
      const m = 'Pilih perkara yang akan dibiayai terlebih dahulu.';
      showValidationAlert(m);
      return notify(m, 'error');
    }
    if (!disburseForm.recipientId) {
      const m = 'Pilih petugas penerima dana dari tim perkara tersebut.';
      showValidationAlert(m);
      return notify(m, 'error');
    }
    const numAmount = Number(parseNominalDigits(disburseForm.amount));
    if (!numAmount || numAmount < 1000) {
      const m = 'Nominal penyaluran dana minimal Rp 1.000.';
      showValidationAlert(m);
      return notify(m, 'error');
    }
    if (numAmount > balance.netBalance) {
      const m = `Saldo kas tidak mencukupi. Saldo tersedia saat ini ${formatRupiah(balance.netBalance)}. Catat dana masuk APBN terlebih dahulu.`;
      showValidationAlert(m);
      return notify(m, 'error');
    }
    const purposeErr = validateSafeText(disburseForm.purpose, {
      label: 'Keperluan pembiayaan perkara',
      minLength: 10,
    });
    if (purposeErr) {
      showValidationAlert(purposeErr);
      return notify(purposeErr, 'error');
    }
    if (!disburseReceipt) {
      const m = 'Bukti kuitansi penyerahan dana pembiayaan wajib diunggah.';
      showValidationAlert(m);
      return notify(m, 'error');
    }
    if (disburseReceipt.size > 5 * 1024 * 1024) {
      const m = 'Ukuran berkas kuitansi melebihi batas maksimal 5 MB.';
      showValidationAlert(m);
      return notify(m, 'error');
    }

    setDisbursing(true);
    try {
      const fd = new FormData();
      fd.append('caseId', disburseForm.caseId);
      fd.append('recipientId', disburseForm.recipientId);
      fd.append('stageLabel', disburseForm.stageLabel.trim() || 'Tahap Awal');
      fd.append('amount', String(numAmount));
      fd.append('purpose', disburseForm.purpose.trim());
      fd.append('disbursedAt', disburseForm.disbursedAt);
      fd.append('receipt', disburseReceipt);

      const res = await fetch('/api/finances/fundings', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyalurkan dana pembiayaan.');

      setFundings((prev) => [data.funding, ...prev]);
      setBalance((prev) => ({
        ...prev,
        totalExpense: prev.totalExpense + numAmount,
        netBalance: prev.netBalance - numAmount,
      }));
      setShowDisburseModal(false);
      setDisburseReceipt(null);
      notify('Dana pembiayaan perkara berhasil disalurkan dan dicatat ke Buku Kas.', 'success');
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan saat menyalurkan dana.', 'error');
    } finally {
      setDisbursing(false);
    }
  };

  const toggleFlagExpense = (expId) => {
    setFlaggedExpenseIds((prev) =>
      prev.includes(expId) ? prev.filter((id) => id !== expId) : [...prev, expId]
    );
  };

  const openVerificationCard = (fundingId) => {
    if (selectedFundingId === fundingId) {
      setSelectedFundingId(null);
      return;
    }
    setSelectedFundingId(fundingId);
    setVerifyNotes('');
    setFlaggedExpenseIds([]);
    setRefundReceiptFile(null);
  };

  const handleVerify = async (funding, decision) => {
    const totalSpent = (funding.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0);
    const remaining = Math.max(0, Number(funding.amount || 0) - totalSpent);

    if (decision === 'REQUEST_REVISION') {
      const noteErr = validateSafeText(verifyNotes, {
        label: 'Catatan perbaikan untuk petugas',
        minLength: 10,
      });
      if (noteErr) {
        showValidationAlert(noteErr);
        return notify(noteErr, 'error');
      }
    }

    if (decision === 'APPROVE' && remaining > 0 && !refundReceiptFile) {
      const m = `Terdapat sisa dana sebesar ${formatRupiah(remaining)}. Unggah bukti kuitansi pengembalian sisa dana terlebih dahulu.`;
      showValidationAlert(m);
      return notify(m, 'error');
    }

    setVerifying(true);
    try {
      const fd = new FormData();
      fd.append('decision', decision);
      fd.append('verificationNotes', verifyNotes.trim());
      fd.append('flaggedExpenseIds', JSON.stringify(flaggedExpenseIds));
      if (decision === 'APPROVE' && remaining > 0 && refundReceiptFile) {
        fd.append('refundReceipt', refundReceiptFile);
      }

      const res = await fetch(`/api/finances/fundings/${funding.id}/verify`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses verifikasi.');

      setFundings((prev) => prev.map((item) => (item.id === funding.id ? data.funding : item)));
      if (decision === 'APPROVE' && data.refundRecorded > 0) {
        setBalance((prev) => ({
          ...prev,
          totalIncome: prev.totalIncome + data.refundRecorded,
          netBalance: prev.netBalance + data.refundRecorded,
        }));
      }
      setVerifyNotes('');
      setFlaggedExpenseIds([]);
      setRefundReceiptFile(null);
      notify(
        decision === 'APPROVE'
          ? 'Laporan pengeluaran berhasil diverifikasi dan tercatat di pembukuan.'
          : 'Laporan pengeluaran dikembalikan kepada petugas untuk diperbaiki.',
        'success'
      );
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan saat verifikasi.', 'error');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageBreadcrumbs
        items={[
          { label: 'Ikhtisar Keuangan', href: '/bendahara/dashboard' },
          { label: 'Pembiayaan Perkara' },
        ]}
        backHref="/bendahara/dashboard"
      />

      {/* Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Pembiayaan Perkara</h1>
          <p className="cust-page-sub">
            Penyaluran dana perkara kepada petugas dengan bukti kuitansi wajib, pemantauan pengeluaran, dan verifikasi laporan akhir.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link
            href="/bendahara/dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '10px 15px',
              borderRadius: 9,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              textDecoration: 'none',
              fontSize: 13.5,
              fontWeight: 600,
            }}
          >
            Catat Dana Masuk APBN <ArrowRight size={15} />
          </Link>
          {!readOnly && (
            <button
              type="button"
              onClick={() => openDisburseModal(null)}
              className="btn-primary"
              style={{ fontSize: 14, padding: '10px 16px' }}
            >
              <Plus size={16} /> Salurkan Dana Perkara
            </button>
          )}
        </div>
      </div>

      {/* Warning if balance is 0 */}
      {!readOnly && balance.netBalance <= 0 && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 10,
            background: '#fffbeb',
            border: '1px solid #fcd34d',
            color: '#92400e',
            fontSize: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <AlertCircle size={19} style={{ flexShrink: 0 }} />
          <div>
            Saldo kas tersedia saat ini Rp 0. Catat <strong>Dana Masuk APBN</strong> beserta bukti kuitansinya di halaman Ikhtisar Keuangan sebelum menyalurkan dana perkara.
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 14,
        }}
      >
        <div className="ui-card" style={{ padding: '16px 18px', borderLeft: '4px solid #15803d' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>Saldo Kas Tersedia</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: balance.netBalance > 0 ? '#14532d' : '#b91c1c', marginTop: 4 }}>
            {formatRupiah(balance.netBalance)}
          </div>
        </div>
        <div className="ui-card" style={{ padding: '16px 18px', borderLeft: '4px solid #1d4ed8' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>Total Dana Disalurkan</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>
            {formatRupiah(summary.totalDisbursed)}
          </div>
        </div>
        <div className="ui-card" style={{ padding: '16px 18px', borderLeft: '4px solid #d97706' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>Menunggu Verifikasi</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#b45309', marginTop: 4 }}>
            {summary.totalPending} Laporan
          </div>
        </div>
        <div className="ui-card" style={{ padding: '16px 18px', borderLeft: '4px solid #0f766e' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>Sisa Dana Dikembalikan</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0f766e', marginTop: 4 }}>
            {formatRupiah(summary.totalRefunded)}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setActiveTab('penyaluran')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 18px',
            borderRadius: 10,
            fontSize: 14.5,
            fontWeight: 700,
            cursor: 'pointer',
            border: `1.5px solid ${activeTab === 'penyaluran' ? '#14532d' : '#cbd5e1'}`,
            background: activeTab === 'penyaluran' ? '#14532d' : '#ffffff',
            color: activeTab === 'penyaluran' ? '#ffffff' : '#334155',
          }}
        >
          <Send size={16} /> Penyaluran Dana ke Petugas ({fundings.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('verifikasi')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 18px',
            borderRadius: 10,
            fontSize: 14.5,
            fontWeight: 700,
            cursor: 'pointer',
            border: `1.5px solid ${activeTab === 'verifikasi' ? '#14532d' : '#cbd5e1'}`,
            background: activeTab === 'verifikasi' ? '#14532d' : '#ffffff',
            color: activeTab === 'verifikasi' ? '#ffffff' : '#334155',
          }}
        >
          <ClipboardCheck size={16} /> Verifikasi Laporan Petugas
          {summary.totalPending > 0 && (
            <span
              style={{
                padding: '2px 8px',
                borderRadius: 999,
                background: '#dc2626',
                color: '#ffffff',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              {summary.totalPending}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: PENYALURAN DANA */}
      {activeTab === 'penyaluran' && (
        <section className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '16px 20px',
              background: '#f8fafc',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0f172a' }}>
                Riwayat Penyaluran Dana Pembiayaan Perkara
              </h2>
              <p style={{ margin: '3px 0 0', fontSize: 13.5, color: '#64748b' }}>
                Setiap penyaluran wajib melampirkan bukti kuitansi dan terhubung langsung ke dashboard petugas penerima.
              </p>
            </div>
          </div>

          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Perkara &amp; Tahap</th>
                  <th>Petugas Penerima</th>
                  <th style={{ textAlign: 'right' }}>Dana Disalurkan</th>
                  <th style={{ textAlign: 'center' }}>Kuitansi</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {fundings.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 36, textAlign: 'center', color: '#64748b', fontSize: 14.5 }}>
                      Belum ada penyaluran dana perkara. Klik tombol &ldquo;Salurkan Dana Perkara&rdquo; untuk memulai.
                    </td>
                  </tr>
                ) : (
                  fundings.map((f) => {
                    const meta = STATUS_META[f.status] || STATUS_META.DISALURKAN;
                    return (
                      <tr key={f.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(f.disbursedAt))}
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>
                            {f.case?.code} — {f.case?.title}
                          </div>
                          <div style={{ fontSize: 12.5, color: '#475569', marginTop: 2 }}>
                            {f.stageLabel} · {f.purpose}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{f.recipient?.name}</div>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                          {formatRupiah(f.amount)}
                        </td>
                        <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewReceipt({
                                title: `Kuitansi Penyaluran — ${f.case?.code}`,
                                fileUrl: f.receiptUrl,
                                fileName: f.receiptName,
                                mimeType: f.receiptMime,
                              })
                            }
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              padding: '5px 11px',
                              borderRadius: 7,
                              border: '1px solid #86efac',
                              background: '#f0fdf4',
                              color: '#14532d',
                              fontSize: 13,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Eye size={14} /> Lihat
                          </button>
                        </td>
                        <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '4px 10px',
                              borderRadius: 999,
                              background: meta.bg,
                              border: `1px solid ${meta.border}`,
                              color: meta.color,
                              fontSize: 12.5,
                              fontWeight: 700,
                            }}
                          >
                            {meta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: VERIFIKASI LAPORAN PETUGAS */}
      {activeTab === 'verifikasi' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { key: 'ALL', label: 'Semua' },
              { key: 'MENUNGGU_VERIFIKASI', label: 'Menunggu Verifikasi' },
              { key: 'PERLU_REVISI', label: 'Perlu Revisi' },
              { key: 'DISALURKAN', label: 'Disalurkan' },
              { key: 'TERVERIFIKASI', label: 'Terverifikasi' },
            ].map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 999,
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: `1.5px solid ${statusFilter === pill.key ? '#14532d' : '#cbd5e1'}`,
                  background: statusFilter === pill.key ? '#f0fdf4' : '#ffffff',
                  color: statusFilter === pill.key ? '#14532d' : '#475569',
                }}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {filteredFundings.length === 0 ? (
            <div className="ui-card" style={{ padding: 36, textAlign: 'center', color: '#64748b', fontSize: 15 }}>
              Tidak ada laporan pembiayaan pada kategori status ini.
            </div>
          ) : (
            filteredFundings.map((f) => {
              const meta = STATUS_META[f.status] || STATUS_META.DISALURKAN;
              const isOpen = selectedFundingId === f.id;
              const totalSpent = (f.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0);
              const difference = Number(f.amount || 0) - totalSpent;
              const remaining = Math.max(0, difference);
              const deficit = difference < 0 ? Math.abs(difference) : 0;

              return (
                <div
                  key={f.id}
                  className="ui-card"
                  style={{
                    padding: 0,
                    overflow: 'hidden',
                    border: `1.5px solid ${f.status === 'MENUNGGU_VERIFIKASI' ? '#f59e0b' : '#cbd5e1'}`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => openVerificationCard(f.id)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      background: isOpen ? '#f8fafc' : '#ffffff',
                      padding: '16px 20px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                          {f.case?.code} — {f.case?.title}
                        </span>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: 999,
                            background: meta.bg,
                            border: `1px solid ${meta.border}`,
                            color: meta.color,
                            fontSize: 12.5,
                            fontWeight: 700,
                          }}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <div style={{ fontSize: 13.5, color: '#475569', marginTop: 4 }}>
                        Petugas: <strong>{f.recipient?.name}</strong> · Tahap: {f.stageLabel} · {(f.expenses || []).length} kuitansi pengeluaran
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 12, color: '#64748b' }}>Disalurkan</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>{formatRupiah(f.amount)}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 12, color: '#64748b' }}>Dilaporkan</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: '#1d4ed8' }}>{formatRupiah(totalSpent)}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{deficit > 0 ? 'Kekurangan' : 'Sisa Dana'}</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: deficit > 0 ? '#b91c1c' : '#15803d' }}>
                          {formatRupiah(deficit > 0 ? deficit : remaining)}
                        </div>
                      </div>
                    </div>
                  </button>

                  {isOpen && (
                    <div style={{ padding: '18px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                        <div style={{ fontSize: 14, color: '#334155' }}>
                          <strong>Keperluan Awal:</strong> {f.purpose}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewReceipt({
                              title: `Kuitansi Penyaluran Awal — ${f.case?.code}`,
                              fileUrl: f.receiptUrl,
                              fileName: f.receiptName,
                              mimeType: f.receiptMime,
                            })
                          }
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '7px 12px',
                            borderRadius: 8,
                            border: '1px solid #93c5fd',
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            fontSize: 13.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          <Receipt size={15} /> Lihat Kuitansi Penyaluran
                        </button>
                      </div>

                      {f.verificationNotes && (
                        <div style={{ padding: '11px 14px', borderRadius: 9, background: '#f8fafc', border: '1px solid #cbd5e1', fontSize: 14, color: '#1e293b' }}>
                          <strong>Catatan:</strong> {f.verificationNotes}
                        </div>
                      )}

                      {/* Expense items table */}
                      <div className="ui-table-wrap">
                        <table className="ui-table">
                          <thead>
                            <tr>
                              {!readOnly && f.status === 'MENUNGGU_VERIFIKASI' && (
                                <th style={{ width: 60, textAlign: 'center' }}>Revisi</th>
                              )}
                              <th>Tanggal</th>
                              <th>Kategori &amp; Uraian</th>
                              <th style={{ textAlign: 'center' }}>Kuitansi</th>
                              <th style={{ textAlign: 'right' }}>Nominal</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(f.expenses || []).length === 0 ? (
                              <tr>
                                <td colSpan={5} style={{ padding: 20, textAlign: 'center', color: '#64748b' }}>
                                  Belum ada rincian pengeluaran yang dicatat petugas (100% dana tersisa).
                                </td>
                              </tr>
                            ) : (
                              f.expenses.map((exp) => (
                                <tr key={exp.id}>
                                  {!readOnly && f.status === 'MENUNGGU_VERIFIKASI' && (
                                    <td style={{ textAlign: 'center' }}>
                                      <input
                                        type="checkbox"
                                        checked={flaggedExpenseIds.includes(exp.id)}
                                        onChange={() => toggleFlagExpense(exp.id)}
                                        aria-label={`Tandai perlu revisi ${exp.description}`}
                                        style={{ width: 17, height: 17, cursor: 'pointer' }}
                                      />
                                    </td>
                                  )}
                                  <td style={{ whiteSpace: 'nowrap' }}>
                                    {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(exp.expenseDate))}
                                  </td>
                                  <td>
                                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{exp.category}</div>
                                    <div style={{ fontSize: 13, color: '#475569' }}>{exp.description}</div>
                                  </td>
                                  <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                                    {exp.receiptUrl ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewReceipt({
                                            title: `Kuitansi Pengeluaran — ${exp.category}`,
                                            fileUrl: exp.receiptUrl,
                                            fileName: exp.receiptName || '',
                                            mimeType: exp.receiptMime || '',
                                          })
                                        }
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 5,
                                          padding: '5px 10px',
                                          borderRadius: 7,
                                          border: '1px solid #86efac',
                                          background: '#f0fdf4',
                                          color: '#14532d',
                                          fontSize: 13,
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        <Eye size={14} /> Lihat
                                      </button>
                                    ) : (
                                      <span style={{ color: '#b91c1c', fontSize: 12.5 }}>Tidak ada</span>
                                    )}
                                  </td>
                                  <td style={{ textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                    {formatRupiah(exp.amount)}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Refund info if already verified */}
                      {f.status === 'TERVERIFIKASI' && f.refundAmount > 0 && (
                        <div style={{ padding: '12px 16px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #86efac', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                          <div style={{ fontSize: 14, color: '#14532d', fontWeight: 700 }}>
                            Sisa Dana Dikembalikan ke Buku Kas: {formatRupiah(f.refundAmount)}
                          </div>
                          {f.refundReceiptUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewReceipt({
                                  title: `Kuitansi Pengembalian Sisa Dana — ${f.case?.code}`,
                                  fileUrl: f.refundReceiptUrl,
                                  fileName: f.refundReceiptName || '',
                                  mimeType: f.refundReceiptMime || '',
                                })
                              }
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '6px 12px',
                                borderRadius: 8,
                                background: '#14532d',
                                color: '#ffffff',
                                fontSize: 13,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              <Eye size={14} /> Lihat Kuitansi Pengembalian
                            </button>
                          )}
                        </div>
                      )}

                      {/* Top-up shortcut if deficit */}
                      {!readOnly && deficit > 0 && (
                        <div style={{ padding: '12px 16px', borderRadius: 10, background: '#fef2f2', border: '1px solid #fca5a5', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                          <div style={{ fontSize: 14, color: '#991b1b', fontWeight: 600 }}>
                            Pengeluaran petugas melebihi dana yang disalurkan sebesar <strong>{formatRupiah(deficit)}</strong>.
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              openDisburseModal({
                                caseId: f.caseId,
                                recipientId: f.recipientId,
                                stageLabel: 'Dana Susulan (Top-Up)',
                                amount: deficit,
                                purpose: `Penggantian kekurangan biaya operasional perkara ${f.case?.code}`,
                              })
                            }
                            style={{
                              padding: '8px 14px',
                              borderRadius: 8,
                              background: '#b91c1c',
                              color: '#ffffff',
                              fontSize: 13.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Salurkan Susulan (Top-Up)
                          </button>
                        </div>
                      )}

                      {/* Verification controls */}
                      {!readOnly && f.status === 'MENUNGGU_VERIFIKASI' && (
                        <div style={{ padding: '16px 18px', borderRadius: 12, background: '#f8fafc', border: '1px solid #cbd5e1', display: 'flex', flexDirection: 'column', gap: 14 }}>
                          <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
                            Tindakan Verifikasi Bendahara
                          </div>

                          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, fontWeight: 600, color: '#1e293b' }}>
                            Catatan Verifikasi (Wajib diisi jika mengembalikan untuk revisi)
                            <textarea
                              rows={3}
                              value={verifyNotes}
                              onChange={(e) => setVerifyNotes(filterSafeTextInput(e.target.value, notify))}
                              placeholder="Tuliskan hasil pemeriksaan kuitansi atau bagian yang perlu diperbaiki petugas..."
                              style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1.5px solid #94a3b8', fontSize: 14, background: '#ffffff' }}
                            />
                          </label>

                          {remaining > 0 && (
                            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, fontWeight: 600, color: '#14532d' }}>
                              Unggah Bukti Kuitansi Pengembalian Sisa Dana {formatRupiah(remaining)} (Wajib untuk Setujui)
                              <div
                                style={{
                                  border: `1.5px dashed ${refundReceiptFile ? '#16a34a' : '#b45309'}`,
                                  borderRadius: 10,
                                  padding: '12px 14px',
                                  background: refundReceiptFile ? '#f0fdf4' : '#fffbeb',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 6,
                                }}
                              >
                                <input
                                  type="file"
                                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                                  onChange={(e) => setRefundReceiptFile(e.target.files?.[0] || null)}
                                  style={{ fontSize: 13.5 }}
                                />
                                <span style={{ fontSize: 12.5, color: refundReceiptFile ? '#166534' : '#64748b', display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <Upload size={14} />
                                  {refundReceiptFile
                                    ? `${refundReceiptFile.name} (${Math.max(1, Math.round(refundReceiptFile.size / 1024))} KB)`
                                    : 'Otomatis dicatat sebagai Dana Masuk di Buku Kas setelah disetujui (JPG, PNG, WEBP, atau PDF, maks. 5 MB).'}
                                </span>
                              </div>
                            </label>
                          )}

                          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              disabled={verifying}
                              onClick={() => handleVerify(f, 'REQUEST_REVISION')}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 7,
                                padding: '10px 18px',
                                borderRadius: 9,
                                border: '1.5px solid #dc2626',
                                background: '#fef2f2',
                                color: '#b91c1c',
                                fontSize: 14,
                                fontWeight: 700,
                                cursor: verifying ? 'wait' : 'pointer',
                              }}
                            >
                              <RotateCcw size={16} /> Kembalikan untuk Revisi
                            </button>

                            <button
                              type="button"
                              disabled={verifying}
                              onClick={() => handleVerify(f, 'APPROVE')}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 7,
                                padding: '10px 18px',
                                borderRadius: 9,
                                background: '#14532d',
                                color: '#ffffff',
                                fontSize: 14,
                                fontWeight: 700,
                                cursor: verifying ? 'wait' : 'pointer',
                              }}
                            >
                              <CheckCircle2 size={16} /> Setujui &amp; Catat Verifikasi Akhir
                            </button>
                          </div>
                        </div>
                      )}

                      {f.status === 'DISALURKAN' && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#1d4ed8', fontWeight: 600 }}>
                          <Clock size={16} /> Menunggu petugas mencatat pengeluaran dan mengirimkan laporan beserta bukti kuitansi.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal Salurkan Dana Perkara */}
      {!readOnly &&
        showDisburseModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setShowDisburseModal(false);
            }}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.58)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
              zIndex: 1100,
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Salurkan Dana Pembiayaan Perkara"
              style={{
                background: '#ffffff',
                borderRadius: 16,
                width: 'min(100%, 600px)',
                maxHeight: '90vh',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 24px 60px rgba(15, 23, 42, 0.3)',
              }}
            >
              <div
                style={{
                  padding: '16px 22px',
                  background: '#14532d',
                  color: '#ffffff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Wallet size={20} color="#fde047" /> Salurkan Dana Pembiayaan Perkara
                  </h3>
                  <div style={{ fontSize: 13, color: '#d1fae5', marginTop: 2 }}>
                    Saldo Kas Tersedia: <strong>{formatRupiah(balance.netBalance)}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDisburseModal(false)}
                  style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(255,255,255,0.14)', color: '#ffffff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleDisburseSubmit} noValidate style={{ padding: 22, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 14, fontWeight: 600 }}>
                  Pilih Perkara
                  <select
                    value={disburseForm.caseId}
                    onChange={(e) => setDisburseForm({ ...disburseForm, caseId: e.target.value, recipientId: '' })}
                    style={{ padding: '10px 12px', borderRadius: 8, border: '1.5px solid #94a3b8', fontSize: 14 }}
                  >
                    <option value="">-- Pilih Perkara yang Memiliki Petugas --</option>
                    {cases.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.title} ({c.clientName})
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 14, fontWeight: 600 }}>
                  Pilih Petugas Penerima
                  <select
                    value={disburseForm.recipientId}
                    disabled={!selectedCaseForDisburse}
                    onChange={(e) => setDisburseForm({ ...disburseForm, recipientId: e.target.value })}
                    style={{ padding: '10px 12px', borderRadius: 8, border: '1.5px solid #94a3b8', fontSize: 14 }}
                  >
                    <option value="">-- Pilih Petugas pada Tim Perkara --</option>
                    {(selectedCaseForDisburse?.advocates || []).map((adv) => (
                      <option key={adv.userId} value={adv.userId}>
                        {adv.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 14, fontWeight: 600 }}>
                    Tahap Penyaluran
                    <select
                      value={disburseForm.stageLabel}
                      onChange={(e) => setDisburseForm({ ...disburseForm, stageLabel: e.target.value })}
                      style={{ padding: '10px 12px', borderRadius: 8, border: '1.5px solid #94a3b8', fontSize: 14 }}
                    >
                      <option value="Tahap Awal">Tahap Awal</option>
                      <option value="Tahap Lanjutan">Tahap Lanjutan</option>
                      <option value="Dana Susulan (Top-Up)">Dana Susulan (Top-Up)</option>
                    </select>
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 14, fontWeight: 600 }}>
                    Tanggal Penyaluran
                    <input
                      type="date"
                      value={disburseForm.disbursedAt}
                      onChange={(e) => setDisburseForm({ ...disburseForm, disbursedAt: e.target.value })}
                      style={{ padding: '10px 12px', borderRadius: 8, border: '1.5px solid #94a3b8', fontSize: 14 }}
                    />
                  </label>
                </div>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 14, fontWeight: 600 }}>
                  Nominal Dana Disalurkan (Rp)
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Contoh: 1.500.000"
                    value={formatNominalInput(disburseForm.amount)}
                    onChange={(e) => setDisburseForm({ ...disburseForm, amount: parseNominalDigits(e.target.value) })}
                    style={{ padding: '10px 12px', borderRadius: 8, border: '1.5px solid #94a3b8', fontSize: 15, fontWeight: 700 }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 14, fontWeight: 600 }}>
                  Keperluan Pembiayaan Perkara
                  <textarea
                    rows={3}
                    placeholder="Jelaskan keperluan pembiayaan perkara untuk petugas..."
                    value={disburseForm.purpose}
                    onChange={(e) => setDisburseForm({ ...disburseForm, purpose: filterSafeTextInput(e.target.value, notify) })}
                    style={{ padding: '10px 12px', borderRadius: 8, border: '1.5px solid #94a3b8', fontSize: 14 }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, fontWeight: 600 }}>
                  Unggah Bukti Kuitansi Penyerahan Dana (Wajib)
                  <div
                    style={{
                      border: `1.5px dashed ${disburseReceipt ? '#16a34a' : '#b45309'}`,
                      borderRadius: 10,
                      padding: '12px 14px',
                      background: disburseReceipt ? '#f0fdf4' : '#fffbeb',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      onChange={(e) => setDisburseReceipt(e.target.files?.[0] || null)}
                      style={{ fontSize: 13.5 }}
                    />
                    <span style={{ fontSize: 12.5, color: disburseReceipt ? '#166534' : '#64748b', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Upload size={14} />
                      {disburseReceipt
                        ? `${disburseReceipt.name} (${Math.max(1, Math.round(disburseReceipt.size / 1024))} KB)`
                        : 'Format JPG, PNG, WEBP, atau PDF (maksimal 5 MB).'}
                    </span>
                  </div>
                </label>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => setShowDisburseModal(false)}
                    style={{ padding: '10px 16px', borderRadius: 9, border: '1px solid #cbd5e1', background: '#ffffff', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={disbursing}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '10px 18px',
                      borderRadius: 9,
                      background: '#14532d',
                      color: '#ffffff',
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: disbursing ? 'wait' : 'pointer',
                    }}
                  >
                    <Send size={15} /> {disbursing ? 'Menyalurkan...' : 'Salurkan Dana & Simpan'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      <ReceiptPreviewModal
        open={Boolean(previewReceipt)}
        onClose={() => setPreviewReceipt(null)}
        title={previewReceipt?.title}
        fileUrl={previewReceipt?.fileUrl}
        fileName={previewReceipt?.fileName}
        mimeType={previewReceipt?.mimeType}
      />
    </div>
  );
}
