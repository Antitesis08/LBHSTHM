'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Calendar, Play, Eye, AlertCircle, Clock } from 'lucide-react';
import { showToast } from '../../../src/components/GlobalToast';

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
    DIAJUKAN: { label: 'Diajukan', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' },
    DIVERIFIKASI: { label: 'Diverifikasi', bg: 'var(--status-info-bg)', color: 'var(--txt-info)', border: 'var(--status-info-border)' },
    DITUGASKAN: { label: 'Ditugaskan', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' },
    PROSES: { label: 'Sedang Diproses', bg: 'var(--status-info-bg)', color: 'var(--txt-info)', border: 'var(--status-info-border)' },
    MENUNGGU_DOKUMEN: { label: 'Menunggu Dokumen', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' },
    SELESAI: { label: 'Selesai', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' },
    DITOLAK: { label: 'Ditolak', bg: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: 'var(--status-danger-border)' },
  };
  return map[status] || { label: status, bg: '#F3F4F6', color: 'var(--txt-secondary)', border: 'var(--border-strong)' };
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
      showToast('Terjadi kesalahan: ' + err.message, 'error');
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
            <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
              Status Ketersediaan
            </div>
            <div
              style={{
                fontSize: 'var(--fs-sm)',
                fontWeight: 700,
                color: isAvailable ? 'var(--txt-success)' : 'var(--txt-danger)',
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
              background: isAvailable ? 'var(--status-success-solid)' : 'var(--status-danger-solid)',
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
                background: 'var(--bg-card)',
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
            background: 'var(--status-danger-bg)',
            color: 'var(--txt-danger)',
            border: '1px solid var(--status-danger-border)',
            padding: '12px 16px',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 'var(--fs-sm)',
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
            background: 'var(--bg-subtle)',
            borderBottom: '1px solid var(--card-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={17} color="var(--forest-deep)" />
            <h2 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, margin: 0, color: 'var(--txt-primary)' }}>
              Daftar Jadwal Konsultasi ({schedules.length})
            </h2>
          </div>
        </div>

        {schedules.length === 0 ? (
          <div style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
            <Calendar size={28} style={{ margin: '0 auto 8px', opacity: 0.45 }} />
            <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)' }}>
              Belum ada jadwal konsultasi saat ini.
            </div>
          </div>
        ) : (
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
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
                        <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>
                          {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(dt)}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--txt-muted)', fontSize: 'var(--fs-xs)', marginTop: 3 }}>
                          <Clock size={12} />
                          {dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>
                          {item.client?.name || '-'}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          <Link
                            href={`/consultant/kasus/${item.id}`}
                            className="cust-case-code"
                            style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px', textDecoration: 'none' }}
                          >
                            {item.code}
                          </Link>
                        </div>
                      </td>

                      <td>
                        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-secondary)' }}>
                          {SERVICE_LABELS[item.serviceType] || item.serviceType}
                        </div>
                        <span
                          style={{
                            display: 'inline-block',
                            marginTop: 4,
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            background: schedule.mode === 'online' ? 'var(--status-info-bg)' : 'var(--bg-subtle)',
                            color: schedule.mode === 'online' ? 'var(--txt-info)' : 'var(--ink-secondary)',
                            border: `1px solid ${schedule.mode === 'online' ? 'var(--status-info-border)' : 'var(--card-border)'}`,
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
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>

                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        {needsStart ? (
                          <button
                            type="button"
                            onClick={() => handleMulaiProses(schedule.id, item.id)}
                            disabled={processingId === schedule.id}
                            className="ui-table-detail-btn"
                            title="Perlu Aksi: Mulai Proses"
                            style={{ opacity: processingId === schedule.id ? 0.65 : 1 }}
                          >
                            <Play size={13} />
                            {processingId === schedule.id ? 'Memproses...' : 'Mulai Proses'}
                            <span className="ui-btn-action-dot" aria-label="Perlu Aksi" />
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
