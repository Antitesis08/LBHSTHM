'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, ChevronRight, Search, User, FolderOpen, ArrowRight } from 'lucide-react';

const STATUS_META = {
  DIAJUKAN: { label: 'Diajukan', bg: '#fef3c7', color: '#92400e' },
  MENUNGGU_DOKUMEN: { label: 'Perlu Revisi Berkas', bg: '#fee2e2', color: '#991b1b' },
  DIVERIFIKASI: { label: 'Diverifikasi', bg: '#dbeafe', color: '#1e40af' },
  DITUGASKAN: { label: 'Ditugaskan', bg: '#e0e7ff', color: '#3730a3' },
  PROSES: { label: 'Proses', bg: '#eff6ff', color: '#1d4ed8' },
  MENUNGGU_VERIFIKASI_SEKRETARIS: { label: 'Verifikasi Akhir', bg: '#fff7ed', color: '#c2410c' },
  SELESAI: { label: 'Selesai', bg: '#dcfce7', color: '#166534' },
  DITOLAK: { label: 'Ditolak', bg: '#fee2e2', color: '#991b1b' },
};

function getStatusBadge(status) {
  return STATUS_META[status] || { label: status || '-', bg: '#f1f5f9', color: '#475569' };
}

function getUserName(item) {
  return item.clientName || item.client?.name || 'Pemohon Umum';
}

function getUserEmail(item) {
  return item.clientEmail || item.client?.email || '';
}

function getConsultantName(item) {
  return item.consultantName || item.consultant?.user?.name || 'Belum ditugaskan';
}

function formatDate(val) {
  if (!val) return '-';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(d);
}

function isCasePending(item, pendingMode) {
  if (!item) return false;
  if (pendingMode === 'NONE') return false;
  if (pendingMode === 'DOSSIER') {
    return item.status === 'SELESAI' && !item.isArchived;
  }
  if (pendingMode === 'VERIFIKASI') {
    return item.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS';
  }
  if (pendingMode === 'ADMIN_ASSIGN') {
    const hasConsultant = Boolean(
      item.consultantId ||
        item.consultant ||
        (item.consultantName && item.consultantName !== 'Belum ditugaskan')
    );
    return item.status === 'DIVERIFIKASI' && !hasConsultant;
  }
  if (pendingMode === 'BENDAHARA') {
    return ['DITUGASKAN', 'PROSES'].includes(item.status) && (!item.expenses || item.expenses.length === 0);
  }
  if (pendingMode === 'CUSTOMER') {
    return item.status === 'MENUNGGU_DOKUMEN';
  }
  if (pendingMode === 'CONSULTANT') {
    return ['DITUGASKAN', 'PROSES'].includes(item.status);
  }
  if (pendingMode === 'PARALEGAL') {
    return ['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN'].includes(item.status);
  }
  if (pendingMode === 'PENGAWAS') {
    return (
      item.status !== 'DITOLAK' &&
      (!item.registrationNumber || !item.bagkNumber || (item.status === 'SELESAI' && !item.isArchived))
    );
  }
  return !['SELESAI', 'DITOLAK'].includes(item.status);
}

export default function GroupedCaseAccordion({
  cases = [],
  groupByUser = true,
  enableFilters = true,
  initialStatus = 'ALL',
  pendingMode = 'DEFAULT',
  emptyMessage = 'Belum ada data perkara.',
  renderRightSummary,
  renderDetail,
}) {
  const [search, setSearch] = useState('');
  const [userFilter, setUserFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState(initialStatus || 'ALL');
  const [openUsers, setOpenUsers] = useState({});
  const [selectedCaseId, setSelectedCaseId] = useState(null);

  const userOptions = useMemo(() => {
    const map = new Map();
    cases.forEach((c) => {
      const name = getUserName(c);
      const email = getUserEmail(c);
      const key = email ? `${name}__${email}` : name;
      if (!map.has(key)) map.set(key, { key, name, email, count: 0 });
      map.get(key).count += 1;
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [cases]);

  const statusOptions = useMemo(() => {
    const set = new Set();
    cases.forEach((c) => {
      if (c.status) set.add(c.status);
    });
    return Array.from(set);
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (userFilter !== 'ALL') {
        const name = getUserName(c);
        const email = getUserEmail(c);
        const key = email ? `${name}__${email}` : name;
        if (key !== userFilter) return false;
      }
      if (!q) return true;
      return (
        (c.code || '').toLowerCase().includes(q) ||
        (c.title || '').toLowerCase().includes(q) ||
        getUserName(c).toLowerCase().includes(q) ||
        getUserEmail(c).toLowerCase().includes(q) ||
        getConsultantName(c).toLowerCase().includes(q)
      );
    });
  }, [cases, search, userFilter, statusFilter]);

  const groupedUsers = useMemo(() => {
    const map = new Map();
    filteredCases.forEach((c) => {
      const name = getUserName(c);
      const email = getUserEmail(c);
      const key = email ? `${name}__${email}` : name;
      if (!map.has(key)) map.set(key, { key, name, email, items: [] });
      map.get(key).items.push(c);
    });
    return Array.from(map.values());
  }, [filteredCases]);

  const isAutoExpandUsers = search.trim().length > 0 || userFilter !== 'ALL';

  const toggleUser = (key) => {
    setOpenUsers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selectedCase = selectedCaseId
    ? filteredCases.find((c) => c.id === selectedCaseId) || null
    : null;

  // Step 2: Focused single-case detail panel (full width, large typography)
  if (selectedCase) {
    const badge = getStatusBadge(selectedCase.status);
    const docsCount = selectedCase.documentsCount ?? selectedCase.documents?.length ?? null;
    const dossierLabel = selectedCase.dossierNumber || selectedCase.dossierCode || null;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <button
            type="button"
            onClick={() => setSelectedCaseId(null)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 16px',
              borderRadius: 8,
              border: '1.5px solid #cbd5e1',
              background: '#fff',
              color: '#0f172a',
              fontSize: 15,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={18} /> Kembali ke Daftar Klien
          </button>
        </div>

        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 24 }}>
          <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: 16, marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', background: '#f1f5f9', padding: '4px 10px', borderRadius: 6 }}>
                {selectedCase.code}
              </span>
              <span style={{ fontSize: 13.5, fontWeight: 700, padding: '4px 12px', borderRadius: 999, background: badge.bg, color: badge.color }}>
                {badge.label}
              </span>
              <span style={{ fontSize: 14, fontWeight: 600, color: '#334155' }}>
                Pemohon: <strong>{getUserName(selectedCase)}</strong>
              </span>
            </div>
            <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0f172a', lineHeight: 1.35 }}>
              {selectedCase.title}
            </h3>
          </div>

          <div style={{ fontSize: 14.5 }}>
            {renderDetail ? (
              renderDetail(selectedCase)
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 15 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                  <div>
                    <div style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>Pemohon (Klien)</div>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginTop: 2 }}>{getUserName(selectedCase)}</div>
                    {getUserEmail(selectedCase) && <div style={{ fontSize: 13.5, color: '#475569' }}>{getUserEmail(selectedCase)}</div>}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>Petugas</div>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginTop: 2 }}>{getConsultantName(selectedCase)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>Tanggal Masuk</div>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginTop: 2 }}>{formatDate(selectedCase.createdAt)}</div>
                  </div>
                  {(docsCount !== null || dossierLabel || selectedCase.sprinNumber) && (
                    <div>
                      <div style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>Info Administrasi</div>
                      <div style={{ fontSize: 14, color: '#334155', fontWeight: 600, marginTop: 2 }}>
                        {docsCount !== null ? `${docsCount} Berkas` : ''}
                        {selectedCase.sprinNumber ? `${docsCount !== null ? ' · ' : ''}${selectedCase.sprinNumber}` : ''}
                        {selectedCase.isArchived ? ` · Dossier: ${dossierLabel || 'Terarsip'}` : ''}
                      </div>
                    </div>
                  )}
                </div>

                {selectedCase.description && (
                  <p style={{ margin: 0, fontSize: 15, color: '#334155', lineHeight: 1.65 }}>
                    {selectedCase.description}
                  </p>
                )}

                {selectedCase.actionHref && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
                    <Link
                      href={selectedCase.actionHref}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '12px 20px',
                        borderRadius: 8,
                        background: 'var(--primary, #3b4a2e)',
                        color: '#fff',
                        textDecoration: 'none',
                        fontSize: 15,
                        fontWeight: 700,
                      }}
                    >
                      {selectedCase.actionLabel || 'Buka Detail Perkara'} <ArrowRight size={17} />
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Step 1: Enlarged client & case picker list
  const renderCaseRow = (item) => {
    const badge = getStatusBadge(item.status);
    const needsAction = isCasePending(item, pendingMode);

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => setSelectedCaseId(item.id)}
        className="ui-card-interactive"
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          padding: '14px 16px',
          border: '1.5px solid #cbd5e1',
          borderRadius: 9,
          background: '#fff',
          cursor: 'pointer',
          textAlign: 'left',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 260px' }}>
          <ChevronRight size={18} color="#64748b" style={{ flexShrink: 0 }} />
          <span
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: '#0f172a',
              background: '#f1f5f9',
              padding: '3px 9px',
              borderRadius: 6,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {item.code}
          </span>
          <span
            style={{
              fontSize: 15.5,
              fontWeight: 700,
              color: '#1e293b',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {item.title}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {needsAction && (
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 800,
                padding: '4px 10px',
                borderRadius: 999,
                background: '#dc2626',
                color: '#fff',
                whiteSpace: 'nowrap',
              }}
            >
              Perlu Aksi
            </span>
          )}
          {renderRightSummary && (
            <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
              {renderRightSummary(item)}
            </span>
          )}
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              padding: '4px 11px',
              borderRadius: 999,
              background: badge.bg,
              color: badge.color,
              whiteSpace: 'nowrap',
            }}
          >
            {badge.label}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div>
      {enableFilters && (
        <div
          style={{
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            alignItems: 'center',
            marginBottom: 16,
            padding: '12px 14px',
            borderRadius: 10,
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
          }}
        >
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search size={18} color="#64748b" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={groupByUser ? 'Cari nama pengguna, kode, judul...' : 'Cari kode atau judul perkara...'}
              style={{
                width: '100%',
                padding: '10px 12px 10px 38px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: 15,
                background: '#fff',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {groupByUser && userOptions.length > 1 && (
            <select
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 14.5, background: '#fff', maxWidth: 240 }}
            >
              <option value="ALL">Semua Pengguna ({userOptions.length})</option>
              {userOptions.map((u) => (
                <option key={u.key} value={u.key}>
                  {u.name} ({u.count})
                </option>
              ))}
            </select>
          )}

          {statusOptions.length > 1 && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 14.5, background: '#fff' }}
            >
              <option value="ALL">Semua Status ({cases.length})</option>
              {statusOptions.map((st) => (
                <option key={st} value={st}>
                  {getStatusBadge(st).label}
                </option>
              ))}
            </select>
          )}

          {Object.values(openUsers).some(Boolean) && (
            <button
              type="button"
              onClick={() => setOpenUsers({})}
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                background: '#fff',
                color: '#475569',
                fontSize: 13.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Tutup Semua
            </button>
          )}
        </div>
      )}

      {filteredCases.length === 0 ? (
        <div style={{ padding: 36, textAlign: 'center', color: '#64748b', fontSize: 15, background: '#fff', borderRadius: 10, border: '1px solid #e2e8f0' }}>
          <FolderOpen size={30} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
          <div>{emptyMessage}</div>
        </div>
      ) : !groupByUser ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filteredCases.map(renderCaseRow)}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {groupedUsers.map((group) => {
            const isOpen = isAutoExpandUsers || Boolean(openUsers[group.key]);
            const pendingCount = group.items.filter((item) => isCasePending(item, pendingMode)).length;
            const initials = group.name
              .split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div
                key={group.key}
                className="ui-card-interactive"
                style={{
                  border: `1.5px solid ${isOpen ? '#94a3b8' : '#e2e8f0'}`,
                  borderRadius: 10,
                  background: '#fff',
                  overflow: 'hidden',
                }}
              >
                {/* Level 1: User Row */}
                <button
                  type="button"
                  onClick={() => toggleUser(group.key)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    padding: '15px 18px',
                    background: isOpen ? '#f8fafc' : '#fff',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    {isOpen ? <ChevronDown size={20} color="#334155" /> : <ChevronRight size={20} color="#64748b" />}
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        background: '#e0e7ff',
                        color: '#3730a3',
                        display: 'grid',
                        placeItems: 'center',
                        fontSize: 13.5,
                        fontWeight: 800,
                        flexShrink: 0,
                      }}
                    >
                      {initials || <User size={16} />}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 16.5, fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {group.name}
                      </div>
                      {group.email && (
                        <div style={{ fontSize: 13.5, color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {group.email}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    {pendingCount > 0 && (
                      <span
                        title={`${pendingCount} perkara di bawah ${group.name} memerlukan tindakan`}
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          padding: '5px 12px',
                          borderRadius: 999,
                          background: '#dc2626',
                          color: '#fff',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {pendingCount} Perlu Aksi
                      </span>
                    )}
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        padding: '5px 12px',
                        borderRadius: 999,
                        background: isOpen ? '#0f172a' : '#f1f5f9',
                        color: isOpen ? '#fff' : '#334155',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {group.items.length} Perkara
                    </span>
                  </div>
                </button>

                {/* Level 2: Dropped-down Cases for this User */}
                {isOpen && (
                  <div
                    className="ui-dropdown-reveal"
                    style={{
                      padding: '12px 16px 14px 26px',
                      borderTop: '1px solid #e2e8f0',
                      background: '#fafafa',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    {group.items.map(renderCaseRow)}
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
