'use client';

import { useState, useMemo } from 'react';
import {
  Chart as ChartJS,
  BarElement,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { CalendarDays } from 'lucide-react';

ChartJS.register(BarElement, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend);

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const FULL_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function formatRupiah(val) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val || 0);
}

function formatCompactRupiah(val) {
  const num = Number(val || 0);
  if (Math.abs(num) >= 1_000_000_000) return `Rp ${(num / 1_000_000_000).toFixed(1)} M`;
  if (Math.abs(num) >= 1_000_000) return `Rp ${(num / 1_000_000).toFixed(1)} jt`;
  if (Math.abs(num) >= 1_000) return `Rp ${(num / 1_000).toFixed(0)} rb`;
  return `Rp ${num}`;
}

export function getMonthKey(dateInput) {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatMonthKeyLabel(monthKey) {
  if (!monthKey || monthKey === 'ALL') return 'Semua Waktu (Universal)';
  const [y, m] = monthKey.split('-');
  const idx = Number(m) - 1;
  if (idx < 0 || idx > 11) return monthKey;
  return `${FULL_MONTHS[idx]} ${y}`;
}

export default function MonthlyFinanceChart({ records = [], selectedMonth = 'ALL', onSelectMonth }) {
  const currentYear = new Date().getFullYear();

  const availableYears = useMemo(() => {
    const set = new Set([currentYear]);
    records.forEach((r) => {
      const d = new Date(r.date);
      if (!isNaN(d.getTime())) set.add(d.getFullYear());
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [records, currentYear]);

  const [selectedYear, setSelectedYear] = useState(availableYears[0] || currentYear);

  const { monthlyIncome, monthlyExpense, activeMonthRows, yearIncome, yearExpense } = useMemo(() => {
    const inc = Array(12).fill(0);
    const exp = Array(12).fill(0);
    const txCount = Array(12).fill(0);

    records.forEach((r) => {
      const d = new Date(r.date);
      if (isNaN(d.getTime()) || d.getFullYear() !== selectedYear) return;
      const m = d.getMonth();
      const amt = Number(r.amount || 0);
      if (r.type === 'INCOME') inc[m] += amt;
      else if (r.type === 'EXPENSE') exp[m] += amt;
      txCount[m] += 1;
    });

    const rows = [];
    for (let m = 0; m < 12; m++) {
      if (txCount[m] > 0) {
        const key = `${selectedYear}-${String(m + 1).padStart(2, '0')}`;
        rows.push({
          monthKey: key,
          label: `${FULL_MONTHS[m]} ${selectedYear}`,
          income: inc[m],
          expense: exp[m],
          net: inc[m] - exp[m],
          count: txCount[m],
        });
      }
    }

    return {
      monthlyIncome: inc,
      monthlyExpense: exp,
      activeMonthRows: rows.reverse(),
      yearIncome: inc.reduce((a, b) => a + b, 0),
      yearExpense: exp.reduce((a, b) => a + b, 0),
    };
  }, [records, selectedYear]);

  const chartData = {
    labels: SHORT_MONTHS,
    datasets: [
      {
        label: 'Kas Masuk',
        data: monthlyIncome,
        backgroundColor: '#15803D',
        borderRadius: 5,
        maxBarThickness: 24,
      },
      {
        label: 'Kas Keluar',
        data: monthlyExpense,
        backgroundColor: '#dc2626',
        borderRadius: 5,
        maxBarThickness: 24,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: { boxWidth: 12, font: { size: 12 } },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${formatRupiah(ctx.parsed.y)}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: '#f1f5f9' },
        ticks: {
          font: { size: 11 },
          callback: (val) => formatCompactRupiah(val),
        },
      },
      x: {
        grid: { display: false },
        ticks: { font: { size: 11 } },
      },
    },
  };

  return (
    <section
      style={{
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        padding: 20,
        marginBottom: 24,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarDays size={18} color="#1d4ed8" />
            <h2 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: '#0f172a' }}>
              Tren Arus Kas Per Bulan (Time-Series {selectedYear})
            </h2>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-xs)', color: '#64748b' }}>
            Perbandingan dana masuk & keluar tiap bulan. Klik bulan di tabel bawah untuk memfilter rincian transaksi.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 'var(--fs-xs)', color: '#64748b', fontWeight: 600 }}>Tahun:</span>
          {availableYears.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setSelectedYear(yr)}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                border: '1px solid',
                borderColor: selectedYear === yr ? '#0f172a' : '#cbd5e1',
                background: selectedYear === yr ? '#0f172a' : '#fff',
                color: selectedYear === yr ? '#fff' : '#334155',
                fontSize: 'var(--fs-xs)',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {yr}
            </button>
          ))}
        </div>
      </div>

      {/* Ringkasan 1 baris tahun terpilih */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 'var(--fs-xs)', color: '#475569', marginBottom: 12 }}>
        <span>Masuk {selectedYear}: <strong style={{ color: '#15803D' }}>{formatRupiah(yearIncome)}</strong></span>
        <span>Keluar {selectedYear}: <strong style={{ color: '#dc2626' }}>{formatRupiah(yearExpense)}</strong></span>
        <span>Selisih {selectedYear}: <strong style={{ color: yearIncome - yearExpense >= 0 ? '#15803d' : '#b91c1c' }}>{formatRupiah(yearIncome - yearExpense)}</strong></span>
      </div>

      {/* Grafik Time-Series 12 Bulan */}
      <div style={{ position: 'relative', height: 250, width: '100%', background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0', padding: 12, boxSizing: 'border-box' }}>
        <Bar data={chartData} options={chartOptions} />
      </div>

      {/* Rekap Ringkas Per Bulan */}
      <div style={{ marginTop: 16, overflowX: 'auto' }}>
        {activeMonthRows.length === 0 ? (
          <div style={{ padding: 14, textAlign: 'center', fontSize: 'var(--fs-xs)', color: '#64748b', background: '#f8fafc', borderRadius: 8 }}>
            Belum ada transaksi tercatat pada tahun {selectedYear}.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--fs-sm)' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                <th style={{ padding: '9px 12px', textAlign: 'left' }}>Bulan</th>
                <th style={{ padding: '9px 12px', textAlign: 'right' }}>Kas Masuk (+)</th>
                <th style={{ padding: '9px 12px', textAlign: 'right' }}>Kas Keluar (-)</th>
                <th style={{ padding: '9px 12px', textAlign: 'right' }}>Selisih Bulan</th>
                {onSelectMonth && <th style={{ padding: '9px 12px', textAlign: 'right' }}>Filter Rincian</th>}
              </tr>
            </thead>
            <tbody>
              {activeMonthRows.map((row) => {
                const isSelected = selectedMonth === row.monthKey;
                return (
                  <tr
                    key={row.monthKey}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      background: isSelected ? '#eff6ff' : 'transparent',
                    }}
                  >
                    <td style={{ padding: '9px 12px', fontWeight: 700, color: '#0f172a' }}>
                      {row.label} <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 500, color: '#64748b' }}>({row.count} trx)</span>
                    </td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 600, color: '#15803D' }}>
                      {formatRupiah(row.income)}
                    </td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 600, color: '#dc2626' }}>
                      {formatRupiah(row.expense)}
                    </td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 700, color: row.net >= 0 ? '#15803d' : '#b91c1c' }}>
                      {row.net >= 0 ? '+ ' : ''}{formatRupiah(row.net)}
                    </td>
                    {onSelectMonth && (
                      <td style={{ padding: '9px 12px', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => onSelectMonth(isSelected ? 'ALL' : row.monthKey)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 6,
                            border: '1px solid',
                            borderColor: isSelected ? '#1d4ed8' : '#cbd5e1',
                            background: isSelected ? '#1d4ed8' : '#fff',
                            color: isSelected ? '#fff' : '#0f172a',
                            fontSize: 'var(--fs-2xs)',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {isSelected ? 'Terpilih ✓' : 'Lihat Bulan Ini'}
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
