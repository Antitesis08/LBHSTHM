'use client';

import Link from 'next/link';
import { CheckCircle2, CircleDashed, Clock3, AlertCircle, UserRound, Star } from 'lucide-react';

const STEPS = [
  { key: 'DIAJUKAN', label: 'Diajukan' },
  { key: 'DIVERIFIKASI', label: 'Diverifikasi' },
  { key: 'MENUNGGU_LO_ST', label: 'Menunggu LO & SPRIN' },
  { key: 'DITUGASKAN', label: 'Penugasan Petugas' },
  { key: 'PROSES', label: 'Dalam Proses' },
  { key: 'MENUNGGU_VERIFIKASI_SEKRETARIS', label: 'Verifikasi Akhir' },
  { key: 'SELESAI', label: 'Selesai' },
];

const statusIndex = {
  DIAJUKAN: 0,
  MENUNGGU_DOKUMEN: 0,
  DIVERIFIKASI: 2,
  DITUGASKAN: 3,
  PROSES: 4,
  MENUNGGU_VERIFIKASI_SEKRETARIS: 5,
  SELESAI: 6,
  DITOLAK: -1,
};

/**
 * CaseStepper — visual step indicator for case progress.
 */
export default function CaseStepper({ status, consultant, hasRating = false, showRatingPrompt = true }) {
  const currentIdx = statusIndex[status] ?? 0;
  const isDitolak = status === 'DITOLAK';
  const isRevision = status === 'MENUNGGU_DOKUMEN';
  const isFullyCompleted = status === 'SELESAI' && Boolean(hasRating);

  return (
    <div>
      {/* Stepper bar */}
      <div style={{ display: 'flex', gap: 0, alignItems: 'flex-start', overflowX: 'auto', paddingTop: 10, paddingBottom: 4 }}>
        {STEPS.map((step, i) => {
          const isCompleted = !isDitolak && !isRevision && (i < currentIdx || (isFullyCompleted && i === currentIdx));
          const isCurrent = !isDitolak && i === currentIdx && !isFullyCompleted;

          return (
            <div
              key={step.key}
              style={{
                flex: '1 0 88px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                position: 'relative',
              }}
            >
              {i > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    top: 14,
                    right: '50%',
                    width: '100%',
                    height: 2,
                    background: isCompleted || (isCurrent && !isRevision) ? 'var(--forest-surface)' : '#D8CFC1',
                    zIndex: 0,
                  }}
                />
              )}
              <div
                className={isCurrent ? `ui-stepper-node-current${isRevision ? ' is-revision' : ''}` : undefined}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background:
                    isRevision && isCurrent
                      ? '#FEF2F2'
                      : isCompleted
                        ? 'var(--forest-deep)'
                        : isCurrent
                          ? '#FDF8EC'
                          : 'var(--surface-subtle)',
                  border:
                    isRevision && isCurrent
                      ? '2px solid #dc2626'
                      : isCurrent
                        ? '2px solid var(--gold-cream)'
                        : isCompleted
                          ? 'none'
                          : '1.5px solid var(--card-border)',
                  color:
                    isRevision && isCurrent
                      ? '#dc2626'
                      : isCompleted
                        ? 'var(--cream-text)'
                        : isCurrent
                          ? 'var(--forest-deep)'
                          : 'var(--muted)',
                  boxShadow: isCurrent ? '0 0 0 3px rgba(216, 194, 138, 0.28)' : 'none',
                  zIndex: 1,
                  position: 'relative',
                  transition: 'background-color 180ms ease, border-color 180ms ease, color 180ms ease',
                }}
              >
                {isRevision && isCurrent ? (
                  <AlertCircle size={15} strokeWidth={1.75} />
                ) : isCompleted ? (
                  <CheckCircle2 size={15} strokeWidth={1.75} />
                ) : isCurrent ? (
                  <Clock3 size={14} strokeWidth={1.75} />
                ) : (
                  <CircleDashed size={14} strokeWidth={1.75} />
                )}
              </div>
              <span
                style={{
                  fontSize: 'var(--fs-xs)',
                  lineHeight: 1.35,
                  marginTop: 8,
                  padding: '0 4px',
                  textAlign: 'center',
                  color:
                    isRevision && isCurrent
                      ? '#991b1b'
                      : isCompleted || isCurrent
                        ? 'var(--ink)'
                        : 'var(--muted)',
                  fontWeight: isCurrent ? 600 : 400,
                }}
              >
                {isRevision && i === 0 ? 'Revisi Berkas' : step.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Status description messages */}
      {isDitolak && (
        <div
          style={{
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            marginTop: 16,
            background: 'var(--status-danger-bg)',
            border: '1px solid var(--status-danger-border)',
            borderRadius: 8,
            padding: '12px 16px',
            color: 'var(--txt-danger)',
            fontSize: 'var(--fs-sm)',
          }}
        >
          <AlertCircle size={18} strokeWidth={1.75} style={{ flexShrink: 0 }} />
          <span>
            Pengajuan ini telah <strong>ditolak</strong>. Silakan hubungi sekretariat untuk informasi lebih lanjut.
          </span>
        </div>
      )}

      {status === 'DIAJUKAN' && (
        <div
          style={{
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            marginTop: 16,
            background: '#fdfbf3',
            border: '1px solid #ead9a2',
            borderRadius: 8,
            padding: '12px 16px',
            color: 'var(--txt-warning)',
            fontSize: 'var(--fs-sm)',
          }}
        >
          <Clock3 size={18} strokeWidth={1.75} style={{ flexShrink: 0 }} />
          <span>Permohonan Anda sedang dalam antrean pemeriksaan administrasi dan rapat kelayakan tim LKBH STHM.</span>
        </div>
      )}

      {status === 'DIVERIFIKASI' && (
        <div
          style={{
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            marginTop: 16,
            background: 'var(--status-info-bg)',
            border: '1px solid var(--status-info-border)',
            borderRadius: 8,
            padding: '12px 16px',
            color: 'var(--txt-info)',
            fontSize: 'var(--fs-sm)',
          }}
        >
          <CheckCircle2 size={18} strokeWidth={1.75} style={{ flexShrink: 0 }} />
          <span>
            Permohonan telah diverifikasi. Saat ini sedang dalam tahap <strong>Menunggu Legal Opinion dan Surat Perintah</strong> sebelum penugasan petugas.
          </span>
        </div>
      )}

      {status === 'MENUNGGU_VERIFIKASI_SEKRETARIS' && (
        <div
          style={{
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            marginTop: 16,
            background: '#fdfbf3',
            border: '1px solid #ead9a2',
            borderRadius: 8,
            padding: '12px 16px',
            color: 'var(--txt-warning)',
            fontSize: 'var(--fs-sm)',
          }}
        >
          <Clock3 size={18} strokeWidth={1.75} style={{ flexShrink: 0 }} />
          <span>Dokumen hasil penanganan perkara telah diajukan petugas dan sedang melalui proses anonimisasi serta verifikasi akhir Sekretariat LKBH STHM.</span>
        </div>
      )}

      {status === 'MENUNGGU_DOKUMEN' && (
        <div
          style={{
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            marginTop: 16,
            background: 'var(--status-danger-bg)',
            border: '1px solid var(--status-danger-border)',
            borderRadius: 8,
            padding: '12px 16px',
            color: 'var(--txt-danger)',
            fontSize: 'var(--fs-sm)',
            fontWeight: 500,
          }}
        >
          <AlertCircle size={18} strokeWidth={1.75} style={{ flexShrink: 0 }} />
          <span>
            <strong>Berkas pengajuan perlu revisi.</strong> Unggah berkas perbaikan (PDF) di bawah, lalu klik <strong>Kirim Ulang Berkas Revisi</strong>.
          </span>
        </div>
      )}

      {status === 'SELESAI' && !hasRating && showRatingPrompt && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 12,
            alignItems: 'center',
            flexWrap: 'wrap',
            marginTop: 16,
            background: '#fdfbf3',
            border: '1px solid #ead9a2',
            borderRadius: 8,
            padding: '12px 16px',
            color: 'var(--txt-warning)',
            fontSize: 'var(--fs-sm)',
          }}
        >
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Star size={16} strokeWidth={1.75} color="var(--gold)" />
            <span>
              Perkara telah selesai ditangani. <strong>Isi rating kepuasan layanan</strong> agar tahap Selesai bertanda centang.
            </span>
          </div>
          <Link
            href="/customer/rating"
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              background: 'var(--olive-deep)',
              color: 'var(--txt-on-dark)',
              fontSize: 'var(--fs-sm)',
              fontWeight: 600,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            Isi rating kepuasan
          </Link>
        </div>
      )}

      {status === 'SELESAI' && hasRating && (
        <div
          style={{
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            marginTop: 16,
            background: '#f5f9f4',
            border: '1px solid #c6dfc4',
            borderRadius: 8,
            padding: '12px 16px',
            color: 'var(--txt-brand)',
            fontSize: 'var(--fs-sm)',
            fontWeight: 500,
          }}
        >
          <CheckCircle2 size={18} strokeWidth={1.75} color="var(--olive)" />
          <span>Perkara telah selesai tuntas dan penilaian kepuasan Anda telah tercatat.</span>
        </div>
      )}

      {(status === 'DITUGASKAN' || status === 'PROSES' || status === 'MENUNGGU_VERIFIKASI_SEKRETARIS') && consultant && (
        <div
          style={{
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            marginTop: 16,
            background: '#f5f9f4',
            border: '1px solid #c6dfc4',
            borderRadius: 10,
            padding: '12px 16px',
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: 'var(--olive-deep)',
              color: 'var(--txt-on-dark)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 600,
              fontSize: 'var(--fs-sm)',
              flexShrink: 0,
            }}
          >
            {consultant.name?.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase() || (
              <UserRound size={16} strokeWidth={1.75} />
            )}
          </div>
          <div>
            <strong style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)' }}>{consultant.name}</strong>
            <span style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
              Penasihat Hukum / Petugas
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
