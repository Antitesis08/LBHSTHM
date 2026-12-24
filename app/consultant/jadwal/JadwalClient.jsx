'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Calendar, Play, Eye, AlertCircle, Clock } from 'lucide-react';

const SERVICE_LABELS = {
  KONSULTASI_HUKUM: 'Konsultasi Hukum',
  PENDAMPINGAN_HUKUM: 'Pendampingan Hukum',
  LEGAL_OPINION: 'Legal Opinion',
  MEDIASI: 'Mediasi',
  PENDAFTARAN_HKI: 'Pendaftaran HKI',
  PRO_BONO: 'Pro Bono',
};

function statusBadge(status) {
  const map = {
    DIAJUKAN: { label: 'Diajukan', bg: '#FDF8EC', color: '#7A5312', border: '#E5D2A3' },
    DIVERIFIKASI: { label: 'Diverifikasi', bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
    DITUGASKAN: { label: 'Ditugaskan', bg: '#ECFDF3', color: '#166534', border: '#A7D7B8' },
    PROSES: { label: 'Sedang Diproses', bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
    MENUNGGU_DOKUMEN: { label: 'Menunggu Dokumen', bg: '#FDF8EC', color: '#7A5312', border: '#E5D2A3' },
    SELESAI: { label: 'Selesai', bg: '#ECFDF3', color: '#166534', border: '#A7D7B8' },
    DITOLAK: { label: 'Ditolak', bg: '#FEF2F2', color: '#991B1B', border: '#FCA5A5' },
  };
  return map[status] || { label: status, bg: '#F3F4F6', color: '#374151', border: '#D1D5DB' };
}

export default function JadwalClient({ initialSchedules = [], initialIsAvailable }) {
  const router = useRouter();
  const [schedules, setSchedules] = useState(initialSchedules);
  const [isAvailable, setIsAvailable] = useState(initialIsAvailable);
  const [loadingToggle, setLoadingToggle] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState('');

  const handleToggleAvailability = async () => {
    if (loadingToggle) return;

    const previousState = isAvailable;
    const newState = !previousState;
    setIsAvailable(newState);
    setLoadingToggle(true);
    setError('');

    try {
      const res = await fetch('/api/consultant/availability-status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isAvailable: newState }),
      });

      if (!res.ok) {
        throw new Error('Gagal memperbarui status');
      }
    } catch {
      setIsAvailable(previousState);
      setError('Gagal memperbarui status ketersediaan.');
    } finally {
      setLoadingToggle(false);
    }
  };

  const handleMulaiProses = async (scheduleId, caseId) => {
    setProcessingId(scheduleId);
    try {
      const res = await fetch(`/api/cases/${caseId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'PROSES' }),
      });

      if (!res.ok) {
        throw new Error('Gagal memulai proses');
      }

      setSchedules((prev) =>
        prev.map((s) => {
          if (s.id === scheduleId) {
            return { ...s, case: { ...s.case, status: 'PROSES' } };
          }
          return s;
        })
      );

      router.refresh();
    } catch (err) {
      alert('Terjadi kesalahan: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Clean Page Header + Compact Availability Switch */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Jadwal &amp; Ketersediaan</h1>
          <p className="cust-page-sub">
            Kelola status ketersediaan penerimaan perkara dan pantau jadwal konsultasi Anda.
          </p>
        </div>

        <div
          className="ui-card"
          style={{
            padding: '10px 16px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--muted)' }}>
              Status Ketersediaan
            </div>
            <div
              style={{
                fontSize: 13.5,
                fontWeight: 700,
                color: isAvailable ? '#166534' : '#991B1B',
                marginTop: 1,
              }}
            >
              {isAvailable ? 'Tersedia (Menerima Kasus)' : 'Tidak Tersedia'}
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isAvailable}
            aria-label="Ubah status ketersediaan"
            onClick={handleToggleAvailability}
            disabled={loadingToggle}
            style={{
              position: 'relative',
              width: 48,
              height: 26,
              borderRadius: 999,
              background: isAvailable ? '#15803D' : '#991B1B',
              border: 'none',
              cursor: loadingToggle ? 'wait' : 'pointer',
              transition: 'background 0.25s ease',
              opacity: loadingToggle ? 0.7 : 1,
              flexShrink: 0,
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: 3,
                left: isAvailable ? 25 : 3,
                width: 20,
                height: 20,
                background: '#FFFFFF',
                borderRadius: '50%',
                transition: 'left 0.25s ease',
                boxShadow: '0 1px 3px rgba(0,0,0,0.22)',
              }}
            />
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            background: '#FEF2F2',
            color: '#991B1B',
            border: '1px solid #FCA5A5',
            padding: '12px 16px',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13.5,
            fontWeight: 600,
          }}
        >
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {/* Numbered Schedules Table */}
      <section className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '14px 20px',
            background: '#FBF8F3',
            borderBottom: '1px solid var(--card-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={17} color="var(--forest-deep)" />
            <h2 style={{ fontSize: 15.5, fontWeight: 700, margin: 0, color: 'var(--ink)' }}>
              Daftar Jadwal Konsultasi ({schedules.length})
            </h2>
          </div>
        </div>

        {schedules.length === 0 ? (
          <div style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--muted)' }}>
            <Calendar size={28} style={{ margin: '0 auto 8px', opacity: 0.45 }} />
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>
              Belum ada jadwal konsultasi saat ini.
            </div>
          </div>
        ) : (
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="ui-table-num" style={{ color: 'var(--cream-text)' }}>No</th>
                  <th style={{ minWidth: 165 }}>Tanggal &amp; Waktu</th>
                  <th style={{ minWidth: 180 }}>Pemohon &amp; Kode</th>
                  <th style={{ minWidth: 170 }}>Layanan &amp; Mode</th>
                  <th style={{ minWidth: 145 }}>Status</th>
                  <th style={{ textAlign: 'center', width: 150 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {schedules.map((schedule, idx) => {
                  const item = schedule.case;
                  const badge = statusBadge(item.status);
                  const dt = new Date(schedule.scheduledAt);
                  const needsStart = item.status === 'DITUGASKAN';

                  return (
                    <tr key={schedule.id}>
                      <td className="ui-table-num">{idx + 1}</td>

                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--ink)', fontSize: 13 }}>
                          {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(dt)}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--muted)', fontSize: 12, marginTop: 3 }}>
                          <Clock size={12} />
                          {dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--ink)', fontSize: 13.5 }}>
                          {item.client?.name || '-'}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          <Link
                            href={`/consultant/kasus/${item.id}`}
                            className="cust-case-code"
                            style={{ fontSize: 11.5, padding: '2px 8px', textDecoration: 'none' }}
                          >
                            {item.code}
                          </Link>
                        </div>
                      </td>

                      <td>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-secondary)' }}>
                          {SERVICE_LABELS[item.serviceType] || item.serviceType}
                        </div>
                        <span
                          style={{
                            display: 'inline-block',
                            marginTop: 4,
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 11.5,
                            fontWeight: 600,
                            background: schedule.mode === 'online' ? '#EFF6FF' : '#FBF8F3',
                            color: schedule.mode === 'online' ? '#1D4ED8' : 'var(--ink-secondary)',
                            border: `1px solid ${schedule.mode === 'online' ? '#BFDBFE' : 'var(--card-border)'}`,
                          }}
                        >
                          {schedule.mode === 'online' ? 'Online' : 'Tatap Muka'}
                        </span>
                      </td>

                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '4px 10px',
                            borderRadius: 6,
                            background: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                            fontSize: 12,
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>

                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div className="ui-table-aksi-stack">
                          {needsStart && (
                            <span className="portal-action-pill">
                              <span className="portal-action-pill-dot" aria-hidden="true" />
                              Perlu Aksi
                            </span>
                          )}
                          {needsStart ? (
                            <button
                              type="button"
                              onClick={() => handleMulaiProses(schedule.id, item.id)}
                              disabled={processingId === schedule.id}
                              className="ui-table-detail-btn"
                              style={{ opacity: processingId === schedule.id ? 0.65 : 1 }}
                            >
                              <Play size={13} />
                              {processingId === schedule.id ? 'Memproses...' : 'Mulai Proses'}
                            </button>
                          ) : (
                            <Link
                              href={`/consultant/kasus/${item.id}`}
                              className="ui-table-detail-btn"
                              style={{ textDecoration: 'none' }}
                            >
                              <Eye size={14} /> Detail
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
