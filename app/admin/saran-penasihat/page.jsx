import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import FileActionButtons from '../../../src/components/FileActionButtons';

export default async function SaranPenasihatPage() {
  const { user, error } = await requireRole(LEADERSHIP_ROLES);
  if (error) redirect('/unauthorized');

  const allOpinions = await prisma.auditReport.findMany({
    where: {
      sender: { role: 'PENASIHAT' },
    },
    include: { sender: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const opinions = allOpinions.filter((op) => {
    const ids = (op.targetUserIds || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (ids.length > 0) return ids.includes(user.id) || op.sentToKepala;
    return op.sentToKepala;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Saran Pendapat Hukum &amp; Masukan Penasihat</h1>
          <p className="cust-page-sub">
            Daftar masukan, nasihat hukum, dan dokumen PDF Legal Opinion dari Dewan Penasihat LKBH kepada Kepala LKBH STHM.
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
          {opinions.length} Masukan
        </span>
      </div>

      <section className="ui-table-card">
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                <th style={{ minWidth: 290 }}>Judul &amp; Isi Masukan / Nasihat</th>
                <th style={{ minWidth: 195 }}>Pengirim (Penasihat LKBH)</th>
                <th style={{ minWidth: 155 }}>Tanggal Diterima</th>
                <th style={{ textAlign: 'center', minWidth: 185 }}>Lampiran PDF</th>
              </tr>
            </thead>
            <tbody>
              {opinions.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--txt-muted)', fontSize: 'var(--fs-sm)' }}>
                    Belum ada masukan atau Legal Opinion masuk dari Penasihat LKBH.
                  </td>
                </tr>
              ) : (
                opinions.map((op, idx) => (
                  <tr key={op.id}>
                    <td className="ui-table-num">{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>{op.title}</div>
                      {op.fileName && (
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>{op.fileName}</div>
                      )}
                      {op.notes && (
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', marginTop: 5, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                          {op.notes}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>{op.sender?.name || '-'}</div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>{op.sender?.email || '-'}</div>
                    </td>
                    <td style={{ color: 'var(--txt-secondary)', fontSize: 'var(--fs-xs)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {new Date(op.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                    </td>
                    <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                      {op.fileUrl ? (
                        <div style={{ display: 'inline-flex', justifyContent: 'center' }}>
                          <FileActionButtons
                            fileUrl={op.fileUrl}
                            fileName={op.fileName || 'Legal_Opinion_Penasihat.pdf'}
                            previewLabel="Preview"
                            downloadLabel="Unduh"
                            variant="green"
                          />
                        </div>
                      ) : (
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '4px 10px',
                            borderRadius: 6,
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--card-border)',
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 500,
                            color: 'var(--txt-muted)',
                          }}
                        >
                          Masukan tertulis
                        </span>
                      )}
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
