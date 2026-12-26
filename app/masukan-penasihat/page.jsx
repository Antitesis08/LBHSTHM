import { redirect } from 'next/navigation';
import { FileText } from 'lucide-react';
import { requireRole } from '../../lib/auth';
import { prisma } from '../../lib/prisma';
import { ROLE_LABELS } from '../../lib/roles';
import FileActionButtons from '../../src/components/FileActionButtons';

const ALLOWED_ROLES = [
  'KEPALA_LKBH',
  'SEKRETARIS',
  'BENDAHARA',
  'CONSULTANT',
  'DIVISI_KLINIK_HUKUM',
  'PARALEGAL',
  'PENGAWAS',
  'SUPER_ADMIN',
  'PENASIHAT',
];

export default async function MasukanPenasihatPage() {
  const { user, error } = await requireRole(ALLOWED_ROLES);
  if (error) redirect('/unauthorized');

  const allOpinions = await prisma.auditReport.findMany({
    where: {
      sender: { role: 'PENASIHAT' },
    },
    include: { sender: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const visibleOpinions = allOpinions.filter((op) => {
    if (user.role === 'PENASIHAT') return op.senderId === user.id;
    const ids = (op.targetUserIds || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (ids.length > 0) return ids.includes(user.id);
    return user.role === 'KEPALA_LKBH' && op.sentToKepala;
  });

  return (
    <div className="cust-page">
      <div className="cust-header-row">
        <div>
          <p className="cust-eyebrow">Arahan Dewan Penasihat · {ROLE_LABELS[user.role] || user.role}</p>
          <h1 className="cust-title">Masukan &amp; Nasihat Penasihat LKBH</h1>
          <p className="cust-subtitle">
            Daftar masukan, arahan strategis, dan dokumen pendukung resmi dari Dewan Penasihat LKBH STHM untuk Anda.
          </p>
        </div>
        <span className="cust-case-code" style={{ fontSize: 'var(--fs-sm)' }}>
          Total: {visibleOpinions.length} Masukan
        </span>
      </div>

      <div className="ui-table-card">
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                <th style={{ minWidth: 320 }}>Perihal &amp; Isi Masukan</th>
                <th style={{ minWidth: 210 }}>Pengirim &amp; Tanggal</th>
                <th style={{ textAlign: 'center', minWidth: 170 }}>Lampiran PDF</th>
              </tr>
            </thead>
            <tbody>
              {visibleOpinions.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
                    <FileText size={26} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
                    Belum ada masukan atau nasihat dari Dewan Penasihat LKBH untuk Anda.
                  </td>
                </tr>
              ) : (
                visibleOpinions.map((op, idx) => (
                  <tr key={op.id}>
                    <td className="ui-table-num">{idx + 1}</td>
                    <td style={{ maxWidth: 460 }}>
                      <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-base)', lineHeight: 1.4 }}>
                        {op.title}
                      </div>
                      {op.notes && (
                        <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', marginTop: 6, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                          {op.notes}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>
                        {op.sender?.name || 'Dewan Penasihat'}
                      </div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 3, fontVariantNumeric: 'tabular-nums' }}>
                        {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
                          new Date(op.createdAt)
                        )}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                      {op.fileUrl ? (
                        <FileActionButtons
                          fileUrl={op.fileUrl}
                          fileName={op.fileName || 'Masukan_Penasihat.pdf'}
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
