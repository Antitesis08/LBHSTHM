'use client';

import Link from 'next/link';
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const DEFAULT_COLORS = [
  '#2563eb',
  '#16a34a',
  '#d97706',
  '#7c3aed',
  '#0d9488',
  '#dc2626',
  '#0284c7',
  '#4338ca',
  '#c2410c',
  '#475569',
];

function SingleChartCard({ chart }) {
  const {
    title,
    type = 'bar',
    labels = [],
    values = [],
    colors,
    horizontal = false,
  } = chart;

  const palette = colors && colors.length > 0 ? colors : labels.map((_, i) => DEFAULT_COLORS[i % DEFAULT_COLORS.length]);
  const isAllZero = values.length === 0 || values.every((v) => !v || Number(v) === 0);

  if (type === 'doughnut') {
    const doughnutData = isAllZero
      ? {
          labels: ['Belum ada data'],
          datasets: [{ data: [1], backgroundColor: ['#e2e8f0'], borderWidth: 0 }],
        }
      : {
          labels,
          datasets: [
            {
              data: values,
              backgroundColor: palette,
              borderColor: '#ffffff',
              borderWidth: 2,
            },
          ],
        };

    const doughnutOptions = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '64%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { boxWidth: 11, padding: 10, font: { size: 11 } },
        },
        tooltip: { enabled: !isAllZero },
      },
    };

    return (
      <div style={{ background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0', padding: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 10 }}>{title}</div>
        <div style={{ position: 'relative', height: 220, width: '100%' }}>
          <Doughnut data={doughnutData} options={doughnutOptions} />
        </div>
        {isAllZero && (
          <div style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
            Belum ada data tercatat
          </div>
        )}
      </div>
    );
  }

  const barData = {
    labels,
    datasets: [
      {
        label: title,
        data: values,
        backgroundColor: palette,
        borderRadius: 6,
        maxBarThickness: 36,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: horizontal ? 'y' : 'x',
    plugins: {
      legend: { display: false },
    },
    scales: horizontal
      ? {
          x: { beginAtZero: true, ticks: { precision: 0, font: { size: 11 } }, grid: { color: '#f1f5f9' } },
          y: { ticks: { font: { size: 11 } }, grid: { display: false } },
        }
      : {
          y: { beginAtZero: true, ticks: { precision: 0, font: { size: 11 } }, grid: { color: '#f1f5f9' } },
          x: { ticks: { font: { size: 11 } }, grid: { display: false } },
        },
  };

  return (
    <div style={{ background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0', padding: 14 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 10 }}>{title}</div>
      <div style={{ position: 'relative', height: 220, width: '100%' }}>
        <Bar data={barData} options={barOptions} />
      </div>
    </div>
  );
}

export default function DashboardChartSection({ title, charts = [], highlights = [], children }) {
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
      {title && (
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 14px' }}>
          {title}
        </h2>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            charts.length >= 2
              ? 'repeat(auto-fit, minmax(260px, 1fr))'
              : 'minmax(280px, 1.6fr) minmax(200px, 1fr)',
          gap: 16,
          alignItems: 'stretch',
        }}
      >
        {charts.map((chart) => (
          <SingleChartCard key={chart.title} chart={chart} />
        ))}

        {highlights.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 10,
              background: '#f8fafc',
              borderRadius: 10,
              border: '1px solid #e2e8f0',
              padding: 14,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Ringkasan Singkat
            </div>
            {highlights.map((item) => (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: '#fff',
                  border: '1px solid #e2e8f0',
                }}
              >
                <div>
                  <div style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>{item.label}</div>
                  {item.href && (
                    <Link
                      href={item.href}
                      style={{ fontSize: 11, color: 'var(--primary, #3b4a2e)', fontWeight: 600, textDecoration: 'none' }}
                    >
                      Lihat →
                    </Link>
                  )}
                </div>
                <strong style={{ fontSize: 16, fontWeight: 800, color: item.accent || '#0f172a', whiteSpace: 'nowrap' }}>
                  {item.value}
                </strong>
              </div>
            ))}
          </div>
        )}
      </div>

      {children && <div style={{ marginTop: 14 }}>{children}</div>}
    </section>
  );
}
