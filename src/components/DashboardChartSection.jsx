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
  '#3b4a2e',
  '#c99d2b',
  '#5a7690',
  '#6d8b66',
  '#a35d4b',
  '#64748b',
  '#22352b',
  '#8c7a4b',
  '#4c667d',
  '#94a3b8',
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
      <div style={{ background: 'var(--surface-subtle)', borderRadius: 10, border: '1.5px solid var(--card-border)', padding: 16 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', marginBottom: 12 }}>{title}</div>
        <div style={{ position: 'relative', height: 220, width: '100%' }}>
          <Doughnut data={doughnutData} options={doughnutOptions} />
        </div>
        {isAllZero && (
          <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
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
      <div style={{ background: 'var(--surface-subtle)', borderRadius: 10, border: '1.5px solid var(--card-border)', padding: 16 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', marginBottom: 12 }}>{title}</div>
        <div style={{ position: 'relative', height: 220, width: '100%' }}>
          <Bar data={barData} options={barOptions} />
        </div>
      </div>
  );
}

export default function DashboardChartSection({ title, charts = [], highlights = [], children, style }) {
  return (
    <section className="ui-card" style={{ marginBottom: 24, ...style }}>
      {title && (
        <h2 style={{ fontFamily: 'Poppins, sans-serif', fontSize: 16, fontWeight: 600, color: 'var(--ink)', margin: '0 0 16px' }}>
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
              gap: 8,
              background: 'var(--surface-subtle)',
              borderRadius: 10,
              border: '1.5px solid var(--card-border)',
              padding: 16,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)', marginBottom: 4 }}>
              Ringkasan singkat
            </div>
            {highlights.map((item) => (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: '#ffffff',
                  border: '1px solid var(--line)',
                }}
              >
                <div>
                  <div style={{ fontSize: 13, color: 'var(--ink-secondary)', fontWeight: 500 }}>{item.label}</div>
                  {item.href && (
                    <Link
                      href={item.href}
                      style={{ fontSize: 12, color: 'var(--olive)', fontWeight: 600, textDecoration: 'none' }}
                    >
                      Lihat
                    </Link>
                  )}
                </div>
                <strong
                  style={{
                    fontFamily: 'Poppins, sans-serif',
                    fontSize: 18,
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                    color: item.accent || 'var(--ink)',
                    whiteSpace: 'nowrap',
                  }}
                >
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
