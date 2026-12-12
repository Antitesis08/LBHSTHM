import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import FileActionButtons from '../../../src/components/FileActionButtons';

export default async function SaranPenasihatPage() {
  const { error } = await requireRole(LEADERSHIP_ROLES);
  if (error) redirect('/unauthorized');

  const opinions = await prisma.auditReport.findMany({
    where: {
      sentToKepala: true,
      sender: { role: 'PENASIHAT' },
    },
    include: { sender: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 6px' }}>
          Saran Pendapat Hukum & Legal Opinion dari Penasihat
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          Daftar dokumen resmi Legal Opinion (PDF) yang dikirimkan oleh Dewan Penasihat LKBH kepada Ketua / Kepala LKBH STHM.
        </p>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
              <th style={{ padding: '12px 16px' }}>Judul Legal Opinion & Catatan</th>
              <th style={{ padding: '12px 16px' }}>Pengirim (Penasihat LKBH)</th>
              <th style={{ padding: '12px 16px' }}>Tanggal Diterima</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Dokumen PDF</th>
            </tr>
          </thead>
          <tbody>
            {opinions.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ padding: 28, textAlign: 'center', color: '#64748b' }}>
                  Belum ada dokumen Legal Opinion masuk dari Penasihat LKBH.
                </td>
              </tr>
            ) : (
              opinions.map((op) => (
                <tr key={op.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{op.title}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{op.fileName}</div>
                    {op.notes && <div style={{ fontSize: 12, color: '#334155', marginTop: 4 }}>{op.notes}</div>}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 600 }}>{op.sender?.name}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{op.sender?.email}</div>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#64748b', fontSize: 12 }}>
                    {new Date(op.createdAt).toLocaleString('id-ID')}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                    <FileActionButtons
                      fileUrl={op.fileUrl}
                      fileName={op.fileName || 'Legal_Opinion_Penasihat.pdf'}
                      previewLabel="Preview"
                      downloadLabel="Unduh"
                      variant="green"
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
