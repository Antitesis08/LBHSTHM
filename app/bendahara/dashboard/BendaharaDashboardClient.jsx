'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  CheckCircle2,
  Search,
  RotateCcw,
  BarChart3,
  CalendarRange,
  ShieldCheck,
  ReceiptText,
  X,
  Upload,
  Eye,
} from 'lucide-react';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import MonthlyFinanceChart, { formatMonthKeyLabel, getMonthKey } from '../../../src/components/MonthlyFinanceChart';
import ReceiptPreviewModal from '../../../src/components/ReceiptPreviewModal';
import PdfDropzoneInput from '../../../src/components/PdfDropzoneInput';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';
import InlineNotice from '../../../src/components/InlineNotice';

const CATEGORIES_INCOME = [
  'Dana Masuk APBN',
  'Dukungan/Hibah Institusi STHM',
  'Kerjasama Bantuan Hukum Kemenkumham',
  'Pengembalian Sisa Dana Perkara',
  'Kontribusi/Kerjasama Program',
  'Sumbangan/Donasi Sukarela',
];

const CATEGORIES_EXPENSE = [
  'Operasional Litigasi dan Non-Litigasi',
  'Kegiatan Pengabdian Masyarakat & Penyuluhan',
  'Administrasi dan Kesekretariatan',
  'Koordinasi dan Rapat Pengurus',
  'Keperluan Tak Terduga',
];

export default function BendaharaDashboardClient({ initialRecords, summary, readOnly = false }) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [records, setRecords] = useState(initialRecords);
  const [chartTab, setChartTab] = useState('UNIVERSAL');
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Form states (Bendahara only)
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [type, setType] = useState('INCOME');
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState(CATEGORIES_INCOME[0]);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);
  const [previewReceipt, setPreviewReceipt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!isTxModalOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setIsTxModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isTxModalOpen]);

  const notify = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 5000);
  };

  const formatRupiah = (val) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

  const liveIncome = records.filter((r) => r.type === 'INCOME').reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const liveExpense = records.filter((r) => r.type === 'EXPENSE').reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const liveBalance = liveIncome - liveExpense;

  const expenseByCat = {};
  records
    .filter((r) => r.type === 'EXPENSE')
    .forEach((r) => {
      expenseByCat[r.category] = (expenseByCat[r.category] || 0) + Number(r.amount || 0);
    });
  const expenseLabels = Object.keys(expenseByCat);
  const expenseValues = Object.values(expenseByCat);

  const availableMonths = useMemo(
    () =>
      Array.from(new Set(records.map((r) => getMonthKey(r.date)).filter(Boolean))).sort((a, b) =>
        b.localeCompare(a)
      ),
    [records]
  );

  const visibleRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (selectedMonth !== 'ALL' && getMonthKey(r.date) !== selectedMonth) return false;
      if (typeFilter !== 'ALL' && r.type !== typeFilter) return false;
      if (!q) return true;
      return (
        (r.category || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q) ||
        (r.recordedBy || '').toLowerCase().includes(q)
      );
    });
  }, [records, selectedMonth, typeFilter, search]);

  const visibleIncome = visibleRecords
    .filter((r) => r.type === 'INCOME')
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const visibleExpense = visibleRecords
    .filter((r) => r.type === 'EXPENSE')
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);

  const hasActiveFilters = selectedMonth !== 'ALL' || typeFilter !== 'ALL' || search.trim().length > 0;
  const resetFilters = () => {
    setSelectedMonth('ALL');
    setTypeFilter('ALL');
    setSearch('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || Number(amount) < 1000) {
      const msg = 'Jumlah nominal masih kurang dari syarat minimal Rp 1.000.';
      showValidationAlert(msg);
      notify(msg);
      return;
    }
    const descErr = validateSafeText(description, { label: 'Uraian transaksi', minLength: 10 });
    if (descErr) {
      showValidationAlert(descErr);
      notify(descErr);
      return;
    }
    if (type === 'INCOME' && !receiptFile) {
      const msg = 'Bukti kuitansi atau bon penerimaan dana wajib diunggah sebelum data dana masuk dapat disimpan.';
      showValidationAlert(msg);
      notify(msg);
      return;
    }
    if (receiptFile && receiptFile.size > 5 * 1024 * 1024) {
      const msg = 'Ukuran berkas kuitansi melebihi batas maksimal 5 MB.';
      showValidationAlert(msg);
      notify(msg);
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('type', type);
      fd.append('category', category);
      fd.append('amount', String(parseFloat(amount)));
      fd.append('description', description);
      fd.append('date', txDate);
      if (receiptFile) fd.append('receipt', receiptFile);

      const res = await fetch('/api/finances', {
        method: 'POST',
        body: fd,
      });

      const data = await res.json();
      if (res.ok) {
        setRecords((prev) => [data.record, ...prev]);
        setAmount('');
        setDescription('');
        setReceiptFile(null);
        setIsTxModalOpen(false);
        notify('Transaksi keuangan berhasil dicatat ke Buku Kas LKBH STHM.');
        router.refresh();
      } else {
        notify(`Gagal: ${data.error}`);
      }
    } catch {
      notify('Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const statItems = [
    {
      label: 'Total Pemasukan',
      value: formatRupiah(liveIncome),
      icon: TrendingUp,
      accent: '#1F4E42',
      iconBg: '#EDF5F0',
      iconColor: '#1F4E42',
      iconBorder: '#B8D4C4',
      valueColor: '#0F2A24',
    },
    {
      label: 'Total Pengeluaran',
      value: formatRupiah(liveExpense),
      icon: TrendingDown,
      accent: '#B91C1C',
      iconBg: '#FEF2F2',
      iconColor: '#991B1B',
      iconBorder: '#FCA5A5',
      valueColor: '#991B1B',
    },
    {
      label: 'Saldo Kas Bersih',
      value: formatRupiah(liveBalance),
      icon: Wallet,
      accent: '#C59A3B',
      iconBg: '#FDF8EC',
      iconColor: '#8A671F',
      iconBorder: '#E5D2A3',
      valueColor: liveBalance >= 0 ? '#0F2A24' : '#991B1B',
    },
  ];

  return (
    <div className="cust-page">
      {/* Header Bar */}
      <div className="cust-header-row">
        <div>
          <p className="cust-eyebrow">Lampiran F · Standar Pelaporan Keuangan LKBH STHM</p>
          <h1 className="cust-title">Buku Kas &amp; Ikhtisar Keuangan Lembaga</h1>
          <p className="cust-subtitle">
            Pengelolaan alokasi dana operasional bantuan hukum pro bono, kesekretariatan, dan transparansi kas lembaga.
          </p>
        </div>

        {readOnly && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 999,
              background: 'var(--bg-tint-green)',
              border: '1px solid #9CC5AE',
              color: 'var(--txt-primary)',
              fontSize: 'var(--fs-xs)',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            <ShieldCheck size={14} /> Mode Pengawasan
          </span>
        )}
      </div>

      {/* 3 Compact Horizontal Mini Stats (1 Row) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 14,
        }}
      >
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="cust-mini-stat"
              style={{
                background: 'var(--paper)',
                borderWidth: '1.5px',
                borderLeft: `3.5px solid ${item.accent}`,
                boxShadow: 'var(--card-shadow)',
              }}
            >
              <span
                className="cust-mini-stat-icon"
                style={{
                  background: item.iconBg,
                  color: item.iconColor,
                  borderColor: item.iconBorder,
                }}
              >
                <Icon size={18} strokeWidth={1.85} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="cust-mini-stat-label">{item.label}</div>
                <div
                  className="cust-mini-stat-value"
                  style={{ fontSize: 'var(--fs-xl)', color: item.valueColor }}
                >
                  {item.value}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact Tabbed Charts Card (Ringkasan Universal | Tren Bulanan) */}
      <section className="ui-card" style={{ padding: 20 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--txt-primary)' }}>
              Grafik Arus Kas Lembaga
            </h2>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
              Pilih tab untuk melihat perbandingan total atau tren pemasukan &amp; pengeluaran per bulan
            </span>
          </div>

          <div className="cust-tabs-bar" style={{ margin: 0, padding: 4 }} role="tablist" aria-label="Mode Grafik Keuangan">
            {[
              { key: 'UNIVERSAL', label: 'Ringkasan Universal', icon: BarChart3 },
              { key: 'MONTHLY', label: 'Tren Bulanan', icon: CalendarRange },
            ].map((tab) => {
              const active = chartTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setChartTab(tab.key)}
                  className={`cust-tab-btn${active ? ' is-active' : ''}`}
                  style={{ padding: '8px 14px', fontSize: 'var(--fs-sm)' }}
                >
                  {active && (
                    <motion.span
                      layoutId="finance-chart-active-tab"
                      className="cust-tab-pill-bg"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                    />
                  )}
                  <tab.icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {chartTab === 'UNIVERSAL' ? (
          <DashboardChartSection
            style={{ border: 'none', boxShadow: 'none', padding: 0, marginBottom: 0, background: 'transparent' }}
            charts={[
              {
                title: 'Pemasukan vs Pengeluaran (Rp)',
                type: 'bar',
                labels: ['Pemasukan', 'Pengeluaran'],
                values: [liveIncome, liveExpense],
                colors: ['#1F4E42', '#B91C1C'],
              },
              {
                title: 'Alokasi Pengeluaran per Kategori',
                type: 'doughnut',
                labels: expenseLabels,
                values: expenseValues,
                colors: ['#1F4E42', '#C59A3B', '#52806A', '#8A671F', '#B91C1C'],
              },
            ]}
          />
        ) : (
          <MonthlyFinanceChart
            records={records}
            selectedMonth={selectedMonth}
            onSelectMonth={setSelectedMonth}
          />
        )}
      </section>

      {/* Main Content: Full-Width Numbered Ledger Table */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {notice && !isTxModalOpen && (
          <InlineNotice
            notice={{
              type: /gagal|wajib|kurang|karakter|dilarang|tidak/i.test(notice) ? 'error' : 'success',
              text: notice,
            }}
          />
        )}

        {/* Tabel Catatan Transaksi (Full Width) */}
        <section className="ui-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                Rincian Pembukuan Kas ({visibleRecords.length})
              </h2>
              {selectedMonth !== 'ALL' && (
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)' }}>
                  Periode <strong>{formatMonthKeyLabel(selectedMonth)}</strong> · Masuk:{' '}
                  <strong style={{ color: 'var(--txt-brand)' }}>{formatRupiah(visibleIncome)}</strong> · Keluar:{' '}
                  <strong style={{ color: 'var(--txt-danger)' }}>{formatRupiah(visibleExpense)}</strong>
                </span>
              )}
            </div>
            {!readOnly && (
              <button
                type="button"
                onClick={() => setIsTxModalOpen(true)}
                className="btn-primary"
                style={{ height: 38, padding: '0 14px', fontSize: 'var(--fs-sm)' }}
              >
                <Plus size={15} /> Catat Transaksi
              </button>
            )}
          </div>

          {/* 1-Row Filter Toolbar */}
          <div className="ui-filter-bar">
            <div className="ui-filter-search">
              <Search
                size={16}
                color="var(--muted)"
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kategori atau uraian transaksi..."
                aria-label="Cari transaksi kas"
              />
            </div>

            <select
              aria-label="Filter tipe transaksi"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="ui-filter-select"
            >
              <option value="ALL">Semua Tipe ({records.length})</option>
              <option value="INCOME">Pemasukan</option>
              <option value="EXPENSE">Pengeluaran</option>
            </select>

            <select
              aria-label="Filter bulan transaksi"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="ui-filter-select"
            >
              <option value="ALL">Semua Waktu</option>
              {availableMonths.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthKeyLabel(mk)}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button type="button" onClick={resetFilters} className="ui-filter-toggle">
                <RotateCcw size={14} /> Reset
              </button>
            )}
          </div>

          {visibleRecords.length === 0 ? (
            <div className="ui-table-card" style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
              <ReceiptText size={26} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
              <div style={{ fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                Tidak ada transaksi pada filter atau periode ini.
              </div>
              {hasActiveFilters && (
                <button type="button" onClick={resetFilters} className="ui-filter-toggle" style={{ marginTop: 12 }}>
                  <RotateCcw size={13} /> Tampilkan Semua Transaksi
                </button>
              )}
            </div>
          ) : (
            <div className="ui-table-card">
              {/* Desktop Ledger Table (> 640px) */}
              <div className="ui-table-wrap ui-desktop-table-wrap">
                <table className="ui-table">
                  <thead>
                    <tr>
                      <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                      <th style={{ minWidth: 120 }}>Tanggal</th>
                      <th style={{ textAlign: 'center', width: 110 }}>Tipe</th>
                      <th style={{ minWidth: 240 }}>Kategori &amp; Uraian</th>
                      <th style={{ textAlign: 'center', width: 140 }}>Bukti</th>
                      <th style={{ textAlign: 'right', minWidth: 155 }}>Nominal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRecords.map((r, idx) => {
                      const isIncome = r.type === 'INCOME';
                      return (
                        <tr key={r.id}>
                          <td className="ui-table-num">{idx + 1}</td>
                          <td style={{ whiteSpace: 'nowrap', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontVariantNumeric: 'tabular-nums' }}>
                            {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(r.date))}
                          </td>
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: 'var(--fs-xs)',
                                fontWeight: 600,
                                padding: '3px 10px',
                                borderRadius: 6,
                                background: isIncome ? 'var(--status-success-bg)' : 'var(--status-danger-bg)',
                                color: isIncome ? 'var(--txt-success)' : 'var(--txt-danger)',
                                border: `1px solid ${isIncome ? 'var(--status-success-border)' : 'var(--status-danger-border)'}`,
                              }}
                            >
                              {isIncome ? 'Masuk' : 'Keluar'}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>{r.category}</div>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', marginTop: 2, lineHeight: 1.5 }}>
                              {r.description}
                            </div>
                          </td>
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                            {r.proofUrl ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewReceipt({
                                    title: `Bukti Kuitansi — ${r.category}`,
                                    fileUrl: r.proofUrl,
                                    fileName: r.proofName || '',
                                    mimeType: r.proofMime || '',
                                  })
                                }
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  padding: '5px 10px',
                                  borderRadius: 7,
                                  border: '1px solid var(--status-success-border)',
                                  background: 'var(--status-success-bg)',
                                  color: 'var(--txt-brand)',
                                  fontSize: 'var(--fs-xs)',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                <Eye size={13} /> Lihat
                              </button>
                            ) : (
                              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>Belum ada</span>
                            )}
                          </td>
                          <td
                            style={{
                              textAlign: 'right',
                              fontWeight: 700,
                              fontVariantNumeric: 'tabular-nums',
                              color: isIncome ? 'var(--txt-success)' : 'var(--txt-danger)',
                              whiteSpace: 'nowrap',
                              fontSize: 'var(--fs-sm)',
                            }}
                          >
                            {isIncome ? '+ ' : '- '}
                            {formatRupiah(r.amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Ledger Card List (<= 640px) */}
              <div className="ui-mobile-card-list">
                {visibleRecords.map((r, idx) => {
                  const isIncome = r.type === 'INCOME';
                  return (
                    <div key={`mob-tx-${r.id}`} className="ui-mobile-case-card">
                      <div className="ui-mobile-case-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-brand)', fontVariantNumeric: 'tabular-nums' }}>
                            #{idx + 1}
                          </span>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 600,
                              padding: '2px 9px',
                              borderRadius: 6,
                              background: isIncome ? 'var(--status-success-bg)' : 'var(--status-danger-bg)',
                              color: isIncome ? 'var(--txt-success)' : 'var(--txt-danger)',
                              border: `1px solid ${isIncome ? 'var(--status-success-border)' : 'var(--status-danger-border)'}`,
                            }}
                          >
                            {isIncome ? 'Masuk' : 'Keluar'}
                          </span>
                          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontVariantNumeric: 'tabular-nums' }}>
                            {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(r.date))}
                          </span>
                        </div>
                      </div>

                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 'var(--fs-md)',
                          fontVariantNumeric: 'tabular-nums',
                          color: isIncome ? 'var(--txt-success)' : 'var(--txt-danger)',
                        }}
                      >
                        {isIncome ? '+ ' : '- '}
                        {formatRupiah(r.amount)}
                      </div>

                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)', lineHeight: 1.4 }}>
                          {r.category}
                        </div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', marginTop: 3, lineHeight: 1.5 }}>
                          {r.description}
                        </div>
                      </div>

                      {r.proofUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewReceipt({
                              title: `Bukti Kuitansi — ${r.category}`,
                              fileUrl: r.proofUrl,
                              fileName: r.proofName || '',
                              mimeType: r.proofMime || '',
                            })
                          }
                          className="ui-mobile-full-cta"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            minHeight: 44,
                            padding: '8px 12px',
                            borderRadius: 8,
                            border: '1px solid var(--status-success-border)',
                            background: 'var(--status-success-bg)',
                            color: 'var(--txt-brand)',
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          <Eye size={14} /> Lihat Bukti Kuitansi
                        </button>
                      ) : (
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                          Bukti kuitansi: Belum ada
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Modal Catat Transaksi Keuangan (khusus BENDAHARA) */}
      {!readOnly &&
        isTxModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setIsTxModalOpen(false);
            }}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 42, 36, 0.52)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
              zIndex: 980,
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Catat Transaksi Keuangan"
              style={{
                background: 'var(--bg-subtle)',
                borderRadius: 14,
                maxWidth: 560,
                width: '100%',
                maxHeight: '90dvh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                border: '1.5px solid var(--border-strong)',
                boxShadow: '0 24px 48px rgba(15, 42, 36, 0.28)',
              }}
            >
              <div
                style={{
                  background: 'var(--brand-primary)',
                  color: 'var(--txt-on-dark)',
                  padding: '15px 20px',
                  borderBottom: '2px solid var(--brand-gold)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexShrink: 0,
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-on-dark)', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Plus size={17} /> Catat Transaksi Keuangan
                  </h3>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)', marginTop: 2 }}>
                    Transaksi langsung dicatat ke Buku Kas Umum LKBH STHM
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTxModalOpen(false)}
                  className="ui-case-drawer-close"
                  aria-label="Tutup modal transaksi"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} noValidate style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', flex: 1, minHeight: 0 }}>
                <div>
                  <span style={{ display: 'block', fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)', marginBottom: 6 }}>
                    Tipe Transaksi
                  </span>
                  <div
                    className="cust-tabs-bar"
                    role="tablist"
                    aria-label="Tipe Transaksi"
                    style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', width: '100%', margin: 0, padding: 4 }}
                  >
                    {[
                      { key: 'INCOME', label: 'Pemasukan', activeBg: '#1F4E42', onSelect: () => { setType('INCOME'); setCategory(CATEGORIES_INCOME[0]); } },
                      { key: 'EXPENSE', label: 'Pengeluaran', activeBg: '#991B1B', onSelect: () => { setType('EXPENSE'); setCategory(CATEGORIES_EXPENSE[0]); } },
                    ].map((opt) => {
                      const active = type === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={opt.onSelect}
                          className={`cust-tab-btn${active ? ' is-active' : ''}`}
                          style={{ position: 'relative', width: '100%', justifyContent: 'center' }}
                        >
                          {active && (
                            <motion.span
                              layoutId="bendahara-trx-type-tab"
                              transition={
                                prefersReducedMotion
                                  ? { duration: 0 }
                                  : { type: 'spring', stiffness: 460, damping: 36 }
                              }
                              style={{
                                position: 'absolute',
                                inset: 0,
                                borderRadius: 999,
                                background: opt.activeBg,
                                zIndex: 0,
                              }}
                            />
                          )}
                          <span style={{ position: 'relative', zIndex: 1 }}>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                  <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                    Tanggal Transaksi
                    <input
                      type="date"
                      required
                      value={txDate}
                      onChange={(e) => setTxDate(e.target.value)}
                      style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: 'var(--fs-sm)', background: 'var(--bg-card)', color: 'var(--txt-primary)', boxSizing: 'border-box' }}
                    />
                  </label>

                  <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                    Jumlah Nominal (Rp)
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      placeholder="Contoh: 2.500.000"
                      value={String(amount || '').replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
                      onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                      style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: 'var(--fs-sm)', background: 'var(--bg-card)', color: 'var(--txt-primary)', fontVariantNumeric: 'tabular-nums', boxSizing: 'border-box' }}
                    />
                  </label>
                </div>

                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  Kategori Alokasi
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: 'var(--fs-sm)', background: 'var(--bg-card)', color: 'var(--txt-primary)' }}
                  >
                    {(type === 'INCOME' ? CATEGORIES_INCOME : CATEGORIES_EXPENSE).map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </label>

                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  Uraian / Keterangan Transaksi
                  <textarea
                    rows={3}
                    required
                    placeholder="Misal: Biaya transportasi pendampingan sidang ke Pengadilan Negeri Jakarta Timur."
                    value={description}
                    onChange={(e) => setDescription(filterSafeTextInput(e.target.value, notify))}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: 'var(--fs-sm)', background: 'var(--bg-card)', color: 'var(--txt-primary)', lineHeight: 1.55, boxSizing: 'border-box' }}
                  />
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: description.trim().length < 10 ? 'var(--txt-danger)' : 'var(--txt-success)' }}>
                    Minimal 10 karakter ({description.trim().length} karakter) · Huruf, angka, titik (.), dan koma (,).
                  </span>
                </label>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    {type === 'INCOME'
                      ? 'Unggah Bukti Kuitansi / Bon Penerimaan Dana (Wajib)'
                      : 'Unggah Bukti Kuitansi Pengeluaran (Opsional)'}
                  </span>
                  <PdfDropzoneInput
                    file={receiptFile}
                    onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                    disabled={loading}
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    formatLabel="JPG, PNG, WEBP, atau PDF"
                  />
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                    Format JPG, PNG, WEBP, atau PDF (maksimal 5 MB).
                  </span>
                </div>

                <InlineNotice
                  notice={
                    notice
                      ? {
                          type: /gagal|wajib|kurang|karakter|dilarang|tidak/i.test(notice) ? 'error' : 'success',
                          text: notice,
                        }
                      : null
                  }
                />

                <div className="ui-modal-footer-actions">
                  <button
                    type="button"
                    onClick={() => setIsTxModalOpen(false)}
                    style={{
                      minHeight: 44,
                      padding: '9px 15px',
                      borderRadius: 8,
                      border: '1px solid var(--border-strong)',
                      background: 'var(--bg-card)',
                      color: 'var(--txt-secondary)',
                      fontSize: 'var(--fs-sm)',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 7,
                      minHeight: 44,
                      padding: '9px 18px',
                      borderRadius: 8,
                      border: '1px solid #1F4E42',
                      background: '#1F4E42',
                      color: 'var(--txt-on-dark)',
                      fontSize: 'var(--fs-sm)',
                      fontWeight: 600,
                      opacity: loading ? 0.65 : 1,
                      cursor: loading ? 'wait' : 'pointer',
                    }}
                  >
                    <CheckCircle2 size={15} /> {loading ? 'Menyimpan...' : 'Simpan ke Buku Kas'}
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
