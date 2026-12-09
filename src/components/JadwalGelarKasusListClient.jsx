'use client';

import { useState, useMemo } from 'react';
import { ChevronDown, ChevronRight, Search, User, Eye } from 'lucide-react';
import JadwalGelarKasusActions from './JadwalGelarKasusActions';
import FileActionButtons from './FileActionButtons';
import SuratUndanganPreviewModal, { ATTENDANCE_NOTE } from './SuratUndanganPreviewModal';
import { ROLE_LABELS } from '../../lib/roles';

function getStatusBadge(stage) {
  if (stage === 'GELAR_KASUS_SELESAI') {
    return { label: 'Selesai', bg: '#dcfce7', color: '#166534' };
  }
  if (stage === 'GELAR_KASUS_LO_SENT') {
    return { label: 'Menunggu Kepala LKBH', bg: '#e0f2fe', color: '#0369a1' };
  }
  return { label: 'Terjadwal', bg: '#fef3c7', color: '#92400e' };
}

function isSchedulePendingForRole(schedule, userRole) {
  if (!schedule) return false;
  if (userRole === 'SEKRETARIS') return schedule.stage === 'GELAR_KASUS';
  if (userRole === 'KEPALA_LKBH') return schedule.stage === 'GELAR_KASUS_LO_SENT';
  return schedule.stage !== 'GELAR_KASUS_SELESAI';
}

export default function JadwalGelarKasusListClient({ schedules = [], userRole, roleLabel, roleMessage }) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [openUsers, setOpenUsers] = useState({});
  const [openSchedules, setOpenSchedules] = useState({});
  const [previewSchedule, setPreviewSchedule] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return schedules.filter((s) => {
      if (stageFilter !== 'ALL' && s.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        (s.caseCode || '').toLowerCase().includes(q) ||
        (s.caseTitle || '').toLowerCase().includes(q) ||
        (s.clientName || '').toLowerCase().includes(q) ||
        (s.location || '').toLowerCase().includes(q)
      );
    });
  }, [schedules, search, stageFilter]);

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((s) => {
      const key = s.clientName || 'Pemohon Umum';
      if (!map.has(key)) map.set(key, { key, name: key, items: [] });
      map.get(key).items.push(s);
    });
    return Array.from(map.values());
  }, [filtered]);

  const autoOpenUsers = search.trim().length > 0;

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14, padding: '10px 12px', borderRadius: 10, background: '#fff', border: '1px solid #e2e8f0' }}>
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari pemohon, kode perkara, lokasi..."
            style={{ width: '100%', padding: '7px 10px 7px 32px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12, boxSizing: 'border-box' }}
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          style={{ padding: '7px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12, background: '#fff' }}
        >
          <option value="ALL">Semua Status ({schedules.length})</option>
          <option value="GELAR_KASUS">Terjadwal</option>
          <option value="GELAR_KASUS_LO_SENT">Menunggu Kepala LKBH</option>
          <option value="GELAR_KASUS_SELESAI">Selesai</option>
        </select>
      </div>

      {grouped.length === 0 ? (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 32, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
          Belum ada undangan Jadwal Gelar Kasus yang sesuai filter.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {grouped.map((group) => {
            const isUserOpen = autoOpenUsers || Boolean(openUsers[group.key]);
            const pendingCount = group.items.filter((s) => isSchedulePendingForRole(s, userRole)).length;
            return (
              <div key={group.key} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => setOpenUsers((p) => ({ ...p, [group.key]: !p[group.key] }))}
                  style={{
                    width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '11px 16px', background: isUserOpen ? '#f8fafc' : '#fff', border: 'none', cursor: 'pointer', textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {isUserOpen ? <ChevronDown size={16} color="#334155" /> : <ChevronRight size={16} color="#64748b" />}
                    <User size={15} color="#3730a3" />
                    <strong style={{ fontSize: 14, color: '#0f172a' }}>{group.name}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    {pendingCount > 0 && (
                      <span
                        title={`${pendingCount} jadwal gelar kasus belum selesai`}
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: '#dc2626',
                          color: '#fff',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {pendingCount} Perlu Aksi
                      </span>
                    )}
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: '#f1f5f9', color: '#334155' }}>
                      {group.items.length} Jadwal
                    </span>
                  </div>
                </button>

                {isUserOpen && (
                  <div style={{ padding: '10px 14px 12px 24px', borderTop: '1px solid #e2e8f0', background: '#fafafa', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {group.items.map((s) => {
                      const isOpen = Boolean(openSchedules[s.id]);
                      const badge = getStatusBadge(s.stage);
                      return (
                        <div key={s.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
                          <button
                            type="button"
                            onClick={() => setOpenSchedules((p) => ({ ...p, [s.id]: !p[s.id] }))}
                            style={{
                              width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10,
                              padding: '10px 14px', background: isOpen ? '#f8fafc' : '#fff', border: 'none', cursor: 'pointer', textAlign: 'left',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                              {isOpen ? <ChevronDown size={15} color="#334155" /> : <ChevronRight size={15} color="#64748b" />}
                              <span style={{ fontSize: 12, fontWeight: 700, background: '#f1f5f9', padding: '2px 7px', borderRadius: 4, whiteSpace: 'nowrap' }}>
                                {s.caseCode}
                              </span>
                              <span style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {s.caseTitle}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                              <span style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap' }}>{s.dayDateStr}</span>
                              <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 999, background: badge.bg, color: badge.color }}>
                                {badge.label}
                              </span>
                            </div>
                          </button>

                          {isOpen && (
                            <div style={{ padding: 16, borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10, fontSize: 12, marginBottom: 10, background: '#fff', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                                <div><div style={{ color: '#64748b' }}>No. Surat Undangan</div><strong>{s.invitationNumber || '-'}</strong></div>
                                <div><div style={{ color: '#64748b' }}>Hari & Tanggal</div><strong>{s.dayDateStr}</strong></div>
                                <div><div style={{ color: '#64748b' }}>Waktu</div><strong>{s.timeStr} WIB</strong></div>
                                <div><div style={{ color: '#64748b' }}>Lokasi</div><strong>{s.location || '-'}</strong></div>
                                <div><div style={{ color: '#64748b' }}>Dresscode</div><strong>{s.dresscode || 'Pakaian yang berlaku pada hari tersebut'}</strong></div>
                                <div><div style={{ color: '#64748b' }}>Nomor BAGK</div><strong>{s.bagkNumber || '-'}</strong></div>
                              </div>

                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10, padding: '8px 12px', borderRadius: 8, background: '#eff6ff', border: '1px solid #bfdbfe' }}>
                                <div style={{ fontSize: 12, color: '#1e3a8a', fontWeight: 600 }}>
                                  {ATTENDANCE_NOTE}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setPreviewSchedule(s)}
                                  style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 6,
                                    padding: '6px 12px', borderRadius: 6, border: 'none',
                                    background: '#1e40af', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                                  }}
                                >
                                  <Eye size={14} /> Preview & Cetak Surat Undangan
                                </button>
                              </div>

                              <div style={{ fontSize: 13, color: '#334155', marginBottom: 10 }}>
                                <strong>Agenda:</strong> {s.notes || '-'}
                              </div>

                              <div style={{ padding: '8px 12px', borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 12, color: '#92400e' }}>
                                <strong>Pesan untuk {roleLabel}:</strong> {roleMessage}
                              </div>

                              {s.canViewDistributedLo && s.normalizedLoUrl && (
                                <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #86efac', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                                  <div style={{ fontSize: 12, fontWeight: 700, color: '#166534' }}>
                                    Legal Opinion: {s.loFileName}
                                  </div>
                                  <FileActionButtons
                                    fileUrl={s.normalizedLoUrl}
                                    fileName={s.loFileName || 'Legal_Opinion.pdf'}
                                    previewLabel="Preview PDF"
                                    downloadLabel="Unduh PDF"
                                    variant="green"
                                  />
                                </div>
                              )}

                              {(userRole === 'SEKRETARIS' || userRole === 'KEPALA_LKBH') && (
                                <JadwalGelarKasusActions
                                  hearingId={s.id}
                                  stage={s.stage}
                                  role={userRole}
                                  loFileName={s.loFileName}
                                  loFileUrl={s.loFileUrl}
                                  invitedOfficials={s.invitedOfficials}
                                />
                              )}
                            </div>
                          )}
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

      <SuratUndanganPreviewModal
        open={Boolean(previewSchedule)}
        onClose={() => setPreviewSchedule(null)}
        data={
          previewSchedule
            ? {
                invitationNumber: previewSchedule.invitationNumber,
                bagkNumber: previewSchedule.bagkNumber,
                caseCode: previewSchedule.caseCode,
                caseTitle: previewSchedule.caseTitle,
                clientName: previewSchedule.clientName,
                dayDateStr: previewSchedule.dayDateStr,
                timeStr: previewSchedule.timeStr,
                location: previewSchedule.location,
                dresscode: previewSchedule.dresscode,
                agenda: previewSchedule.notes,
                officials: (previewSchedule.invitedOfficials || []).map((o) => ({
                  id: o.id,
                  name: o.name,
                  roleLabel: ROLE_LABELS[o.role] || o.role,
                })),
              }
            : null
        }
      />
    </div>
  );
}
