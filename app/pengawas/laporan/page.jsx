import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import SendAuditReportForm from '../../../src/components/SendAuditReportForm';
import FileActionButtons from '../../../src/components/FileActionButtons';

export default async function PengawasLaporanPage() {
  const { error } = await requireRole(['PENGAWAS']);
  if (error) redirect('/unauthorized');

  const reports = await prisma.auditReport.findMany({
    where: { sender: { role: 'PENGAWAS' } },
    include: { sender: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div style={{ maxWidth: 1050, margin: '0 auto', padding: '24px 20px 64px' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 6px' }}>Pengiriman Laporan Hasil Pengawasan</h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          Unggah file cetakan hasil pengawasan / aduan audit untuk dikirimkan langsung kepada Ketua Pembina (Ketua STHM) dan/atau Kepala LKBH STHM.
        </p>
      </div>

      <SendAuditReportForm />

      <div style={{ marginTop: 24, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontWeight: 700, fontSize: 15 }}>
          Riwayat File Laporan Terkirim ({reports.length})
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#fafafa', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
              <th style={{ padding: '10px 14px' }}>Judul & File</th>
              <th style={{ padding: '10px 14px' }}>Tujuan Pengiriman</th>
              <th style={{ padding: '10px 14px' }}>Tanggal Kirim</th>
              <th style={{ padding: '10px 14px', textAlign: 'right' }}>Berkas</th>
            </tr>
          </thead>
          <tbody>
            {reports.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                  Belum ada file laporan hasil pengawasan yang dikirim.
                </td>
              </tr>
            ) : (
              reports.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 700 }}>{r.title}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{r.fileName}</div>
                    {r.notes && <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>{r.notes}</div>}
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {r.sentToPembina && (
                        <span style={{ padding: '3px 8px', borderRadius: 999, background: '#dbeafe', color: '#1e3a8a', fontSize: 11, fontWeight: 700 }}>
                          Ketua Pembina STHM
                        </span>
                      )}
                      {r.sentToKepala && (
                        <span style={{ padding: '3px 8px', borderRadius: 999, background: '#fef3c7', color: '#92400e', fontSize: 11, fontWeight: 700 }}>
                          Kepala LKBH STHM
                        </span>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: '12px 14px', color: '#64748b', fontSize: 12 }}>
                    {new Date(r.createdAt).toLocaleString('id-ID')}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                    <FileActionButtons
                      fileUrl={r.fileUrl}
                      fileName={r.fileName || 'Laporan_Pengawasan.pdf'}
                      previewLabel="Preview"
                      downloadLabel="Unduh"
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
