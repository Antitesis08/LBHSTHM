import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Eye } from 'lucide-react';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';
import CaseStepper from '../../../src/components/CaseStepper';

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
    DIAJUKAN: { label: 'Diajukan', bg: '#fef3c7', color: '#92400e' },
    DIVERIFIKASI: { label: 'Diverifikasi', bg: '#dbeafe', color: '#1e40af' },
    DITUGASKAN: { label: 'Penugasan Advokat/Penasehat', bg: '#dcfce7', color: '#166534' },
    PROSES: { label: 'Proses', bg: '#dbeafe', color: '#1e40af' },
    MENUNGGU_DOKUMEN: { label: 'Perlu Revisi Berkas', bg: '#fee2e2', color: '#991b1b' },
    MENUNGGU_VERIFIKASI_SEKRETARIS: { label: 'Verifikasi Berkas', bg: '#fff7ed', color: '#c2410c' },
    SELESAI: { label: 'Selesai', bg: '#dcfce7', color: '#166534' },
    DITOLAK: { label: 'Ditolak', bg: '#fee2e2', color: '#991b1b' },
  };
  return map[status] || { label: status, bg: '#f3f4f6', color: '#374151' };
}

export default async function CustomerDashboardPage() {
  const { user, error } = await requireRole(['CUSTOMER']);
  if (error) redirect('/unauthorized');

  const cases = await prisma.case.findMany({
    where: { clientId: user.id },
    include: {
      consultant: { include: { user: { select: { name: true } } } },
      clientRating: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const countByStatus = {
    active: cases.filter((c) => !['SELESAI', 'DITOLAK'].includes(c.status)).length,
    completed: cases.filter((c) => c.status === 'SELESAI').length,
    rejected: cases.filter((c) => c.status === 'DITOLAK').length,
    total: cases.length,
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Dashboard</h1>
          <p style={{ color: '#657068', fontSize: 14 }}>Selamat datang, {user.name}. Berikut ringkasan kasus Anda.</p>
        </div>
        <Link
          href="/customer/pengajuan"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '10px 20px', borderRadius: 8, fontWeight: 600, fontSize: 14,
            background: 'var(--primary, #3b4a2e)', color: '#fff', textDecoration: 'none',
          }}
        >
          + Ajukan Layanan Baru
        </Link>
      </div>

      {/* Chart.js Summary */}
      <DashboardChartSection
        title="Ringkasan Permohonan Bantuan Hukum"
        charts={[
          {
            title: 'Status Permohonan Anda',
            type: 'doughnut',
            labels: ['Aktif Diproses', 'Selesai', 'Ditolak'],
            values: [countByStatus.active, countByStatus.completed, countByStatus.rejected],
            colors: ['#2563eb', '#16a34a', '#dc2626'],
          },
        ]}
        highlights={[
          { label: 'Total Pengajuan', value: countByStatus.total, accent: '#3b4a2e' },
          { label: 'Kasus Aktif', value: countByStatus.active, accent: '#1e40af' },
          { label: 'Selesai', value: countByStatus.completed, accent: '#166534' },
        ]}
      />

      {/* Cases list — langsung terbuka beserta Timeline progres (tanpa dropdown) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Kasus Saya ({cases.length})</h2>
          <span style={{ fontSize: 12, color: '#64748b' }}>Seluruh perkara dan alur perkembangan tampil langsung di bawah ini</span>
        </div>

        {cases.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 36, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
            Anda belum memiliki pengajuan perkara. Klik <strong>+ Ajukan Layanan Baru</strong> untuk memulai.
          </div>
        ) : (
          cases.map((c) => {
            const badge = statusBadge(c.status);
            const hasRating = Boolean(c.clientRating);
            return (
              <div key={c.id} style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#3b4a2e', background: '#f5f7f2', padding: '2px 8px', borderRadius: 5 }}>
                        {c.code}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: badge.bg, color: badge.color }}>
                        {c.status === 'SELESAI' && hasRating ? 'Selesai ✓' : badge.label}
                      </span>
                      <span style={{ fontSize: 11.5, color: '#64748b' }}>
                        Diajukan {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(c.createdAt))}
                      </span>
                    </div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#0f172a' }}>{c.title}</h3>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {c.status === 'SELESAI' && !hasRating && (
                      <Link
                        href="/customer/rating"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 12px', borderRadius: 7, background: '#d97706', color: '#fff', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}
                      >
                        Isi Rating Kepuasan
                      </Link>
                    )}
                    <Link
                      href={`/customer/kasus/${c.id}`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 12px', borderRadius: 7, border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: 12, fontWeight: 600, textDecoration: 'none' }}
                    >
                      <Eye size={14} /> Buka Detail & Dokumen
                    </Link>
                  </div>
                </div>

                <CaseStepper
                  status={c.status}
                  hasRating={hasRating}
                  consultant={c.consultant ? { name: c.consultant.user.name, type: c.consultant.type } : null}
                />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
