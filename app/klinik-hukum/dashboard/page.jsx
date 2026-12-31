import Link from 'next/link';
import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import {
  Scale,
  Users,
  ShieldAlert,
  ArrowRight,
  ClipboardCheck,
  UserCheck,
  UserX,
  ArrowUpRight,
} from 'lucide-react';
import DashboardChartSection from '../../../src/components/DashboardChartSection';

export const dynamic = 'force-dynamic';

function mergeActiveCases(p) {
  const map = new Map();
  (p.assignedCases || []).forEach((c) => {
    if (!c.isArchived && c.status !== 'DITOLAK') {
      map.set(c.id, { id: c.id, code: c.code, title: c.title, status: c.status });
    }
  });
  (p.caseAssignments || []).forEach((ca) => {
    const c = ca.case;
    if (c && !c.isArchived && c.status !== 'DITOLAK') {
      map.set(c.id, { id: c.id, code: c.code, title: c.title, status: c.status });
    }
  });
  return Array.from(map.values());
}

const KODE_ETIK = [
  {
    title: '1. Larangan Pungutan Biaya (No Lawyer Fee)',
    desc: 'DILARANG KERAS meminta, menerima, atau menjanjikan imbalan materi/uang dalam bentuk apa pun dari Klien/masyarakat penerima bantuan hukum pro bono.',
  },
  {
    title: '2. Pencegahan Benturan Kepentingan',
    desc: 'DILARANG KERAS terlibat dalam penanganan perkara yang memiliki benturan kepentingan (conflict of interest) dengan pihak yang dibela LKBH STHM.',
  },
  {
    title: '3. Larangan Menjamin Kemenangan',
    desc: 'DILARANG KERAS memberikan jaminan kepastian kemenangan perkara (lawyer guarantee) kepada Klien.',
  },
  {
    title: '4. Larangan Bertindak di Luar Wewenang (No Overstepping)',
    desc: 'DILARANG KERAS bertindak sebagai Kuasa Hukum mandiri, membuat kesepakatan hukum, atau memberikan statement pers tanpa izin tertulis Kepala LKBH STHM.',
  },
  {
    title: '5. Kerahasiaan Berkas & Kerahasiaan Negara',
    desc: 'DILARANG KERAS menyebarluaskan dokumen perkara, data pribadi Klien, atau rahasia militer kepada pihak luar yang tidak berhak.',
  },
  {
    title: '6. Penyalahgunaan Atribut',
    desc: 'DILARANG KERAS menyalahgunakan atribut, stempel, kop surat, atau kartu identitas LKBH STHM untuk kepentingan pribadi.',
  },
];

export default async function KlinikHukumDashboardPage() {
  await requireRole([
    'DIVISI_KLINIK_HUKUM',
    'PARALEGAL',
    'CONSULTANT',
    'SEKRETARIS',
    ...LEADERSHIP_ROLES,
  ]);

  const [rawPractitioners, lppmCount, activeCasesCount, pendingDelegationCount] =
    await Promise.all([
      prisma.clinicPractitioner.findMany({
        include: {
          assignedCases: {
            where: { isArchived: false, status: { not: 'DITOLAK' } },
            select: { id: true, code: true, title: true, status: true, isArchived: true },
          },
          caseAssignments: {
            where: { case: { isArchived: false, status: { not: 'DITOLAK' } } },
            include: {
              case: { select: { id: true, code: true, title: true, status: true, isArchived: true } },
            },
          },
        },
        orderBy: { name: 'asc' },
      }).catch(() => []),
      prisma.clinicLppmReport.count().catch(() => 0),
      prisma.case.count({ where: { isArchived: false, status: { not: 'DITOLAK' } } }),
      prisma.case.count({
        where: {
          isArchived: false,
          status: { in: ['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN', 'MENUNGGU_VERIFIKASI_SEKRETARIS'] },
          OR: [{ consultantId: { not: null } }, { caseAdvocates: { some: {} } }],
          assignedPractitionerId: null,
          casePractitioners: { none: {} },
        },
      }),
    ]);

  const practitioners = rawPractitioners.map((p) => ({
    ...p,
    assignedCases: mergeActiveCases(p),
  }));

  const activePractitioners = practitioners.filter((p) => (p.assignedCases || []).length > 0);
  const inactivePractitioners = practitioners.filter((p) => (p.assignedCases || []).length === 0);

  const modules = [
    {
      code: 'SOP-KH-01',
      title: 'Manajemen & Delegasi Praktikan',
      desc: 'Pengelolaan data mahasiswa praktikan (semester, sertifikat pembekalan, pakta etika) serta delegasi ke perkara berjalan.',
      href: '/klinik-hukum/praktikan',
      count: `${practitioners.length} Praktikan`,
      icon: Users,
    },
    {
      code: 'SOP-KH-02 & 05',
      title: 'Intake Screening & Observasi Litigasi',
      desc: 'Bantuan pendaftaran klien (KTP, kronologi, SKTM), pendampingan sidang pasif, catatan persidangan & logbook.',
      href: '/paralegal/observasi',
      count: `${activeCasesCount} Perkara Aktif`,
      icon: Scale,
    },
    {
      code: 'SOP-KH-07',
      title: 'Anonimisasi Berkas & LPPM',
      desc: 'Pengunduhan berkas non-identitas, penyamaran data pribadi klien, serta pengiriman hasil anonimisasi ke Sekretaris.',
      href: '/klinik-hukum/lppm',
      count: `${lppmCount} Berkas`,
      icon: ClipboardCheck,
    },
  ];

  return (
    <div className="cust-page" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Portal Divisi Klinik Hukum</h1>
          <p className="cust-page-sub">
            Pembinaan mahasiswa praktikan STHM, delegasi ke perkara berjalan, penyusunan draf hukum, serta anonimisasi berkas LPPM (SOP-KH-01 s.d. SOP-KH-07).
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <Link href="/klinik-hukum/lppm" className="btn-secondary">
            Anonimisasi &amp; LPPM <ArrowUpRight size={15} />
          </Link>
          <Link href="/klinik-hukum/praktikan" className="btn-primary">
            Kelola Praktikan <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>

      {/* Unified Chart & Summary Section (matching Kepala LKBH & Sekretaris) */}
      <DashboardChartSection
        title="Statistik Klinik Hukum & Mahasiswa Praktikan"
        charts={[
          {
            title: 'Ringkasan Operasional Klinik',
            type: 'bar',
            labels: ['Perkara Aktif', 'Menunggu Delegasi', 'Berkas LPPM'],
            values: [activeCasesCount, pendingDelegationCount, lppmCount],
            colors: ['#1F4E42', '#991B1B', '#B6914B'],
          },
          {
            title: 'Komposisi Mahasiswa Praktikan',
            type: 'doughnut',
            labels: ['Aktif Ditugaskan', 'Tersedia'],
            values: [activePractitioners.length, inactivePractitioners.length],
            colors: ['#1F4E42', '#B6914B'],
          },
        ]}
        highlights={[
          { label: 'Total Praktikan', value: practitioners.length, accent: '#0F2A24', href: '/klinik-hukum/praktikan' },
          { label: 'Menunggu Delegasi', value: pendingDelegationCount, accent: pendingDelegationCount > 0 ? '#991B1B' : '#15803D', href: '/klinik-hukum/praktikan' },
          { label: 'Berkas LPPM', value: lppmCount, accent: '#7A5312', href: '/klinik-hukum/lppm' },
        ]}
      />

      {/* Status Mahasiswa Praktikan (Aktif vs Tersedia) */}
      <div className="ui-card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, margin: 0, color: 'var(--txt-primary)' }}>
              Status Penugasan Mahasiswa Praktikan
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>
              Mahasiswa otomatis aktif saat didelegasikan ke perkara berjalan dan kembali tersedia setelah Dossier selesai diarsipkan.
            </p>
          </div>
          <Link href="/klinik-hukum/praktikan" className="ui-table-detail-btn" style={{ textDecoration: 'none' }}>
            Kelola Delegasi <ArrowRight size={14} />
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 14 }}>
          <div style={{ border: '1.5px solid var(--status-success-border)', background: 'var(--status-success-bg)', borderRadius: 12, padding: 14 }}>
            <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-success)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <UserCheck size={16} /> Mahasiswa Sedang Aktif ({activePractitioners.length})
            </div>
            {activePractitioners.length === 0 ? (
              <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>Belum ada mahasiswa yang sedang ditugaskan pada perkara aktif.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {activePractitioners.map((p) => (
                  <div key={p.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--status-success-border)', borderRadius: 9, padding: '10px 12px' }}>
                    <div style={{ fontWeight: 700, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>{p.name}</div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                      NIM/NRP: {p.nim}{p.angkatan ? ` · ${p.angkatan}` : ''}
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-success)', marginTop: 4 }}>
                      Perkara: {(p.assignedCases || []).map((c) => `${c.code} (${c.title})`).join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ border: '1.5px solid var(--border-subtle)', background: 'var(--bg-subtle)', borderRadius: 12, padding: 14 }}>
            <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <UserX size={16} color="#7A5312" /> Mahasiswa Tidak Aktif / Tersedia ({inactivePractitioners.length})
            </div>
            {inactivePractitioners.length === 0 ? (
              <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>Semua mahasiswa praktikan saat ini sedang aktif bertugas.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {inactivePractitioners.map((p) => (
                  <div key={p.id} style={{ background: 'var(--bg-card)', border: '1px solid #E2DDD1', borderRadius: 9, padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>{p.name}</div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                        NIM/NRP: {p.nim}{p.angkatan ? ` · ${p.angkatan}` : ''}
                      </div>
                    </div>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: '1px solid var(--status-warning-border)' }}>
                      Tersedia
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modul Operasional SOP Klinik Hukum */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, margin: 0, color: 'var(--txt-primary)' }}>
          Modul Operasional SOP Klinik Hukum (SOP-KH-01 s.d. SOP-KH-07)
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 14 }}>
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.code}
                href={m.href}
                className="ui-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: 18,
                  textDecoration: 'none',
                  color: 'inherit',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: 'var(--bg-tint-green)', color: 'var(--txt-brand)', border: '1px solid var(--border-brand)' }}>
                      {m.code}
                    </span>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)' }}>{m.count}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 }}>
                    <span style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--brand-primary)', color: 'var(--txt-on-dark)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      <Icon size={16} />
                    </span>
                    <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>{m.title}</h3>
                  </div>
                  <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', lineHeight: 1.55 }}>{m.desc}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 14, fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-brand)' }}>
                  Buka Modul <ArrowRight size={14} />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Kode Etik Praktikan (6 Larangan Keras — Maroon Authoritative Board) */}
      <div
        className="ui-card"
        style={{
          padding: 0,
          overflow: 'hidden',
          borderColor: 'var(--status-danger-solid)',
          boxShadow: '0 6px 20px rgba(153, 27, 27, 0.12)',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #7F1D1D 0%, #991B1B 100%)',
            color: 'var(--txt-on-dark)',
            padding: '16px 20px',
            borderBottom: '2.5px solid var(--brand-gold)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: 'rgba(242, 238, 227, 0.14)',
                border: '1px solid rgba(216, 194, 138, 0.45)',
                color: 'var(--txt-on-dark)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <ShieldAlert size={20} />
            </span>
            <div>
              <h2 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>
                Tata Tertib &amp; Kode Etik Praktikan (6 Larangan Keras — SOP Bab VI)
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark)', opacity: 0.88 }}>
                Wajib dijunjung tinggi oleh seluruh Mahasiswa Praktikan STHM dan Paralegal di lingkungan LKBH STHM.
              </p>
            </div>
          </div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 999,
              background: 'rgba(242, 238, 227, 0.16)',
              border: '1px solid rgba(216, 194, 138, 0.55)',
              color: 'var(--txt-on-dark)',
              fontSize: 'var(--fs-xs)',
              fontWeight: 700,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            Wajib Dipatuhi
          </span>
        </div>

        <div
          style={{
            padding: 18,
            background: '#FAF6F4',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))',
            gap: 12,
          }}
        >
          {KODE_ETIK.map((item, idx) => {
            const cleanTitle = item.title.replace(/^\d+\.\s*/, '');
            const numLabel = String(idx + 1).padStart(2, '0');
            return (
              <div
                key={item.title}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid #E8CACA',
                  borderLeft: '4px solid var(--status-danger-solid)',
                  borderRadius: 10,
                  padding: '13px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  boxShadow: '0 1px 4px rgba(127, 29, 29, 0.05)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span
                    style={{
                      display: 'inline-grid',
                      placeItems: 'center',
                      width: 26,
                      height: 26,
                      borderRadius: 7,
                      background: 'var(--status-danger-solid)',
                      color: 'var(--txt-on-dark)',
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 800,
                      flexShrink: 0,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {numLabel}
                  </span>
                  <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', lineHeight: 1.3 }}>
                    {cleanTitle}
                  </div>
                </div>
                <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', lineHeight: 1.55 }}>
                  {item.desc.startsWith('DILARANG KERAS') ? (
                    <>
                      <strong style={{ color: 'var(--txt-danger)' }}>DILARANG KERAS</strong>
                      {item.desc.slice('DILARANG KERAS'.length)}
                    </>
                  ) : (
                    item.desc
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
