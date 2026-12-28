'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Printer,
  Building,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  BarChart3,
  Table2,
  Eye,
} from 'lucide-react';
import MonthlyFinanceChart, { formatMonthKeyLabel, getMonthKey } from '../../../src/components/MonthlyFinanceChart';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import ReceiptPreviewModal from '../../../src/components/ReceiptPreviewModal';

const formatRupiah = (val) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val || 0);

export default function NeracaClient({ records = [] }) {
  const [filterMonth, setFilterMonth] = useState('ALL');
  const [activeTab, setActiveTab] = useState('rekap'); // 'rekap' | 'harian'
  const [previewReceipt, setPreviewReceipt] = useState(null);

  const availableMonths = useMemo(
    () =>
      Array.from(new Set(records.map((r) => getMonthKey(r.date)).filter(Boolean))).sort((a, b) =>
        b.localeCompare(a)
      ),
    [records]
  );

  const filteredRecords = useMemo(
    () =>
      filterMonth === 'ALL'
        ? records
        : records.filter((r) => getMonthKey(r.date) === filterMonth),
    [records, filterMonth]
  );

  const incomeRecords = filteredRecords.filter((r) => r.type === 'INCOME');
  const expenseRecords = filteredRecords.filter((r) => r.type === 'EXPENSE');

  const totalIncome = incomeRecords.reduce((sum, r) => sum + r.amount, 0);
  const totalExpense = expenseRecords.reduce((sum, r) => sum + r.amount, 0);
  const netBalance = totalIncome - totalExpense;

  const groupByCategory = (list) => {
    const map = {};
    list.forEach((r) => {
      const cat = r.category || 'Lain-lain';
      if (!map[cat]) map[cat] = 0;
      map[cat] += r.amount;
    });
    return Object.entries(map).map(([name, amount]) => ({ name, amount }));
  };

  const incomeCategories = groupByCategory(incomeRecords);
  const expenseCategories = groupByCategory(expenseRecords);

  // Daily 30-day balance sheet computation (Lampiran F)
  const { monthLabel, dailyRows } = useMemo(() => {
    const now = new Date();
    const targetYear = filterMonth !== 'ALL' ? Number(filterMonth.split('-')[0]) : now.getFullYear();
    const targetMonthIdx = filterMonth !== 'ALL' ? Number(filterMonth.split('-')[1]) - 1 : now.getMonth();
    const label = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(
      new Date(targetYear, targetMonthIdx, 1)
    );
    const startOfTarget = new Date(targetYear, targetMonthIdx, 1);

    let runningBalance = records
      .filter((r) => new Date(r.date) < startOfTarget)
      .reduce((acc, r) => acc + (r.type === 'INCOME' ? Number(r.amount || 0) : -Number(r.amount || 0)), 0);

    const rows = Array.from({ length: 30 }, (_, idx) => {
      const dayNum = idx + 1;
      const dayRecs = records.filter((r) => {
        const d = new Date(r.date);
        return d.getFullYear() === targetYear && d.getMonth() === targetMonthIdx && d.getDate() === dayNum;
      });
      const dayIn = dayRecs.filter((r) => r.type === 'INCOME').reduce((s, r) => s + Number(r.amount || 0), 0);
      const dayOut = dayRecs.filter((r) => r.type === 'EXPENSE').reduce((s, r) => s + Number(r.amount || 0), 0);
      const netDay = dayIn - dayOut;
      runningBalance += netDay;
      return {
        dayNum,
        aset: Math.max(0, runningBalance),
        liabilitas: 0,
        ekuitas: Math.max(0, runningBalance),
        jumlah: netDay,
        sisaSaldo: runningBalance,
      };
    });

    return { monthLabel: label, dailyRows: rows };
  }, [records, filterMonth]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="no-print">
        <PageBreadcrumbs
          items={[
            { label: 'Ikhtisar Keuangan', href: '/bendahara/dashboard' },
            { label: 'Buku Kas Umum & Neraca' },
          ]}
          backHref="/bendahara/dashboard"
        />
      </div>

      {/* Clean Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Buku Kas Umum &amp; Neraca LKBH STHM</h1>
          <p className="cust-page-sub">
            Laporan pertanggungjawaban keuangan berkala (Lampiran F AD/ART) untuk Kepala LKBH dan Dewan Pengawas.
          </p>
        </div>

        <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select
            aria-label="Filter periode neraca"
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="ui-filter-select"
            style={{ minWidth: 200 }}
          >
            <option value="ALL">Semua Periode (Universal)</option>
            {availableMonths.map((mk) => (
              <option key={mk} value={mk}>
                {formatMonthKeyLabel(mk)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handlePrint}
            className="btn-primary"
          >
            <Printer size={15} /> Cetak / Unduh PDF
          </button>
        </div>
      </div>

      {/* Compact 1-Line Zero Fee Compliance Banner (Dignified Emerald) */}
      <div
        style={{
          background: 'var(--success-bg, #ECFDF3)',
          border: '1px solid var(--success-border, #A7D7B8)',
          borderRadius: 10,
          padding: '11px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <ShieldCheck size={18} color="#15803D" style={{ flexShrink: 0 }} />
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-success)', lineHeight: 1.5 }}>
          <strong>Kepatuhan Bab VII AD/ART (Zero Fee):</strong> Seluruh layanan pendampingan hukum pro bono bebas biaya; pendanaan bersumber sepenuhnya dari DIPA, anggaran institusi, dan donasi sah non-komersial.
        </div>
      </div>

      {/* Compact 3 Mini-Stats Strip (Label on Top, Number Below) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 12,
        }}
      >
        <div className="ui-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
            <span>Total Penerimaan (Kas Masuk)</span>
            <TrendingUp size={15} color="#15803D" />
          </div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--txt-success)', fontVariantNumeric: 'tabular-nums' }}>
            {formatRupiah(totalIncome)}
          </div>
        </div>

        <div className="ui-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
            <span>Total Pengeluaran (Kas Keluar)</span>
            <TrendingDown size={15} color="#991B1B" />
          </div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--txt-danger)', fontVariantNumeric: 'tabular-nums' }}>
            {formatRupiah(totalExpense)}
          </div>
        </div>

        <div className="ui-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
            <span>Saldo Akhir Kas LKBH</span>
            <Building size={15} color="var(--forest-deep)" />
          </div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--txt-primary)', fontVariantNumeric: 'tabular-nums' }}>
            {formatRupiah(netBalance)}
          </div>
        </div>
      </div>

      {/* 2 Sliding Tabs (Hidden on Print — both sections print cleanly) */}
      <div className="cust-tabs-bar no-print" role="tablist">
        {[
          { id: 'rekap', label: 'Rekapitulasi & Grafik', icon: BarChart3 },
          { id: 'harian', label: 'Neraca Harian 30 Hari', icon: Table2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`cust-tab-btn${active ? ' is-active' : ''}`}
            >
              {active && (
                <motion.span
                  layoutId="bendaharaNeracaTab"
                  className="cust-tab-pill-bg"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: REKAPITULASI & GRAFIK */}
      <div
        className={`neraca-tab-panel${activeTab !== 'rekap' ? ' is-hidden' : ''}`}
        style={{ flexDirection: 'column', gap: 20, display: activeTab === 'rekap' ? 'flex' : undefined }}
      >
        <MonthlyFinanceChart
          records={records}
          selectedMonth={filterMonth}
          onSelectMonth={setFilterMonth}
        />

        {/* Official Neraca Breakdown Card */}
        <div className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '14px 20px',
              background: 'var(--brand-primary)',
              color: 'var(--txt-on-dark)',
              borderBottom: '2px solid var(--brand-gold)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>
              Rekapitulasi Kategori Keuangan (Lampiran F)
            </h3>
            <span
              style={{
                fontSize: 'var(--fs-xs)',
                fontWeight: 600,
                padding: '3px 10px',
                borderRadius: 6,
                background: 'rgba(216,194,138,0.18)',
                color: 'var(--txt-on-dark)',
              }}
            >
              {formatMonthKeyLabel(filterMonth)}
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 0,
            }}
          >
            {/* Penerimaan */}
            <div style={{ padding: 20, borderRight: '1px solid var(--card-border)', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ margin: '0 0 12px', fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-success)' }}>
                  I. PENERIMAAN / ALOKASI ANGGARAN
                </h4>
                {incomeCategories.length === 0 ? (
                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', padding: '12px 0' }}>
                    Belum ada catatan penerimaan pada periode ini.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {incomeCategories.map((c, idx) => (
                      <div
                        key={c.name}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'baseline',
                          gap: 14,
                          padding: '9px 6px',
                          borderBottom: '1px solid #EFE7DA',
                          background: idx % 2 === 1 ? '#FAF6EF' : 'transparent',
                          fontSize: 'var(--fs-sm)',
                        }}
                      >
                        <span style={{ color: 'var(--txt-secondary)', minWidth: 0, wordBreak: 'break-word' }}>
                          {c.name}
                        </span>
                        <span style={{ fontWeight: 600, color: 'var(--txt-primary)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', flexShrink: 0 }}>
                          {formatRupiah(c.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div
                style={{
                  marginTop: 14,
                  paddingTop: 12,
                  borderTop: '1.5px solid var(--card-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  fontSize: 'var(--fs-sm)',
                }}
              >
                <span style={{ fontWeight: 700, color: 'var(--txt-primary)' }}>Total Penerimaan</span>
                <span style={{ fontWeight: 700, color: 'var(--txt-success)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                  {formatRupiah(totalIncome)}
                </span>
              </div>
            </div>

            {/* Pengeluaran */}
            <div style={{ padding: 20, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ margin: '0 0 12px', fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-danger)' }}>
                  II. PENGELUARAN / REALISASI OPERASIONAL
                </h4>
                {expenseCategories.length === 0 ? (
                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', padding: '12px 0' }}>
                    Belum ada catatan pengeluaran pada periode ini.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {expenseCategories.map((c, idx) => (
                      <div
                        key={c.name}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'baseline',
                          gap: 14,
                          padding: '9px 6px',
                          borderBottom: '1px solid #EFE7DA',
                          background: idx % 2 === 1 ? '#FAF6EF' : 'transparent',
                          fontSize: 'var(--fs-sm)',
                        }}
                      >
                        <span style={{ color: 'var(--txt-secondary)', minWidth: 0, wordBreak: 'break-word' }}>
                          {c.name}
                        </span>
                        <span style={{ fontWeight: 600, color: 'var(--txt-primary)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', flexShrink: 0 }}>
                          {formatRupiah(c.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div
                style={{
                  marginTop: 14,
                  paddingTop: 12,
                  borderTop: '1.5px solid var(--card-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  fontSize: 'var(--fs-sm)',
                }}
              >
                <span style={{ fontWeight: 700, color: 'var(--txt-primary)' }}>Total Pengeluaran</span>
                <span style={{ fontWeight: 700, color: 'var(--txt-danger)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                  {formatRupiah(totalExpense)}
                </span>
              </div>
            </div>
          </div>

          <div
            style={{
              padding: '15px 20px',
              background: 'var(--bg-subtle)',
              borderTop: '1.5px solid var(--card-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}>
              POSISI SALDO KAS AKHIR (SURPLUS / DEFISIT)
            </span>
            <span
              style={{
                fontSize: 'var(--fs-lg)',
                fontWeight: 700,
                color: netBalance >= 0 ? 'var(--txt-success)' : 'var(--txt-danger)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatRupiah(netBalance)}
            </span>
          </div>
        </div>
      </div>

      {/* TAB 2: NERACA HARIAN 30 HARI + BLOK PENGESAHAN */}
      <div
        className={`neraca-tab-panel${activeTab !== 'harian' ? ' is-hidden' : ''}`}
        style={{ flexDirection: 'column', gap: 20, display: activeTab === 'harian' ? 'flex' : undefined }}
      >
        <div className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '14px 20px',
              background: 'var(--bg-subtle)',
              borderBottom: '1px solid var(--card-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                Tabel Neraca Keuangan Harian (30 Hari)
              </h3>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                Periode: <strong>{monthLabel}</strong> · Mata Uang: Rupiah (Rp) · Format Lampiran (F) AD/ART
              </div>
            </div>
          </div>

          <div className="ui-table-wrap" style={{ maxHeight: 480, overflowY: 'auto' }}>
            <table className="ui-table">
              <thead style={{ position: 'sticky', top: 0, zIndex: 1 }}>
                <tr>
                  <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                  <th>Hari / Tgl</th>
                  <th style={{ textAlign: 'right' }}>Total Aset</th>
                  <th style={{ textAlign: 'right' }}>Liabilitas</th>
                  <th style={{ textAlign: 'right' }}>Ekuitas</th>
                  <th style={{ textAlign: 'right' }}>Jumlah (Mutasi)</th>
                  <th style={{ textAlign: 'right' }}>Sisa Saldo</th>
                </tr>
              </thead>
              <tbody>
                {dailyRows.map((row) => (
                  <tr key={row.dayNum}>
                    <td className="ui-table-num">{row.dayNum}</td>
                    <td style={{ fontWeight: 600, color: 'var(--txt-primary)', whiteSpace: 'nowrap' }}>
                      Hari {row.dayNum}
                    </td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {formatRupiah(row.aset)}
                    </td>
                    <td style={{ textAlign: 'right', color: 'var(--txt-muted)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {formatRupiah(row.liabilitas)}
                    </td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {formatRupiah(row.ekuitas)}
                    </td>
                    <td
                      style={{
                        textAlign: 'right',
                        fontWeight: row.jumlah !== 0 ? 700 : 400,
                        color: row.jumlah > 0 ? 'var(--txt-success)' : row.jumlah < 0 ? 'var(--txt-danger)' : 'var(--muted)',
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {row.jumlah > 0 ? `+${formatRupiah(row.jumlah)}` : formatRupiah(row.jumlah)}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--txt-primary)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {formatRupiah(row.sisaSaldo)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Blok Pengesahan Lampiran F */}
          <div
            style={{
              padding: '22px 28px',
              borderTop: '1.5px solid var(--card-border)',
              background: 'var(--bg-subtle)',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 24,
              fontSize: 'var(--fs-sm)',
              color: 'var(--txt-secondary)',
            }}
          >
            <div>
              <div>Mengetahui,</div>
              <div style={{ fontWeight: 700, color: 'var(--txt-primary)', marginBottom: 48 }}>
                Direktur / Kepala LKBH STHM
              </div>
              <div style={{ fontWeight: 600 }}>(....................................................)</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div>Jakarta, {new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</div>
              <div style={{ fontWeight: 700, color: 'var(--txt-primary)', marginBottom: 48 }}>
                Bendahara LKBH STHM,
              </div>
              <div style={{ fontWeight: 600 }}>(....................................................)</div>
            </div>
          </div>
        </div>
      </div>

      {/* Daftar Bukti Kuitansi Periode Ini */}
      <div className="ui-card no-print" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '14px 20px',
            background: 'var(--bg-subtle)',
            borderBottom: '1px solid var(--card-border)',
          }}
        >
          <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
            Rincian Transaksi &amp; Bukti Kuitansi ({filteredRecords.length})
          </h3>
        </div>
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Tipe</th>
                <th>Kategori &amp; Uraian</th>
                <th style={{ textAlign: 'center' }}>Bukti Kuitansi</th>
                <th style={{ textAlign: 'right' }}>Nominal</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: 24, textAlign: 'center', color: 'var(--txt-muted)' }}>
                    Belum ada transaksi pada periode ini.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => (
                  <tr key={r.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(r.date))}
                    </td>
                    <td>{r.type === 'INCOME' ? 'Masuk' : 'Keluar'}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.category}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--txt-muted)' }}>{r.description}</div>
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
                            fontSize: 12.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          <Eye size={13} /> Lihat
                        </button>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--txt-muted)' }}>Belum ada</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: r.type === 'INCOME' ? 'var(--txt-success)' : 'var(--txt-danger)', whiteSpace: 'nowrap' }}>
                      {r.type === 'INCOME' ? '+ ' : '- '}
                      {formatRupiah(r.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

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
