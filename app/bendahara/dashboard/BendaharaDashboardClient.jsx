'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Wallet, TrendingUp, TrendingDown, Plus, FileText, CheckCircle2 } from 'lucide-react';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import MonthlyFinanceChart, { formatMonthKeyLabel, getMonthKey } from '../../../src/components/MonthlyFinanceChart';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';
import InlineNotice from '../../../src/components/InlineNotice';

const CATEGORIES_INCOME = [
  'Dukungan/Hibah Institusi STHM',
  'Kerjasama Bantuan Hukum Kemenkumham',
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
  const [records, setRecords] = useState(initialRecords);
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  const [type, setType] = useState('EXPENSE');
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState(CATEGORIES_EXPENSE[0]);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  const notify = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 5000);
  };

  const formatRupiah = (val) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);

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

  const availableMonths = Array.from(
    new Set(records.map((r) => getMonthKey(r.date)).filter(Boolean))
  ).sort((a, b) => b.localeCompare(a));

  const visibleRecords =
    selectedMonth === 'ALL'
      ? records
      : records.filter((r) => getMonthKey(r.date) === selectedMonth);

  const visibleIncome = visibleRecords
    .filter((r) => r.type === 'INCOME')
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const visibleExpense = visibleRecords
    .filter((r) => r.type === 'EXPENSE')
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);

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

    setLoading(true);
    try {
      const res = await fetch('/api/finances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          category,
          amount: parseFloat(amount),
          description,
          date: txDate,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setRecords((prev) => [data.record, ...prev]);
        setAmount('');
        setDescription('');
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

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
          Lampiran F · Standar pelaporan keuangan LKBH STHM
        </span>
        <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, color: 'var(--ink)', margin: '6px 0 8px', letterSpacing: '-0.02em' }}>
          Buku Kas &amp; Ikhtisar Arus Keuangan Lembaga
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
          Pengelolaan alokasi DIPA/APBN, operasional bantuan hukum pro bono, administrasi kesekretariatan, dan transparansi anggaran penanganan perkara.
        </p>
      </div>

      {/* Ringkasan Eksekutif (Chart.js Universal / Seluruh Waktu) */}
      <DashboardChartSection
        title="Ikhtisar Universal (Seluruh Waktu)"
        charts={[
          {
            title: 'Pemasukan vs Pengeluaran (Rp)',
            type: 'bar',
            labels: ['Pemasukan', 'Pengeluaran'],
            values: [liveIncome, liveExpense],
            colors: ['#3b4a2e', '#a35d4b'],
          },
          {
            title: 'Alokasi Pengeluaran per Kategori',
            type: 'doughnut',
            labels: expenseLabels,
            values: expenseValues,
          },
        ]}
        highlights={[
          { label: 'Total Pemasukan', value: formatRupiah(liveIncome), accent: '#3b4a2e' },
          { label: 'Total Pengeluaran', value: formatRupiah(liveExpense), accent: '#991b1b' },
          { label: 'Saldo Kas Bersih', value: formatRupiah(liveBalance), accent: liveBalance >= 0 ? '#22352b' : '#991b1b' },
        ]}
      />

      {/* Time-Series Per Bulan (Masuk & Keluar per Bulan) */}
      <MonthlyFinanceChart
        records={records}
        selectedMonth={selectedMonth}
        onSelectMonth={setSelectedMonth}
      />

      {readOnly && (
        <div style={{ marginBottom: 18, padding: '12px 16px', borderRadius: 10, background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a', fontSize: 13, fontWeight: 600 }}>
          Mode Pengawasan Keuangan: Anda hanya dapat memantau ikhtisar dan rincian kas. Pencatatan transaksi hanya dilakukan oleh Bendahara LKBH.
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: readOnly ? '1fr' : '1.2fr 2fr', gap: 20 }}>
        {/* Form Input Transaksi — khusus BENDAHARA */}
        {!readOnly && (
        <form onSubmit={handleSubmit} noValidate style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 22 }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Plus size={18} /> Catat Transaksi Keuangan
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>
              Tipe Transaksi
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => {
                    setType('INCOME');
                    setCategory(CATEGORIES_INCOME[0]);
                  }}
                  style={{
                    padding: '8px 12px', borderRadius: 6, fontSize: 13, fontWeight: 600,
                    border: `1px solid ${type === 'INCOME' ? '#16a34a' : '#cbd5e1'}`,
                    background: type === 'INCOME' ? '#f0fdf4' : '#f8fafc',
                    color: type === 'INCOME' ? '#15803d' : '#64748b', cursor: 'pointer'
                  }}
                >
                  Pemasukan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setType('EXPENSE');
                    setCategory(CATEGORIES_EXPENSE[0]);
                  }}
                  style={{
                    padding: '8px 12px', borderRadius: 6, fontSize: 13, fontWeight: 600,
                    border: `1px solid ${type === 'EXPENSE' ? '#dc2626' : '#cbd5e1'}`,
                    background: type === 'EXPENSE' ? '#fef2f2' : '#f8fafc',
                    color: type === 'EXPENSE' ? '#b91c1c' : '#64748b', cursor: 'pointer'
                  }}
                >
                  Pengeluaran
                </button>
              </div>
            </label>

            <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>
              Tanggal Transaksi
              <input
                type="date"
                required
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: 6, border: '1px solid #cbd5e1', marginTop: 4, fontSize: 13, boxSizing: 'border-box' }}
              />
            </label>

            <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>
              Kategori Alokasi
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: 6, border: '1px solid #cbd5e1', marginTop: 4, fontSize: 13 }}
              >
                {(type === 'INCOME' ? CATEGORIES_INCOME : CATEGORIES_EXPENSE).map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </label>

            <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>
              Jumlah Nominal (Rp)
              <span style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#64748b', marginTop: 2 }}>
                Contoh: <strong>2.500.000</strong>
              </span>
              <input
                type="text"
                inputMode="numeric"
                required
                placeholder="Jumlah Nominal (Rp)"
                value={String(amount || '').replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                style={{ width: '100%', padding: '10px 14px', borderRadius: 6, border: '1px solid #cbd5e1', marginTop: 4, fontSize: 13 }}
              />
            </label>

            <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>
              Uraian / Keterangan Transaksi
              <textarea
                rows={3}
                required
                placeholder="Misal: Biaya transportasi pendampingan sidang ke Pengadilan Negeri Jakarta Timur."
                value={description}
                onChange={(e) => setDescription(filterSafeTextInput(e.target.value, notify))}
                style={{ width: '100%', padding: '10px 14px', borderRadius: 6, border: '1px solid #cbd5e1', marginTop: 4, fontSize: 13, lineHeight: 1.5 }}
              />
              <span style={{ fontSize: 11, fontWeight: 500, color: description.trim().length < 10 ? '#dc2626' : '#16a34a', display: 'block', marginTop: 3 }}>
                Minimal 10 karakter ({description.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '12px', background: '#16a34a', color: '#fff', border: 'none',
                borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', marginTop: 6
              }}
            >
              <CheckCircle2 size={16} /> {loading ? 'Menyimpan...' : 'Simpan ke Buku Kas'}
            </button>
            <InlineNotice
              notice={
                notice
                  ? {
                      type: /gagal|wajib|kurang|karakter|dilarang|tidak/i.test(notice) ? 'error' : 'success',
                      text: notice,
                    }
                  : null
              }
              style={{ marginTop: 2 }}
            />
          </div>
        </form>
        )}

        {/* Tabel Catatan Transaksi */}
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 22, overflowX: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
              Rincian Pembukuan Kas ({visibleRecords.length})
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, fontWeight: 600, background: '#f8fafc' }}
              >
                <option value="ALL">Semua Waktu (Universal)</option>
                {availableMonths.map((mk) => (
                  <option key={mk} value={mk}>{formatMonthKeyLabel(mk)}</option>
                ))}
              </select>
              {selectedMonth !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth('ALL')}
                  style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer', color: '#334155' }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {selectedMonth !== 'ALL' && (
            <div style={{ marginBottom: 12, padding: '8px 12px', borderRadius: 8, background: '#eff6ff', border: '1px solid #bfdbfe', fontSize: 12, color: '#1e3a8a', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <span>Menampilkan periode: <strong>{formatMonthKeyLabel(selectedMonth)}</strong></span>
              <span>
                Masuk: <strong style={{ color: '#16a34a' }}>{formatRupiah(visibleIncome)}</strong> · Keluar: <strong style={{ color: '#dc2626' }}>{formatRupiah(visibleExpense)}</strong>
              </span>
            </div>
          )}

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontWeight: 600 }}>
                <th style={{ padding: '10px 14px', textAlign: 'left' }}>Tanggal</th>
                <th style={{ padding: '10px 14px', textAlign: 'left' }}>Kategori & Uraian</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>Nominal</th>
              </tr>
            </thead>
            <tbody>
              {visibleRecords.length === 0 ? (
                <tr>
                  <td colSpan="3" style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                    Tidak ada transaksi pada periode ini.
                  </td>
                </tr>
              ) : (
              visibleRecords.map((r) => {
                const isIncome = r.type === 'INCOME';
                return (
                  <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px', verticalAlign: 'top', color: '#64748b', fontSize: 12, whiteSpace: 'nowrap' }}>
                      {new Intl.DateTimeFormat('id-ID', { dateStyle: 'short' }).format(new Date(r.date))}
                    </td>
                    <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                      <strong style={{ display: 'block', color: '#0f172a' }}>{r.category}</strong>
                      <span style={{ fontSize: 12, color: '#475569' }}>{r.description}</span>
                    </td>
                    <td style={{ padding: '12px 14px', verticalAlign: 'top', textAlign: 'right', fontWeight: 700, color: isIncome ? '#16a34a' : '#dc2626', whiteSpace: 'nowrap' }}>
                      {isIncome ? '+ ' : '- '}
                      {formatRupiah(r.amount)}
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
