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
  '#1F4E42',
  '#B6914B',
  '#1D4ED8',
  '#15803D',
  '#991B1B',
  '#5A6B64',
  '#2A6556',
  '#8A671F',
  '#4C667D',
  '#64748B',
];

function formatCompactValue(raw) {
  const num = Number(raw || 0);
  if (!Number.isFinite(num)) return '0';
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')}M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')}jt`;
  }
  if (abs >= 1_000) {
    return `${sign}${(abs / 1_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')}rb`;
  }
  return `${sign}${Math.round(abs)}`;
}

function createBarValuePlugin(horizontal) {
  return {
    id: 'barValueLabels',
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      const dataset = chart.data.datasets[0];
      if (!dataset) return;
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data) return;

      ctx.save();
      ctx.font = '600 11px Poppins, sans-serif';
      ctx.fillStyle = '#0F2A24';

      meta.data.forEach((barElement, index) => {
        const val = Number(dataset.data[index] || 0);
        if (!val || val <= 0) return; // Sembunyikan angka 0 agar bersih
        const label = formatCompactValue(val);

        if (horizontal) {
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, barElement.x + 6, barElement.y);
        } else {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(label, barElement.x, barElement.y - 5);
        }
      });

      ctx.restore();
    },
  };
}

function SingleChartCard({ chart }) {
  const {
    title,
    type = 'bar',
    labels = [],
    values = [],
    colors,
    horizontal = false,
  } = chart;

  const palette =
    colors && colors.length > 0
      ? colors
      : labels.map((_, i) => DEFAULT_COLORS[i % DEFAULT_COLORS.length]);
  const isAllZero = values.length === 0 || values.every((v) => !v || Number(v) === 0);

  if (type === 'doughnut') {
    const total = values.reduce((sum, v) => sum + Number(v || 0), 0);
    const doughnutData = isAllZero
      ? {
          labels: ['Belum ada data'],
          datasets: [{ data: [1], backgroundColor: ['#E2DDD4'], borderWidth: 0 }],
        }
      : {
          labels,
          datasets: [
            {
              data: values,
              backgroundColor: palette,
              borderColor: '#FFFFFF',
              borderWidth: 2,
            },
          ],
        };

    const doughnutOptions = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: !isAllZero,
          callbacks: {
            label(ctx) {
              const val = Number(ctx.raw || 0);
              const pct = total > 0 ? Math.round((val / total) * 100) : 0;
              return ` ${ctx.label}: ${val.toLocaleString('id-ID')} (${pct}%)`;
            },
          },
        },
      },
    };

    return (
      <div
        style={{
          background: 'var(--surface-subtle)',
          borderRadius: 10,
          border: '1.5px solid var(--card-border)',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', marginBottom: 12 }}>
          {title}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 18,
            flex: 1,
          }}
        >
          {/* Doughnut with Center Total */}
          <div style={{ position: 'relative', width: 176, height: 176, flexShrink: 0 }}>
            <Doughnut data={doughnutData} options={doughnutOptions} />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
              }}
            >
              <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--muted)', lineHeight: 1.2 }}>
                Total
              </span>
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  color: 'var(--ink)',
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.2,
                  marginTop: 2,
                }}
              >
                {formatCompactValue(total)}
              </span>
            </div>
          </div>

          {/* Right-Side Legend with Compact Numbers (Collision-Free) */}
          <div
            style={{
              flex: '1 1 150px',
              minWidth: 145,
              maxHeight: 196,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 7,
            }}
          >
            {isAllZero ? (
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Belum ada data tercatat</div>
            ) : (
              labels.map((lbl, idx) => {
                const val = Number(values[idx] || 0);
                const color = palette[idx % palette.length];
                return (
                  <div
                    key={`${lbl}-${idx}`}
                    title={`${lbl}: ${val.toLocaleString('id-ID')}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '5px 9px',
                      borderRadius: 7,
                      background: '#FFFFFF',
                      border: '1px solid #E5DDD0',
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 7,
                        minWidth: 0,
                        fontSize: 12,
                        fontWeight: 500,
                        color: 'var(--ink-secondary)',
                      }}
                    >
                      <span
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: 3,
                          background: color,
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {lbl}
                      </span>
                    </span>
                    <strong
                      style={{
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: 'var(--ink)',
                        fontVariantNumeric: 'tabular-nums',
                        flexShrink: 0,
                      }}
                    >
                      {formatCompactValue(val)}
                    </strong>
                  </div>
                );
              })
            )}
          </div>
        </div>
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
    layout: {
      padding: horizontal ? { right: 34, top: 4 } : { top: 22, right: 4 },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label(ctx) {
            const val = Number(ctx.raw || 0);
            return ` ${ctx.label}: ${val.toLocaleString('id-ID')}`;
          },
        },
      },
    },
    scales: horizontal
      ? {
          x: { beginAtZero: true, ticks: { precision: 0, font: { size: 11 } }, grid: { color: '#EFE7DA' } },
          y: { ticks: { font: { size: 11 } }, grid: { display: false } },
        }
      : {
          y: { beginAtZero: true, ticks: { precision: 0, font: { size: 11 } }, grid: { color: '#EFE7DA' } },
          x: { ticks: { font: { size: 11 } }, grid: { display: false } },
        },
  };

  const barPlugin = createBarValuePlugin(horizontal);

  return (
    <div
      style={{
        background: 'var(--surface-subtle)',
        borderRadius: 10,
        border: '1.5px solid var(--card-border)',
        padding: 16,
      }}
    >
      <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', marginBottom: 12 }}>
        {title}
      </div>
      <div style={{ position: 'relative', height: 220, width: '100%' }}>
        <Bar data={barData} options={barOptions} plugins={[barPlugin]} />
      </div>
    </div>
  );
}

export default function DashboardChartSection({ title, charts = [], highlights = [], children, style }) {
  return (
    <section className="ui-card" style={{ marginBottom: 24, ...style }}>
      {title && (
        <h2
          style={{
            fontFamily: 'Poppins, sans-serif',
            fontSize: 16,
            fontWeight: 600,
            color: 'var(--ink)',
            margin: '0 0 16px',
          }}
        >
          {title}
        </h2>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            charts.length >= 2
              ? 'repeat(auto-fit, minmax(280px, 1fr))'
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
                  background: '#FFFFFF',
                  border: '1px solid var(--line)',
                }}
              >
                <div>
                  <div style={{ fontSize: 13, color: 'var(--ink-secondary)', fontWeight: 500 }}>
                    {item.label}
                  </div>
                  {item.href && (
                    <Link
                      href={item.href}
                      style={{
                        fontSize: 12,
                        color: 'var(--olive)',
                        fontWeight: 600,
                        textDecoration: 'none',
                      }}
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
