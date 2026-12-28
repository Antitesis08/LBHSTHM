'use client';

import { useState, useMemo } from 'react';
import { ChevronDown, ChevronRight, Search, User, Clock } from 'lucide-react';

/**
 * ClientCaseSelector — daftar pengelompokan perkara per Klien (dropdown per klien)
 * dengan pencarian + filter status, lalu klik kasus untuk menampilkan form aksi.
 */
export default function ClientCaseSelector({
  cases = [],
  selectedCaseId,
  onSelectCase,
  isPendingFn,
  renderCaseBadge,
  renderCaseMeta,
  title = 'Daftar Klien & Perkara',
  emptyText = 'Belum ada perkara.',
  accentColor = '#3b4a2e',
  accentBg = '#eef3ec',
  large = false,
}) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'PENDING' | 'DONE'
  const [openClients, setOpenClients] = useState({});

  const groupedClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map = new Map();

    for (const c of cases) {
      const pending = isPendingFn ? Boolean(isPendingFn(c)) : false;
      if (filterMode === 'PENDING' && !pending) continue;
      if (filterMode === 'DONE' && pending) continue;

      const clientName = c.client?.name || 'Pemohon Umum';
      const clientEmail = c.client?.email || '';
      const clientKey = c.client?.id || `${clientName}::${clientEmail}`;

      if (q) {
        const hay = `${clientName} ${clientEmail} ${c.code || ''} ${c.title || ''}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }

      if (!map.has(clientKey)) {
        map.set(clientKey, {
          key: clientKey,
          name: clientName,
          email: clientEmail,
          cases: [],
          pendingCount: 0,
        });
      }
      const g = map.get(clientKey);
      g.cases.push(c);
      if (pending) g.pendingCount += 1;
    }

    return Array.from(map.values()).sort((a, b) => {
      if (b.pendingCount !== a.pendingCount) return b.pendingCount - a.pendingCount;
      return a.name.localeCompare(b.name, 'id');
    });
  }, [cases, search, filterMode, isPendingFn]);

  const totalPendingClients = useMemo(() => {
    const set = new Set();
    for (const c of cases) {
      if (isPendingFn && isPendingFn(c)) {
        set.add(c.client?.id || c.client?.name || c.id);
      }
    }
    return set.size;
  }, [cases, isPendingFn]);

  const toggleClient = (key) => {
    setOpenClients((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border-subtle)', padding: large ? 24 : 18 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0, fontFamily: 'Space Grotesk, sans-serif', fontSize: large ? 18 : 16, fontWeight: 600, color: 'var(--txt-primary)' }}>
          {title} ({groupedClients.length} Klien)
        </h3>
        {totalPendingClients > 0 && (
          <span className="portal-action-pill">
            <span className="portal-action-pill-dot" aria-hidden="true" />
            {totalPendingClients} Klien Perlu Aksi
          </span>
        )}
      </div>

      {/* Search + Filter */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: large ? 12 : 8, marginBottom: large ? 18 : 14 }}>
        <div style={{ position: 'relative' }}>
          <Search size={large ? 18 : 14} color="#64748b" style={{ position: 'absolute', left: large ? 12 : 10, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama klien, kode, atau judul kasus..."
            style={{
              width: '100%',
              padding: large ? '12px 14px 12px 40px' : '8px 10px 8px 32px',
              borderRadius: 8,
              border: '1px solid var(--border-strong)',
              fontSize: large ? 15 : 12.5,
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: large ? 8 : 6, flexWrap: 'wrap' }}>
          {[
            { key: 'ALL', label: 'Semua' },
            { key: 'PENDING', label: 'Perlu Aksi' },
            { key: 'DONE', label: 'Sudah Diproses' },
          ].map((f) => {
            const active = filterMode === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilterMode(f.key)}
                style={{
                  padding: large ? '8px 16px' : '5px 10px',
                  borderRadius: 999,
                  fontSize: large ? 14 : 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: `1px solid ${active ? accentColor : 'var(--border-strong)'}`,
                  background: active ? accentBg : 'var(--bg-card)',
                  color: active ? accentColor : 'var(--txt-muted)',
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Client Accordion List */}
      {groupedClients.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px 12px', color: 'var(--txt-muted)' }}>
          <Clock size={large ? 30 : 26} style={{ margin: '0 auto 8px' }} />
          <div style={{ fontSize: large ? 15 : 13 }}>{emptyText}</div>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: large ? 12 : 10,
            ...(large ? {} : { maxHeight: '68vh', overflowY: 'auto', paddingRight: 2 }),
          }}
        >
          {groupedClients.map((client) => {
            const isOpen = Boolean(openClients[client.key]);
            return (
              <div
                key={client.key}
                style={{
                  border: `1.5px solid ${isOpen ? accentColor : 'var(--border-subtle)'}`,
                  borderRadius: 10,
                  background: 'var(--bg-card)',
                }}
              >
                {/* Client Header Row (Click to toggle dropdown of cases) */}
                <button
                  type="button"
                  onClick={() => toggleClient(client.key)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: large ? 12 : 10,
                    padding: large ? '15px 18px' : '11px 12px',
                    background: isOpen ? accentBg : 'var(--bg-subtle)',
                    border: 'none',
                    borderRadius: isOpen ? '9px 9px 0 0' : 9,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: large ? 12 : 9, minWidth: 0 }}>
                    {isOpen ? (
                      <ChevronDown size={large ? 20 : 16} color={accentColor} style={{ flexShrink: 0 }} />
                    ) : (
                      <ChevronRight size={large ? 20 : 16} color="#64748b" style={{ flexShrink: 0 }} />
                    )}
                    <div
                      style={{
                        width: large ? 36 : 28,
                        height: large ? 36 : 28,
                        borderRadius: '50%',
                        background: '#e2e8f0',
                        color: 'var(--txt-primary)',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <User size={large ? 18 : 14} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: large ? 16.5 : 13, fontWeight: 700, color: 'var(--txt-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {client.name}
                      </div>
                      <div style={{ fontSize: large ? 14 : 11, color: 'var(--txt-muted)', marginTop: 2 }}>
                        {client.cases.length} Perkara
                      </div>
                    </div>
                  </div>

                  {client.pendingCount > 0 ? (
                    <span className="portal-action-pill" style={{ flexShrink: 0 }}>
                      <span className="portal-action-pill-dot" aria-hidden="true" />
                      {client.pendingCount} Perlu Aksi
                    </span>
                  ) : (
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, padding: '4px 10px', borderRadius: 6, background: '#f5f9f4', color: 'var(--txt-brand)', border: '1px solid #c6dfc4', flexShrink: 0 }}>
                      Selesai
                    </span>
                  )}
                </button>

                {/* Dropdown List of Cases for this Client */}
                {isOpen && (
                  <div className="ui-dropdown-reveal" style={{ padding: large ? 12 : 8, display: 'flex', flexDirection: 'column', gap: large ? 10 : 7, borderTop: '1px solid var(--border-subtle)' }}>
                    {client.cases.map((c) => {
                      const isSelected = selectedCaseId === c.id;
                      return (
                        <div
                          key={c.id}
                          onClick={() => onSelectCase(c)}
                          style={{
                            padding: large ? '14px 16px' : '10px 12px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            border: `1.5px solid ${isSelected ? accentColor : 'var(--border-strong)'}`,
                            background: isSelected ? accentBg : 'var(--bg-card)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: large ? 14.5 : 12, color: 'var(--txt-primary)' }}>{c.code}</strong>
                            {renderCaseBadge ? renderCaseBadge(c) : null}
                          </div>
                          <div style={{ fontSize: large ? 16 : 12.5, fontWeight: 700, color: 'var(--txt-primary)', marginTop: 6 }}>
                            {c.title}
                          </div>
                          {renderCaseMeta ? (
                            <div style={{ fontSize: large ? 13.5 : 11, color: 'var(--txt-muted)', marginTop: 4 }}>
                              {renderCaseMeta(c)}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
