'use client';

import { useEffect, useState } from 'react';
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

const CHART_FONT_SIZES = {
  sm: { tick: 10, barVal: 10, totalLabel: 10, totalVal: 18 },
  md: { tick: 11, barVal: 11, totalLabel: 11, totalVal: 20 },
  lg: { tick: 12.5, barVal: 12.5, totalLabel: 12.5, totalVal: 22 },
};

const doughnutCenterTotalPlugin = {
  id: 'doughnutCenterTotal',
  afterDraw(chart) {
    const cfg = chart.options?.plugins?.doughnutCenterTotal;
    if (!cfg || !cfg.enabled) return;
    const meta = chart.getDatasetMeta(0);
    const firstArc = meta?.data?.[0];
    if (!firstArc) return;
    const { ctx } = chart;
    const cx = firstArc.x;
    const cy = firstArc.y;
    const labelSz = cfg.labelSize || 11;
    const valSz = cfg.valueSize || 20;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${labelSz}px Poppins, sans-serif`;
    ctx.fillStyle = '#4B5B53';
    ctx.fillText('Total', cx, cy - 10);
    ctx.font = `700 ${valSz}px Poppins, sans-serif`;
    ctx.fillStyle = '#0F2A24';
    ctx.fillText(String(cfg.value ?? '0'), cx, cy + 10);
    ctx.restore();
  },
};

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend, doughnutCenterTotalPlugin);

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

function createBarValuePlugin(horizontal, fontSize = 11) {
  return {
    id: 'barValueLabels',
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      const dataset = chart.data.datasets[0];
      if (!dataset) return;
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data) return;

      ctx.save();
      ctx.font = `600 ${fontSize}px Poppins, sans-serif`;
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

function SingleChartCard({ chart, fontScale = 'md' }) {
  const {
    title,
    type = 'bar',
    labels = [],
    values = [],
    colors,
    horizontal = false,
  } = chart;
  const fs = CHART_FONT_SIZES[fontScale] || CHART_FONT_SIZES.md;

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
        doughnutCenterTotal: {
          enabled: true,
          value: formatCompactValue(total),
          labelSize: fs.totalLabel,
          valueSize: fs.totalVal,
        },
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
        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', marginBottom: 12 }}>
          {title}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 14,
            flex: 1,
          }}
        >
          {/* Doughnut with Center Total drawn directly on canvas (immune to CSS zoom) */}
          <div style={{ position: 'relative', width: 152, height: 152, flexShrink: 0 }}>
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </div>

          {/* Right-Side Legend with Compact Numbers (Collision-Free) */}
          <div
            style={{
              flex: '1 1 120px',
              minWidth: 118,
              maxHeight: 186,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {isAllZero ? (
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>Belum ada data tercatat</div>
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
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 500,
                        color: 'var(--txt-secondary)',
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
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        color: 'var(--txt-primary)',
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
          x: { beginAtZero: true, ticks: { precision: 0, font: { size: fs.tick } }, grid: { color: '#EFE7DA' } },
          y: { ticks: { font: { size: fs.tick } }, grid: { display: false } },
        }
      : {
          y: { beginAtZero: true, ticks: { precision: 0, font: { size: fs.tick } }, grid: { color: '#EFE7DA' } },
          x: { ticks: { font: { size: fs.tick } }, grid: { display: false } },
        },
  };

  const barPlugin = createBarValuePlugin(horizontal, fs.barVal);

  return (
    <div
      style={{
        background: 'var(--surface-subtle)',
        borderRadius: 10,
        border: '1.5px solid var(--card-border)',
        padding: 16,
      }}
    >
      <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', marginBottom: 12 }}>
        {title}
      </div>
      <div style={{ position: 'relative', height: 220, width: '100%' }}>
        <Bar data={barData} options={barOptions} plugins={[barPlugin]} />
      </div>
    </div>
  );
}

export default function DashboardChartSection({ title, charts = [], highlights = [], children, style }) {
  const [fontScale, setFontScale] = useState('md');

  useEffect(() => {
    const syncScale = () => {
      const attr = document.documentElement.getAttribute('data-font-scale');
      setFontScale(attr === 'sm' || attr === 'lg' ? attr : 'md');
    };
    syncScale();
    const handler = (e) => {
      const next = e?.detail;
      setFontScale(next === 'sm' || next === 'lg' ? next : 'md');
    };
    window.addEventListener('lbh-font-scale-change', handler);
    return () => window.removeEventListener('lbh-font-scale-change', handler);
  }, []);

  return (
    <section className="ui-card" style={{ marginBottom: 24, ...style }}>
      {title && (
        <h2
          style={{
            fontFamily: 'Poppins, sans-serif',
            fontSize: 'var(--fs-md)',
            fontWeight: 600,
            color: 'var(--txt-primary)',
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
          <SingleChartCard key={`${chart.title}-${fontScale}`} chart={chart} fontScale={fontScale} />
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
            <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--txt-muted)', marginBottom: 4 }}>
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
                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', fontWeight: 500 }}>
                    {item.label}
                  </div>
                  {item.href && (
                    <Link
                      href={item.href}
                      style={{
                        fontSize: 'var(--fs-xs)',
                        color: 'var(--txt-brand)',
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
                    fontSize: 'var(--fs-lg)',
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
