'use client';

import { useState, useMemo } from 'react';
import { ChevronDown, ChevronRight, Search, User, Clock } from 'lucide-react';

/**
 * ClientCaseSelector — panel kiri pengelompokan perkara per Klien (dropdown per klien)
 * dengan pencarian + filter status, lalu klik kasus untuk menampilkan form aksi di panel kanan.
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
  accentColor = '#16a34a',
  accentBg = '#f0fdf4',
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
    <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 18 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
          {title} ({groupedClients.length} Klien)
        </h3>
        {totalPendingClients > 0 && (
          <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 9px', borderRadius: 999, background: '#dc2626', color: '#fff' }}>
            {totalPendingClients} Klien Perlu Aksi
          </span>
        )}
      </div>

      {/* Search + Filter */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
        <div style={{ position: 'relative' }}>
          <Search size={14} color="#64748b" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama klien, kode, atau judul kasus..."
            style={{
              width: '100%',
              padding: '8px 10px 8px 32px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: 12.5,
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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
                  padding: '5px 10px',
                  borderRadius: 999,
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: `1px solid ${active ? accentColor : '#cbd5e1'}`,
                  background: active ? accentBg : '#fff',
                  color: active ? accentColor : '#475569',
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
        <div style={{ textAlign: 'center', padding: '28px 12px', color: '#94a3b8' }}>
          <Clock size={26} style={{ margin: '0 auto 8px' }} />
          <div style={{ fontSize: 13 }}>{emptyText}</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: '68vh', overflowY: 'auto', paddingRight: 2 }}>
          {groupedClients.map((client) => {
            const isOpen = Boolean(openClients[client.key]);
            return (
              <div
                key={client.key}
                style={{
                  border: `1px solid ${isOpen ? accentColor : '#e2e8f0'}`,
                  borderRadius: 10,
                  background: '#fff',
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
                    gap: 10,
                    padding: '11px 12px',
                    background: isOpen ? accentBg : '#f8fafc',
                    border: 'none',
                    borderRadius: isOpen ? '9px 9px 0 0' : 9,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    {isOpen ? (
                      <ChevronDown size={16} color={accentColor} style={{ flexShrink: 0 }} />
                    ) : (
                      <ChevronRight size={16} color="#64748b" style={{ flexShrink: 0 }} />
                    )}
                    <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#e2e8f0', color: '#1e293b', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      <User size={14} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {client.name}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        {client.cases.length} Perkara
                      </div>
                    </div>
                  </div>

                  {client.pendingCount > 0 ? (
                    <span style={{ fontSize: 10.5, fontWeight: 800, padding: '3px 8px', borderRadius: 999, background: '#dc2626', color: '#fff', flexShrink: 0 }}>
                      {client.pendingCount} Perlu Aksi
                    </span>
                  ) : (
                    <span style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 8px', borderRadius: 999, background: '#dcfce7', color: '#166534', flexShrink: 0 }}>
                      Selesai
                    </span>
                  )}
                </button>

                {/* Dropdown List of Cases for this Client */}
                {isOpen && (
                  <div className="ui-dropdown-reveal" style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 7, borderTop: '1px solid #e2e8f0' }}>
                    {client.cases.map((c) => {
                      const isSelected = selectedCaseId === c.id;
                      return (
                        <div
                          key={c.id}
                          onClick={() => onSelectCase(c)}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            border: `1.5px solid ${isSelected ? accentColor : '#e2e8f0'}`,
                            background: isSelected ? accentBg : '#fff',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: 12, color: '#0f172a' }}>{c.code}</strong>
                            {renderCaseBadge ? renderCaseBadge(c) : null}
                          </div>
                          <div style={{ fontSize: 12.5, fontWeight: 600, color: '#1e293b', marginTop: 4 }}>
                            {c.title}
                          </div>
                          {renderCaseMeta ? (
                            <div style={{ fontSize: 11, color: '#64748b', marginTop: 3 }}>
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
