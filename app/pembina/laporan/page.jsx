import { redirect } from 'next/navigation';
import { FileText } from 'lucide-react';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import FileActionButtons from '../../../src/components/FileActionButtons';

export default async function PembinaLaporanPage() {
  const { error } = await requireRole(['PEMBINA']);
  if (error) redirect('/unauthorized');

  const reports = await prisma.auditReport.findMany({
    where: { sentToPembina: true },
    include: { sender: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="cust-page">
      <div>
        <PageBreadcrumbs
          items={[
            { label: 'Dashboard Pembina', href: '/pembina/dashboard' },
            { label: 'Laporan Masuk Pengawas' },
          ]}
          backHref="/pembina/dashboard"
        />

        <div className="cust-header-row" style={{ marginTop: 8 }}>
          <div>
            <p className="cust-eyebrow">Pengawasan Internal · Dewan Pengawas → Ketua Pembina</p>
            <h1 className="cust-title">Laporan Masuk Dewan Pengawas</h1>
            <p className="cust-subtitle">
              Dokumen hasil pengawasan mutu layanan dan laporan resmi yang dikirimkan kepada Ketua STHM.
            </p>
          </div>
          <span className="cust-case-code" style={{ fontSize: 13 }}>
            Total: {reports.length} Laporan
          </span>
        </div>
      </div>

      <div className="ui-table-card">
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th className="ui-table-num" style={{ color: 'var(--cream-text)' }}>No</th>
                <th style={{ minWidth: 320 }}>Judul Laporan &amp; Catatan</th>
                <th style={{ minWidth: 210 }}>Pengirim (Dewan Pengawas)</th>
                <th style={{ minWidth: 165 }}>Tanggal Diterima</th>
                <th style={{ textAlign: 'center', minWidth: 180 }}>File Cetakan</th>
              </tr>
            </thead>
            <tbody>
              {reports.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--muted)' }}>
                    <FileText size={26} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.5 }} />
                    Belum ada file laporan pengawasan yang masuk.
                  </td>
                </tr>
              ) : (
                reports.map((r, idx) => (
                  <tr key={r.id}>
                    <td className="ui-table-num">{idx + 1}</td>
                    <td style={{ maxWidth: 440 }}>
                      <div style={{ fontWeight: 600, color: 'var(--ink)', fontSize: 14, lineHeight: 1.4 }}>{r.title}</div>
                      {r.fileName && (
                        <div style={{ fontSize: 12, color: 'var(--forest-surface)', marginTop: 3, fontWeight: 500 }}>{r.fileName}</div>
                      )}
                      {r.notes && (
                        <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 6, lineHeight: 1.55 }}>
                          {r.notes}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{r.sender?.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{r.sender?.email}</div>
                    </td>
                    <td style={{ fontSize: 12.5, color: 'var(--muted)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
                        new Date(r.createdAt)
                      )}
                    </td>
                    <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                      {r.fileUrl ? (
                        <FileActionButtons
                          fileUrl={r.fileUrl}
                          fileName={r.fileName || 'Laporan_Pengawasan.pdf'}
                          previewLabel="Preview"
                          downloadLabel="Unduh"
                          variant="green"
                        />
                      ) : (
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '4px 10px',
                            borderRadius: 6,
                            background: 'var(--surface-warm)',
                            color: 'var(--ink-secondary)',
                            fontSize: 12,
                            fontWeight: 500,
                          }}
                        >
                          Catatan tertulis
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
