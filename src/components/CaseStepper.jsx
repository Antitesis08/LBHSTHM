'use client';

import Link from 'next/link';
import { CheckCircle2, CircleDashed, Clock3, AlertCircle, UserRound, Star } from 'lucide-react';

const STEPS = [
  { key: 'DIAJUKAN', label: 'Diajukan' },
  { key: 'DIVERIFIKASI', label: 'Diverifikasi' },
  { key: 'MENUNGGU_LO_ST', label: 'Menunggu Legal Opinion dan Surat Perintah' },
  { key: 'DITUGASKAN', label: 'Penugasan Petugas/Penasehat' },
  { key: 'PROSES', label: 'Dalam Proses' },
  { key: 'MENUNGGU_VERIFIKASI_SEKRETARIS', label: 'Verifikasi Berkas' },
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
 *
 * Props:
 *  - status: CaseStatus enum string
 *  - consultant: { name, type } or null
 */
export default function CaseStepper({ status, consultant, hasRating = false, showRatingPrompt = true }) {
  const currentIdx = statusIndex[status] ?? 0;
  const isDitolak = status === 'DITOLAK';
  const isRevision = status === 'MENUNGGU_DOKUMEN';
  const isFullyCompleted = status === 'SELESAI' && Boolean(hasRating);

  return (
    <div style={{ marginBottom: 16 }}>
      {/* Stepper bar */}
      <div style={{ display: 'flex', gap: 0, alignItems: 'flex-start' }}>
        {STEPS.map((step, i) => {
          const isCompleted = !isDitolak && !isRevision && (i < currentIdx || (isFullyCompleted && i === currentIdx));
          const isCurrent = !isDitolak && i === currentIdx && !isFullyCompleted;
          const isFuture = isDitolak || i > currentIdx;

          return (
            <div key={step.key} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
              {/* Connector line */}
              {i > 0 && (
                <div style={{
                  position: 'absolute', top: 14, right: '50%', width: '100%', height: 3,
                  background: isCompleted || (isCurrent && !isRevision) ? 'var(--primary, #16a34a)' : '#e2e6e3',
                  zIndex: 0,
                }} />
              )}
              {/* Circle */}
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: isRevision && isCurrent ? '#fef2f2' : isCompleted ? 'var(--primary, #16a34a)' : isCurrent ? '#fff' : '#f5f7f5',
                border: isRevision && isCurrent ? '2px solid #dc2626' : isCurrent ? '2px solid var(--primary, #16a34a)' : isCompleted ? 'none' : '2px solid #e2e6e3',
                color: isRevision && isCurrent ? '#dc2626' : isCompleted ? '#fff' : isCurrent ? 'var(--primary, #16a34a)' : '#9aa39b',
                zIndex: 1,
                position: 'relative',
                transition: 'all 0.3s',
              }}>
                {isRevision && isCurrent ? <AlertCircle size={15} /> : isCompleted ? <CheckCircle2 size={16} /> : isCurrent ? <Clock3 size={14} /> : <CircleDashed size={14} />}
              </div>
              {/* Label */}
              <span style={{
                fontSize: 11, marginTop: 6, textAlign: 'center',
                color: isRevision && isCurrent ? '#b91c1c' : isCompleted || isCurrent ? '#1a1f1b' : '#9aa39b',
                fontWeight: isCurrent ? 700 : 400,
              }}>
                {isRevision && i === 0 ? 'Revisi Berkas' : step.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Ditolak special notice */}
      {isDitolak && (
        <div style={{
          display: 'flex', gap: 10, alignItems: 'center', marginTop: 16,
          background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8,
          padding: '12px 16px', color: '#b91c1c', fontSize: 13,
        }}>
          <AlertCircle size={18} />
          <span>Pengajuan ini telah <strong>ditolak</strong>. Silakan hubungi admin untuk informasi lebih lanjut.</span>
        </div>
      )}

      {/* Status description messages */}
      {status === 'DIAJUKAN' && (
        <div style={{
          display: 'flex', gap: 10, alignItems: 'center', marginTop: 16,
          background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8,
          padding: '12px 16px', color: '#92400e', fontSize: 13,
        }}>
          <Clock3 size={18} />
          <span>Permohonan Anda sedang dalam antrean rapat internal tim LBH STHM untuk uji kelayakan berkas bantuan hukum.</span>
        </div>
      )}

      {status === 'DIVERIFIKASI' && (
        <div style={{
          display: 'flex', gap: 10, alignItems: 'center', marginTop: 16,
          background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8,
          padding: '12px 16px', color: '#1e40af', fontSize: 13,
        }}>
          <CheckCircle2 size={18} />
          <span>Permohonan telah diverifikasi. Saat ini sedang dalam tahap <strong>Menunggu Legal Opinion dan Surat Perintah</strong> sebelum Penugasan Petugas/Penasehat.</span>
        </div>
      )}

      {status === 'MENUNGGU_VERIFIKASI_SEKRETARIS' && (
        <div style={{
          display: 'flex', gap: 10, alignItems: 'center', marginTop: 16,
          background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8,
          padding: '12px 16px', color: '#92400e', fontSize: 13,
        }}>
          <Clock3 size={18} />
          <span>Dokumen bukti hasil penanganan perkara telah diajukan oleh petugas dan sedang dalam proses penelaahan administrasi (verifikasi) oleh Sekretariat LKBH STHM.</span>
        </div>
      )}

      {status === 'MENUNGGU_DOKUMEN' && (
        <div style={{
          display: 'flex', gap: 10, alignItems: 'center', marginTop: 16,
          background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8,
          padding: '12px 16px', color: '#991b1b', fontSize: 13, fontWeight: 500,
        }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span><strong>Data / Berkas Pengajuan Tidak Sesuai.</strong> Sekretaris mengembalikan permohonan ini untuk direvisi. Silakan unggah berkas perbaikan atau kekurangan (PDF), lalu klik <strong>Kirim Ulang Berkas Revisi</strong>.</span>
        </div>
      )}

      {status === 'SELESAI' && !hasRating && showRatingPrompt && (
        <div style={{
          display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginTop: 14,
          background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8,
          padding: '10px 14px', color: '#92400e', fontSize: 12.5,
        }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Star size={17} color="#d97706" />
            <span>Perkara telah selesai ditangani. <strong>Silakan isi Rating Kepuasan Layanan</strong> agar tahap Selesai bertanda centang (✓).</span>
          </div>
          <Link
            href="/customer/rating"
            style={{ padding: '6px 12px', borderRadius: 6, background: '#d97706', color: '#fff', fontSize: 12, fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}
          >
            Isi Rating Kepuasan →
          </Link>
        </div>
      )}

      {status === 'SELESAI' && hasRating && (
        <div style={{
          display: 'flex', gap: 10, alignItems: 'center', marginTop: 14,
          background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 8,
          padding: '10px 14px', color: '#166534', fontSize: 12.5, fontWeight: 600,
        }}>
          <CheckCircle2 size={17} color="#16a34a" />
          <span>Perkara telah selesai tuntas dan penilaian kepuasan Anda telah tercatat. Terima kasih!</span>
        </div>
      )}

      {/* Consultant info card (only show when status is DITUGASKAN, PROSES, or MENUNGGU_VERIFIKASI_SEKRETARIS and consultant exists) */}
      {(status === 'DITUGASKAN' || status === 'PROSES' || status === 'MENUNGGU_VERIFIKASI_SEKRETARIS') && consultant && (
        <div style={{
          display: 'flex', gap: 14, alignItems: 'center', marginTop: 16,
          background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10,
          padding: '14px 18px',
        }}>
          <div style={{
            width: 40, height: 40, borderRadius: '50%',
            background: 'var(--primary, #16a34a)', color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: 15,
          }}>
            {consultant.name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || <UserRound size={18} />}
          </div>
          <div>
            <strong style={{ fontSize: 14, color: '#1a1f1b' }}>{consultant.name}</strong>
            <span style={{ display: 'block', fontSize: 12, color: '#657068' }}>
              Penasihat Hukum / Petugas
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
