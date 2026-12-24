import { redirect } from 'next/navigation';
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
    <div style={{ maxWidth: 1050, margin: '0 auto', paddingBottom: 48 }}>
      <div style={{ marginBottom: 24 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
          Arahan &amp; masukan Dewan Penasihat · {ROLE_LABELS[user.role] || user.role}
        </span>
        <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, margin: '6px 0 6px', color: 'var(--ink)', letterSpacing: '-0.02em' }}>
          Masukan &amp; Nasihat Penasihat LKBH
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
          Daftar masukan, arahan, dan dokumen pendukung resmi yang disampaikan oleh Dewan Penasihat LKBH STHM kepada Anda.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {visibleOpinions.length === 0 ? (
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 36, textAlign: 'center', color: '#64748b', fontSize: 15 }}>
            Belum ada masukan atau nasihat dari Dewan Penasihat LKBH untuk Anda.
          </div>
        ) : (
          visibleOpinions.map((op) => (
            <div key={op.id} style={{ background: '#fff', border: '1.5px solid #cbd5e1', borderRadius: 12, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
                <div>
                  <h2 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 800, color: '#0f172a' }}>{op.title}</h2>
                  <div style={{ fontSize: 13.5, color: '#64748b' }}>
                    Dari: <strong>{op.sender?.name || 'Dewan Penasihat'}</strong> · {new Date(op.createdAt).toLocaleString('id-ID')}
                  </div>
                </div>
                {op.fileUrl && (
                  <FileActionButtons
                    fileUrl={op.fileUrl}
                    fileName={op.fileName || 'Masukan_Penasihat.pdf'}
                    previewLabel="Preview PDF"
                    downloadLabel="Unduh PDF"
                    variant="green"
                  />
                )}
              </div>
              {op.notes && (
                <div style={{ marginTop: 10, padding: '12px 14px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 14.5, color: '#1e293b', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                  {op.notes}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
