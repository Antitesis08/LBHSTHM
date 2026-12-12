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
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 6px' }}>Laporan Hasil Pengawasan Masuk</h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          File cetakan hasil pengawasan / aduan dari Dewan Pengawas yang dikirimkan kepada Kepala LKBH STHM.
        </p>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
              <th style={{ padding: '12px 16px' }}>Judul Laporan & Catatan</th>
              <th style={{ padding: '12px 16px' }}>Pengirim (Dewan Pengawas)</th>
              <th style={{ padding: '12px 16px' }}>Tanggal Diterima</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>File Cetakan</th>
            </tr>
          </thead>
          <tbody>
            {reports.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ padding: 28, textAlign: 'center', color: '#64748b' }}>
                  Belum ada file laporan pengawasan yang masuk.
                </td>
              </tr>
            ) : (
              reports.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{r.title}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{r.fileName}</div>
                    {r.notes && <div style={{ fontSize: 12, color: '#334155', marginTop: 4 }}>{r.notes}</div>}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 600 }}>{r.sender?.name}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{r.sender?.email}</div>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#64748b', fontSize: 12 }}>
                    {new Date(r.createdAt).toLocaleString('id-ID')}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                    <FileActionButtons
                      fileUrl={r.fileUrl}
                      fileName={r.fileName || 'Laporan_Pengawasan.pdf'}
                      previewLabel="Preview"
                      downloadLabel="Unduh"
                      variant="dark"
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
