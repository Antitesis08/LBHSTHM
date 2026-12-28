import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import FileActionButtons from '../../../src/components/FileActionButtons';

export default async function KepalaLaporanPengawasPage() {
  const { error } = await requireRole(LEADERSHIP_ROLES);
  if (error) redirect('/unauthorized');

  const reports = await prisma.auditReport.findMany({
    where: { sentToKepala: true, sender: { role: 'PENGAWAS' } },
    include: { sender: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Laporan Hasil Pengawasan Masuk</h1>
          <p className="cust-page-sub">
            Dokumen cetakan hasil pengawasan mutu layanan dan laporan aduan dari Dewan Pengawas kepada Kepala LKBH STHM.
          </p>
        </div>
        <span
          style={{
            padding: '6px 12px',
            borderRadius: 8,
            background: 'var(--bg-card)',
            border: '1.5px solid var(--card-border)',
            fontSize: 'var(--fs-xs)',
            fontWeight: 600,
            color: 'var(--txt-primary)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {reports.length} Laporan
        </span>
      </div>

      <section className="ui-table-card">
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                <th style={{ minWidth: 280 }}>Judul Laporan &amp; Catatan</th>
                <th style={{ minWidth: 200 }}>Pengirim (Dewan Pengawas)</th>
                <th style={{ minWidth: 155 }}>Tanggal Diterima</th>
                <th style={{ textAlign: 'center', minWidth: 185 }}>File Cetakan</th>
              </tr>
            </thead>
            <tbody>
              {reports.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--txt-muted)', fontSize: 'var(--fs-sm)' }}>
                    Belum ada file laporan pengawasan yang masuk.
                  </td>
                </tr>
              ) : (
                reports.map((r, idx) => (
                  <tr key={r.id}>
                    <td className="ui-table-num">{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>{r.title}</div>
                      {r.fileName && (
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>{r.fileName}</div>
                      )}
                      {r.notes && (
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', marginTop: 5, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                          {r.notes}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>{r.sender?.name || '-'}</div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>{r.sender?.email || '-'}</div>
                    </td>
                    <td style={{ color: 'var(--txt-secondary)', fontSize: 'var(--fs-xs)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {new Date(r.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                    </td>
                    <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', justifyContent: 'center' }}>
                        <FileActionButtons
                          fileUrl={r.fileUrl}
                          fileName={r.fileName || 'Laporan_Pengawasan.pdf'}
                          previewLabel="Preview"
                          downloadLabel="Unduh"
                          variant="green"
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
