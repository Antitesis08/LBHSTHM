'use client';

import { Chart as ChartJS, ArcElement, Tooltip } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { AlertCircle, CheckCircle2, Clock, Scale } from 'lucide-react';

ChartJS.register(ArcElement, Tooltip);

export default function CustomerStatusChart({
  total = 0,
  active = 0,
  actionNeeded = 0,
  completed = 0,
  completedRated = 0,
  rejected = 0,
}) {
  const segments = [
    { label: 'Diproses', value: active, color: 'var(--txt-brand)' },
    { label: 'Tindak Lanjut', value: actionNeeded, color: 'var(--txt-danger)' },
    { label: 'Selesai', value: completedRated, color: '#C59A3B' },
    ...(rejected > 0 ? [{ label: 'Ditolak', value: rejected, color: '#78716C' }] : []),
  ];

  const isEmpty = total === 0 || segments.every((s) => s.value === 0);

  const data = isEmpty
    ? {
        labels: ['Belum ada perkara'],
        datasets: [{ data: [1], backgroundColor: ['#E5DDD0'], borderWidth: 0 }],
      }
    : {
        labels: segments.map((s) => s.label),
        datasets: [
          {
            data: segments.map((s) => s.value),
            backgroundColor: segments.map((s) => s.color),
            borderColor: '#FFFFFF',
            borderWidth: 2.5,
            hoverOffset: 3,
          },
        ],
      };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '70%',
    plugins: {
      legend: { display: false },
      tooltip: {
        enabled: !isEmpty,
        backgroundColor: 'var(--bg-sidebar)',
        titleColor: '#F2EEE3',
        bodycolor: '#F2EEE3',
        padding: 9,
        cornerRadius: 8,
        displayColors: true,
      },
    },
  };

  const stats = [
    {
      label: 'Total Perkara',
      value: total,
      icon: Scale,
      accent: 'var(--forest-deep)',
      iconBg: 'var(--surface-subtle)',
      iconColor: 'var(--forest-deep)',
      iconBorder: 'var(--line)',
    },
    {
      label: 'Sedang Diproses',
      value: active,
      icon: Clock,
      accent: '#1F4E42',
      iconBg: '#EDF5F0',
      iconColor: '#1F4E42',
      iconBorder: '#B8D4C4',
    },
    {
      label: 'Perlu Tindak Lanjut',
      value: actionNeeded,
      icon: AlertCircle,
      accent: actionNeeded > 0 ? '#DC2626' : '#8FA39B',
      iconBg: actionNeeded > 0 ? '#FEF2F2' : 'var(--surface-subtle)',
      iconColor: actionNeeded > 0 ? '#991B1B' : 'var(--muted)',
      iconBorder: actionNeeded > 0 ? '#FCA5A5' : 'var(--line)',
      valueColor: actionNeeded > 0 ? '#991B1B' : undefined,
    },
    {
      label: 'Perkara Selesai',
      value: completed,
      icon: CheckCircle2,
      accent: '#C59A3B',
      iconBg: '#FDF8EC',
      iconColor: '#8A671F',
      iconBorder: '#E5D2A3',
    },
  ];

  return (
    <section className="ui-card cust-summary-card">
      <div className="cust-summary-grid">
        {/* Left: Compact Doughnut Chart + Legend */}
        <div className="cust-summary-chart-col">
          <div style={{ position: 'relative', height: 144, width: 144, flexShrink: 0 }}>
            <Doughnut data={data} options={options} />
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
              <span
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: 'var(--fs-xl)',
                  fontWeight: 700,
                  lineHeight: 1,
                  color: 'var(--ink)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {total}
              </span>
              <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 600, color: 'var(--muted)', marginTop: 3 }}>
                Perkara
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '6px 12px',
            }}
          >
            {segments.map((seg) => (
              <div
                key={seg.label}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 'var(--fs-xs)',
                  color: 'var(--ink-secondary)',
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: seg.color,
                    flexShrink: 0,
                  }}
                />
                <span>{seg.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: 4 Compact Horizontal Mini Stat Tiles (2x2) */}
        <div className="cust-mini-stat-grid">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="cust-mini-stat"
                style={{ borderLeft: `3px solid ${item.accent}` }}
              >
                <span
                  className="cust-mini-stat-icon"
                  style={{
                    background: item.iconBg,
                    color: item.iconColor,
                    borderColor: item.iconBorder,
                  }}
                >
                  <Icon size={17} strokeWidth={1.8} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div className="cust-mini-stat-label">{item.label}</div>
                  <div
                    className="cust-mini-stat-value"
                    style={item.valueColor ? { color: item.valueColor } : undefined}
                  >
                    {item.value}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
