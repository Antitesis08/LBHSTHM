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
          <span className="cust-case-code" style={{ fontSize: 'var(--fs-sm)' }}>
            Total: {reports.length} Laporan
          </span>
        </div>
      </div>

      <div className="ui-table-card">
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                <th style={{ minWidth: 320 }}>Judul Laporan &amp; Catatan</th>
                <th style={{ minWidth: 210 }}>Pengirim (Dewan Pengawas)</th>
                <th style={{ minWidth: 165 }}>Tanggal Diterima</th>
                <th style={{ textAlign: 'center', minWidth: 180 }}>File Cetakan</th>
              </tr>
            </thead>
            <tbody>
              {reports.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
                    <FileText size={26} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.5 }} />
                    Belum ada file laporan pengawasan yang masuk.
                  </td>
                </tr>
              ) : (
                reports.map((r, idx) => (
                  <tr key={r.id}>
                    <td className="ui-table-num">{idx + 1}</td>
                    <td style={{ maxWidth: 440 }}>
                      <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-base)', lineHeight: 1.4 }}>{r.title}</div>
                      {r.fileName && (
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-brand)', marginTop: 3, fontWeight: 500 }}>{r.fileName}</div>
                      )}
                      {r.notes && (
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', marginTop: 6, lineHeight: 1.55 }}>
                          {r.notes}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--txt-primary)' }}>{r.sender?.name}</div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>{r.sender?.email}</div>
                    </td>
                    <td style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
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
                            color: 'var(--txt-secondary)',
                            fontSize: 'var(--fs-xs)',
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
