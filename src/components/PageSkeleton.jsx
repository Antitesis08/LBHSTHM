export function ChatSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '16px 4px' }} aria-busy="true" aria-label="Memuat pesan">
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', maxWidth: '72%' }}>
        <span className="ui-skel ui-skel-circle" style={{ width: 32, height: 32, flexShrink: 0 }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="ui-skel" style={{ width: 110, height: 12 }} />
          <span className="ui-skel" style={{ width: '100%', height: 52, borderRadius: 12 }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', justifyContent: 'flex-end', marginLeft: 'auto', maxWidth: '68%', width: '100%' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
          <span className="ui-skel" style={{ width: 90, height: 12 }} />
          <span className="ui-skel" style={{ width: '100%', height: 44, borderRadius: 12 }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', maxWidth: '62%' }}>
        <span className="ui-skel ui-skel-circle" style={{ width: 32, height: 32, flexShrink: 0 }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="ui-skel" style={{ width: 120, height: 12 }} />
          <span className="ui-skel" style={{ width: '100%', height: 38, borderRadius: 12 }} />
        </div>
      </div>
    </div>
  );
}

export default function PageSkeleton({ variant = 'dashboard' }) {
  if (variant === 'table') {
    return (
      <div className="cust-page ui-page-skeleton-delayed" aria-busy="true" aria-label="Memuat tabel halaman">
        {/* Header Skeleton */}
        <div className="cust-header-row">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: '1 1 280px' }}>
            <span className="ui-skel" style={{ width: 180, height: 14 }} />
            <span className="ui-skel" style={{ width: 280, maxWidth: '80%', height: 30 }} />
            <span className="ui-skel" style={{ width: 420, maxWidth: '95%', height: 16 }} />
          </div>
          <span className="ui-skel" style={{ width: 160, height: 42, borderRadius: 10 }} />
        </div>

        {/* Table Card Skeleton */}
        <div className="ui-table-card">
          <div
            style={{
              background: 'var(--forest-deep)',
              borderBottom: '2px solid var(--gold-cream)',
              padding: '14px 18px',
              display: 'grid',
              gridTemplateColumns: '2fr 1.2fr 1fr 0.8fr',
              gap: 16,
            }}
          >
            <span className="ui-skel-dark" style={{ width: '65%', height: 14 }} />
            <span className="ui-skel-dark" style={{ width: '55%', height: 14 }} />
            <span className="ui-skel-dark" style={{ width: '60%', height: 14 }} />
            <span className="ui-skel-dark" style={{ width: '70%', height: 14, marginLeft: 'auto' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <div
                key={row}
                style={{
                  padding: '16px 18px',
                  borderBottom: row < 5 ? '1px solid var(--line)' : 'none',
                  background: row % 2 === 1 ? 'var(--surface-subtle)' : 'var(--paper)',
                  display: 'grid',
                  gridTemplateColumns: '2fr 1.2fr 1fr 0.8fr',
                  gap: 16,
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span className="ui-skel" style={{ width: '82%', height: 15 }} />
                  <span className="ui-skel" style={{ width: '54%', height: 12 }} />
                </div>
                <span className="ui-skel" style={{ width: '75%', height: 14 }} />
                <span className="ui-skel ui-skel-pill" style={{ width: 96, height: 24 }} />
                <span className="ui-skel" style={{ width: 88, height: 32, marginLeft: 'auto' }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'detail') {
    return (
      <div className="cust-page ui-page-skeleton-delayed" style={{ maxWidth: 1000 }} aria-busy="true" aria-label="Memuat detail halaman">
        <span className="ui-skel" style={{ width: 96, height: 20 }} />

        {/* Detail Header Card */}
        <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span className="ui-skel" style={{ width: 140, height: 28 }} />
            <span className="ui-skel ui-skel-pill" style={{ width: 110, height: 26 }} />
          </div>
          <span className="ui-skel" style={{ width: '68%', height: 28 }} />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="ui-skel" style={{ width: 110, height: 24 }} />
            <span className="ui-skel" style={{ width: 100, height: 24 }} />
            <span className="ui-skel" style={{ width: 130, height: 24 }} />
          </div>
        </div>

        {/* Stepper Card */}
        <div className="ui-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <span className="ui-skel ui-skel-circle" style={{ width: 32, height: 32 }} />
              <span className="ui-skel" style={{ width: '75%', height: 12 }} />
            </div>
          ))}
        </div>

        {/* Tab Bar Skeleton */}
        <div className="cust-tabs-bar">
          {[140, 115, 110, 120].map((w, i) => (
            <span key={i} className="ui-skel" style={{ width: w, height: 36, borderRadius: 8 }} />
          ))}
        </div>

        {/* Content Card */}
        <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span className="ui-skel" style={{ width: 220, height: 20 }} />
          <span className="ui-skel" style={{ width: '100%', height: 14 }} />
          <span className="ui-skel" style={{ width: '92%', height: 14 }} />
          <span className="ui-skel" style={{ width: '78%', height: 14 }} />
        </div>
      </div>
    );
  }

  // Default: 'dashboard'
  return (
    <div className="cust-page ui-page-skeleton-delayed" aria-busy="true" aria-label="Memuat dashboard">
      {/* Header Skeleton */}
      <div className="cust-header-row">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: '1 1 280px' }}>
          <span className="ui-skel" style={{ width: 200, height: 14 }} />
          <span className="ui-skel" style={{ width: 260, maxWidth: '80%', height: 32 }} />
          <span className="ui-skel" style={{ width: 420, maxWidth: '95%', height: 15 }} />
        </div>
        <span className="ui-skel" style={{ width: 190, height: 44, borderRadius: 10 }} />
      </div>

      {/* Unified Summary Card Skeleton (Chart + 2x2 Mini Stats) */}
      <div className="ui-card cust-summary-card">
        <div className="cust-summary-grid">
          <div className="cust-summary-chart-col">
            <span className="ui-skel ui-skel-circle" style={{ width: 140, height: 140 }} />
            <div style={{ display: 'flex', gap: 10 }}>
              <span className="ui-skel" style={{ width: 58, height: 12 }} />
              <span className="ui-skel" style={{ width: 64, height: 12 }} />
              <span className="ui-skel" style={{ width: 52, height: 12 }} />
            </div>
          </div>
          <div className="cust-mini-stat-grid">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="cust-mini-stat">
                <span className="ui-skel" style={{ width: 36, height: 36, borderRadius: 9, flexShrink: 0 }} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span className="ui-skel" style={{ width: '65%', height: 12 }} />
                  <span className="ui-skel" style={{ width: 42, height: 24 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section Title + Case Cards Skeleton */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <span className="ui-skel" style={{ width: 190, height: 22 }} />
        <span className="ui-skel" style={{ width: 150, height: 36, borderRadius: 9 }} />
      </div>

      {[0, 1].map((idx) => (
        <div key={idx} className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: '1 1 280px' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <span className="ui-skel" style={{ width: 120, height: 24 }} />
                <span className="ui-skel" style={{ width: 110, height: 24 }} />
              </div>
              <span className="ui-skel" style={{ width: '72%', height: 22 }} />
            </div>
            <span className="ui-skel" style={{ width: 124, height: 38, borderRadius: 8 }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
            {[0, 1, 2, 3, 4].map((s) => (
              <div key={s} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <span className="ui-skel ui-skel-circle" style={{ width: 28, height: 28 }} />
                <span className="ui-skel" style={{ width: '70%', height: 11 }} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
