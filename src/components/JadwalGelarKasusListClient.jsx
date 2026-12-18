'use client';

import { useState, useMemo } from 'react';
import { ChevronDown, ChevronRight, Search, User, Eye, ArrowLeft, CalendarDays, FileText } from 'lucide-react';
import JadwalGelarKasusActions from './JadwalGelarKasusActions';
import FileActionButtons from './FileActionButtons';
import SuratUndanganPreviewModal, { ATTENDANCE_NOTE } from './SuratUndanganPreviewModal';

function getStatusBadge(stage) {
  if (stage === 'GELAR_KASUS_SELESAI') {
    return { label: 'Selesai', bg: '#dcfce7', color: '#166534' };
  }
  if (stage === 'GELAR_KASUS_LO_SIGNED') {
    return { label: 'LO Bertanda Tangan — Siap Disebarkan', bg: '#dbeafe', color: '#1e40af' };
  }
  if (stage === 'GELAR_KASUS_LO_SENT') {
    return { label: 'Draf LO di Kepala LKBH (TTD Ketua STHM)', bg: '#e0f2fe', color: '#0369a1' };
  }
  return { label: 'Terjadwal', bg: '#fef3c7', color: '#92400e' };
}

function getLoTabBadge(stage) {
  if (stage === 'GELAR_KASUS_SELESAI') {
    return { label: 'Selesai & Disebarkan', bg: '#dcfce7', color: '#166534' };
  }
  if (stage === 'GELAR_KASUS_LO_SIGNED') {
    return { label: 'LO Bertanda Tangan — Siap Disebarkan', bg: '#dbeafe', color: '#1e40af' };
  }
  if (stage === 'GELAR_KASUS_LO_SENT') {
    return { label: 'Menunggu TTD Ketua STHM & Unggah Kepala LKBH', bg: '#e0f2fe', color: '#0369a1' };
  }
  return { label: 'Belum Ada Legal Opinion', bg: '#fef3c7', color: '#92400e' };
}

function isPendingForJadwalTab(schedule, userRole) {
  if (!schedule) return false;
  if (userRole === 'KEPALA_LKBH' || userRole === 'SEKRETARIS') return false;
  return schedule.stage !== 'GELAR_KASUS_SELESAI';
}

function isPendingForLoTab(schedule, userRole) {
  if (!schedule) return false;
  if (userRole === 'KEPALA_LKBH') {
    return schedule.stage === 'GELAR_KASUS_LO_SENT' || schedule.stage === 'GELAR_KASUS_LO_SIGNED';
  }
  if (userRole === 'SEKRETARIS') return schedule.stage === 'GELAR_KASUS';
  return false;
}

export default function JadwalGelarKasusListClient({ schedules = [], allLkbhUsers = [], userRole }) {
  const hasPendingLoForKepala =
    userRole === 'KEPALA_LKBH' &&
    schedules.some((s) => s.stage === 'GELAR_KASUS_LO_SENT' || s.stage === 'GELAR_KASUS_LO_SIGNED');

  const [activeTab, setActiveTab] = useState(hasPendingLoForKepala ? 'lo' : 'jadwal');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [openUsers, setOpenUsers] = useState({});
  const [selectedScheduleId, setSelectedScheduleId] = useState(null);
  const [previewSchedule, setPreviewSchedule] = useState(null);

  const canPrintPhysical = userRole === 'KEPALA_LKBH' || userRole === 'SEKRETARIS';
  const canManageLo = userRole === 'KEPALA_LKBH' || userRole === 'SEKRETARIS';

  const hasPendingJadwal = useMemo(
    () => schedules.some((s) => isPendingForJadwalTab(s, userRole)),
    [schedules, userRole]
  );
  const hasPendingLo = useMemo(
    () => schedules.some((s) => isPendingForLoTab(s, userRole)),
    [schedules, userRole]
  );

  const tabBaseSchedules = useMemo(() => {
    if (activeTab === 'lo' && !canManageLo) {
      return schedules.filter((s) => s.canViewDistributedLo && s.normalizedLoUrl);
    }
    return schedules;
  }, [schedules, activeTab, canManageLo]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tabBaseSchedules.filter((s) => {
      if (stageFilter !== 'ALL' && s.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        (s.caseCode || '').toLowerCase().includes(q) ||
        (s.caseTitle || '').toLowerCase().includes(q) ||
        (s.clientName || '').toLowerCase().includes(q) ||
        (s.location || '').toLowerCase().includes(q)
      );
    });
  }, [tabBaseSchedules, search, stageFilter]);

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((s) => {
      const key = s.clientName || 'Pemohon Umum';
      if (!map.has(key)) map.set(key, { key, name: key, items: [] });
      map.get(key).items.push(s);
    });
    return Array.from(map.values());
  }, [filtered]);

  const selectedSchedule = useMemo(
    () => schedules.find((s) => s.id === selectedScheduleId) || null,
    [schedules, selectedScheduleId]
  );

  const autoOpenUsers = search.trim().length > 0;

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSelectedScheduleId(null);
    setStageFilter('ALL');
  };

  return (
    <div>
      {/* 2 Tab Utama: Jadwal & Undangan vs Legal Opinion (LO) */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <button
          type="button"
          onClick={() => switchTab('jadwal')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 20px',
            borderRadius: 10,
            border: `2px solid ${activeTab === 'jadwal' ? '#1e40af' : '#cbd5e1'}`,
            background: activeTab === 'jadwal' ? '#eff6ff' : '#fff',
            color: activeTab === 'jadwal' ? '#1e3a8a' : '#334155',
            fontSize: 15.5,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          <CalendarDays size={18} />
          <span>Jadwal &amp; Undangan</span>
          {hasPendingJadwal && (
            <span
              aria-label="Ada jadwal perlu perhatian"
              style={{ width: 10, height: 10, borderRadius: '50%', background: '#dc2626', flexShrink: 0 }}
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => switchTab('lo')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 20px',
            borderRadius: 10,
            border: `2px solid ${activeTab === 'lo' ? '#0f766e' : '#cbd5e1'}`,
            background: activeTab === 'lo' ? '#f0fdfa' : '#fff',
            color: activeTab === 'lo' ? '#115e59' : '#334155',
            fontSize: 15.5,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          <FileText size={18} />
          <span>Legal Opinion (LO)</span>
          {hasPendingLo && (
            <span
              aria-label="Ada Legal Opinion perlu tindakan"
              style={{ width: 10, height: 10, borderRadius: '50%', background: '#dc2626', flexShrink: 0 }}
            />
          )}
        </button>
      </div>

      {/* LANGKAH 1: Pilih Klien & Perkara */}
      {!selectedSchedule ? (
        <div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14, padding: '14px 16px', borderRadius: 12, background: '#fff', border: '1px solid #e2e8f0' }}>
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
              <Search size={17} color="#64748b" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari pemohon, kode perkara, atau lokasi..."
                style={{ width: '100%', padding: '10px 12px 10px 38px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 15, boxSizing: 'border-box' }}
              />
            </div>
            {(activeTab === 'jadwal' || canManageLo) && (
              <select
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                style={{ padding: '10px 14px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 14.5, fontWeight: 600, background: '#fff' }}
              >
                <option value="ALL">Semua Status ({tabBaseSchedules.length})</option>
                <option value="GELAR_KASUS">Terjadwal</option>
                <option value="GELAR_KASUS_LO_SENT">Menunggu TTD &amp; Unggah Kepala LKBH</option>
                <option value="GELAR_KASUS_LO_SIGNED">LO Bertanda Tangan — Siap Disebarkan</option>
                <option value="GELAR_KASUS_SELESAI">Selesai</option>
              </select>
            )}
          </div>

          {grouped.length === 0 ? (
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 36, textAlign: 'center', color: '#475569', fontSize: 15.5, fontWeight: 600 }}>
              {activeTab === 'lo'
                ? 'Belum ada dokumen Legal Opinion yang tersedia untuk ditampilkan.'
                : 'Belum ada undangan Jadwal Gelar Kasus yang sesuai filter.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {grouped.map((group) => {
                const isUserOpen = autoOpenUsers || Boolean(openUsers[group.key]);
                const pendingCount = group.items.filter((s) =>
                  activeTab === 'lo'
                    ? isPendingForLoTab(s, userRole)
                    : isPendingForJadwalTab(s, userRole)
                ).length;

                return (
                  <div key={group.key} style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
                    <button
                      type="button"
                      onClick={() => setOpenUsers((p) => ({ ...p, [group.key]: !p[group.key] }))}
                      style={{
                        width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '15px 18px', background: isUserOpen ? '#f8fafc' : '#fff', border: 'none', cursor: 'pointer', textAlign: 'left',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {isUserOpen ? <ChevronDown size={20} color="#334155" /> : <ChevronRight size={20} color="#64748b" />}
                        <User size={19} color="#3730a3" />
                        <strong style={{ fontSize: 17, color: '#0f172a' }}>{group.name}</strong>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        {pendingCount > 0 && (
                          <span
                            style={{
                              fontSize: 13,
                              fontWeight: 800,
                              padding: '4px 11px',
                              borderRadius: 999,
                              background: '#dc2626',
                              color: '#fff',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {pendingCount} Perlu Aksi
                          </span>
                        )}
                        <span style={{ fontSize: 13, fontWeight: 700, padding: '4px 11px', borderRadius: 999, background: '#f1f5f9', color: '#334155' }}>
                          {group.items.length} Perkara
                        </span>
                      </div>
                    </button>

                    {isUserOpen && (
                      <div style={{ padding: '12px 16px 14px 26px', borderTop: '1px solid #e2e8f0', background: '#fafafa', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {group.items.map((s) => {
                          const badge = activeTab === 'lo' ? getLoTabBadge(s.stage) : getStatusBadge(s.stage);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setSelectedScheduleId(s.id)}
                              style={{
                                width: '100%',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 12,
                                padding: '14px 16px',
                                background: '#fff',
                                border: '1.5px solid #cbd5e1',
                                borderRadius: 10,
                                cursor: 'pointer',
                                textAlign: 'left',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 14, fontWeight: 800, background: '#f1f5f9', padding: '4px 9px', borderRadius: 6, color: '#0f172a', whiteSpace: 'nowrap' }}>
                                  {s.caseCode}
                                </span>
                                <span style={{ fontSize: 15.5, fontWeight: 700, color: '#0f172a' }}>
                                  {s.caseTitle}
                                </span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                                <span style={{ fontSize: 13.5, color: '#475569', whiteSpace: 'nowrap', fontWeight: 600 }}>{s.dayDateStr}</span>
                                <span style={{ fontSize: 13, fontWeight: 700, padding: '5px 11px', borderRadius: 999, background: badge.bg, color: badge.color }}>
                                  {badge.label}
                                </span>
                                <ChevronRight size={18} color="#475569" />
                              </div>
                            </button>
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
      ) : (
        /* LANGKAH 2: Detail Lebar Penuh Sesuai Tab Aktif */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <button
              type="button"
              onClick={() => setSelectedScheduleId(null)}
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

          <div style={{ background: '#fff', border: '1.5px solid #cbd5e1', borderRadius: 12, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#475569' }}>
                  {selectedSchedule.caseCode} · Pemohon: {selectedSchedule.clientName}
                </div>
                <h2 style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: '#0f172a' }}>
                  {selectedSchedule.caseTitle}
                </h2>
              </div>
              {(() => {
                const badge = activeTab === 'lo' ? getLoTabBadge(selectedSchedule.stage) : getStatusBadge(selectedSchedule.stage);
                return (
                  <span style={{ fontSize: 13.5, fontWeight: 700, padding: '6px 12px', borderRadius: 999, background: badge.bg, color: badge.color }}>
                    {badge.label}
                  </span>
                );
              })()}
            </div>

            {activeTab === 'jadwal' ? (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, fontSize: 14.5, marginBottom: 16, background: '#f8fafc', padding: 16, borderRadius: 10, border: '1px solid #e2e8f0' }}>
                  <div><div style={{ fontSize: 13, color: '#64748b', marginBottom: 2 }}>No. Surat Undangan</div><strong>{selectedSchedule.invitationNumber || '-'}</strong></div>
                  <div><div style={{ fontSize: 13, color: '#64748b', marginBottom: 2 }}>Hari &amp; Tanggal</div><strong>{selectedSchedule.dayDateStr}</strong></div>
                  <div><div style={{ fontSize: 13, color: '#64748b', marginBottom: 2 }}>Waktu</div><strong>{selectedSchedule.timeStr} WIB</strong></div>
                  <div><div style={{ fontSize: 13, color: '#64748b', marginBottom: 2 }}>Lokasi</div><strong>{selectedSchedule.location || '-'}</strong></div>
                  <div><div style={{ fontSize: 13, color: '#64748b', marginBottom: 2 }}>Dresscode</div><strong>{selectedSchedule.dresscode || 'Pakaian yang berlaku pada hari tersebut'}</strong></div>
                  <div><div style={{ fontSize: 13, color: '#64748b', marginBottom: 2 }}>Nomor BAGK</div><strong>{selectedSchedule.bagkNumber || '-'}</strong></div>
                </div>

                <div style={{ fontSize: 15, color: '#1e293b', marginBottom: 14, lineHeight: 1.6 }}>
                  <strong>Agenda:</strong> {selectedSchedule.notes || '-'}
                </div>

                <div style={{ padding: '12px 16px', borderRadius: 8, background: '#fef3c7', border: '1.5px solid #f59e0b', fontSize: 14.5, fontWeight: 700, color: '#92400e', marginBottom: 16 }}>
                  Catatan: {ATTENDANCE_NOTE}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setPreviewSchedule(selectedSchedule)}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 8,
                      padding: '12px 18px', borderRadius: 8, border: 'none',
                      background: '#1e40af', color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer',
                    }}
                  >
                    <Eye size={17} /> {canPrintPhysical ? 'Preview & Cetak Surat Undangan' : 'Lihat Surat Undangan'}
                  </button>
                </div>

                {userRole === 'KEPALA_LKBH' && (
                  <JadwalGelarKasusActions
                    hearingId={selectedSchedule.id}
                    stage={selectedSchedule.stage}
                    role={userRole}
                    loFileName={selectedSchedule.loFileName}
                    loFileUrl={selectedSchedule.loFileUrl}
                    invitedOfficials={selectedSchedule.invitedOfficials}
                    mode="jadwal"
                  />
                )}
              </div>
            ) : (
              <div>
                {selectedSchedule.canViewDistributedLo && selectedSchedule.normalizedLoUrl && (
                  <div style={{ marginBottom: 16, padding: 18, borderRadius: 10, background: '#f0fdf4', border: '1.5px solid #86efac', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                      <div style={{ fontSize: 15.5, fontWeight: 800, color: '#166534' }}>
                        Legal Opinion: {selectedSchedule.loFileName}
                      </div>
                      <FileActionButtons
                        fileUrl={selectedSchedule.normalizedLoUrl}
                        fileName={selectedSchedule.loFileName || 'Legal_Opinion.pdf'}
                        previewLabel="Preview Layar Penuh"
                        downloadLabel="Unduh PDF"
                        variant="green"
                      />
                    </div>
                    <iframe
                      src={selectedSchedule.normalizedLoUrl}
                      title={`Preview ${selectedSchedule.loFileName}`}
                      style={{ width: '100%', height: 420, border: '1px solid #bbf7d0', borderRadius: 8, background: '#fff' }}
                    />
                  </div>
                )}

                {canManageLo && (
                  <JadwalGelarKasusActions
                    hearingId={selectedSchedule.id}
                    stage={selectedSchedule.stage}
                    role={userRole}
                    loFileName={selectedSchedule.loFileName}
                    loFileUrl={selectedSchedule.loFileUrl}
                    invitedOfficials={selectedSchedule.invitedOfficials}
                    allLkbhUsers={allLkbhUsers}
                    mode="lo"
                  />
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <SuratUndanganPreviewModal
        open={Boolean(previewSchedule)}
        onClose={() => setPreviewSchedule(null)}
        canPrintPhysical={canPrintPhysical}
        defaultMode="daring"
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
                })),
              }
            : null
        }
      />
    </div>
  );
}
