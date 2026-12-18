import Link from 'next/link';
import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../lib/roles';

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
import {
  GraduationCap,
  Scale,
  Users,
  ShieldAlert,
  ArrowRight,
  ClipboardCheck,
  UserCheck,
  UserX,
  UserPlus,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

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
  const { user } = await requireRole([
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
      desc: 'Pengelolaan data mahasiswa praktikan (semester, dokumen sertifikat pembekalan, pakta etika) serta delegasi ke perkara berjalan.',
      href: '/klinik-hukum/praktikan',
      count: `${practitioners.length} Praktikan`,
      color: '#1e40af',
      bg: '#eff6ff',
      icon: Users,
    },
    {
      code: 'SOP-KH-02 & 05',
      title: 'Intake Screening & Observasi Litigasi',
      desc: 'Bantuan pendaftaran klien (KTP, kronologi, SKTM), pendampingan sidang pasif, catatan persidangan & logbook.',
      href: '/paralegal/observasi',
      count: `${activeCasesCount} Perkara Aktif`,
      color: '#047857',
      bg: '#ecfdf5',
      icon: Scale,
    },
    {
      code: 'SOP-KH-07',
      title: 'Anonimisasi Berkas Kasus',
      desc: 'Pengunduhan berkas non-identitas, penyamaran data pribadi klien, serta pengiriman hasil anonimisasi ke Sekretaris.',
      href: '/klinik-hukum/lppm',
      count: `${lppmCount} Berkas`,
      color: '#0f766e',
      bg: '#f0fdfa',
      icon: ClipboardCheck,
    },
  ];

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '16px 0 64px' }}>
      {/* Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #22352b 0%, #3b4a2e 100%)',
          color: '#fff',
          borderRadius: 14,
          padding: '24px 28px',
          marginBottom: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <GraduationCap size={22} color="#bbf7d0" />
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#bbf7d0' }}>
            Lampiran (D) · SOP Pelaksanaan Klinik Hukum (Clinical Legal Education)
          </span>
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 6px', fontFamily: 'Space Grotesk' }}>
          Portal Divisi Klinik Hukum LKBH STHM
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#e2e8f0', maxWidth: 780, lineHeight: 1.55 }}>
          Selamat datang, <strong>{user?.name}</strong>. Seluruh 5 pilar operasional dan 7 prosedur baku (SOP-KH-01 s.d. SOP-KH-07) Klinik Hukum terintegrasi di sini untuk pembinaan mahasiswa praktikan STHM di bawah supervisi Petugas & Pengurus LKBH.
        </p>
      </div>

      {/* Status Mahasiswa Praktikan (Aktif vs Tidak Aktif) */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0, fontFamily: 'Space Grotesk', color: '#0f172a' }}>
              Status Mahasiswa Praktikan Klinik Hukum
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: '#64748b' }}>
              Mahasiswa otomatis menjadi aktif saat didelegasikan ke perkara berjalan dan kembali tidak aktif setelah Dossier perkara selesai (satu perkara dapat menugaskan lebih dari 1 mahasiswa).
            </p>
          </div>
          <Link
            href="/klinik-hukum/praktikan"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 8,
              background: '#1e40af',
              color: '#fff',
              fontSize: 13,
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Kelola &amp; Delegasikan Praktikan <ArrowRight size={14} />
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 16 }}>
          <div style={{ padding: '12px 14px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>Total Mahasiswa Praktikan</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{practitioners.length}</div>
          </div>
          <div style={{ padding: '12px 14px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#15803d', display: 'flex', alignItems: 'center', gap: 5 }}>
              <UserCheck size={14} /> Sedang Aktif (Ditugaskan)
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#166534', marginTop: 2 }}>{activePractitioners.length}</div>
          </div>
          <div style={{ padding: '12px 14px', borderRadius: 10, background: '#f8fafc', border: '1px solid #cbd5e1' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: 5 }}>
              <UserX size={14} /> Tidak Aktif (Tersedia)
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#334155', marginTop: 2 }}>{inactivePractitioners.length}</div>
          </div>
          <div style={{ padding: '12px 14px', borderRadius: 10, background: pendingDelegationCount > 0 ? '#fffbeb' : '#f8fafc', border: `1px solid ${pendingDelegationCount > 0 ? '#fde68a' : '#e2e8f0'}` }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: pendingDelegationCount > 0 ? '#b45309' : '#64748b', display: 'flex', alignItems: 'center', gap: 5 }}>
              <UserPlus size={14} /> Perkara Menunggu Delegasi
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: pendingDelegationCount > 0 ? '#b45309' : '#0f172a', marginTop: 2 }}>
              {pendingDelegationCount}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
          <div style={{ border: '1px solid #bbf7d0', background: '#f0fdf4', borderRadius: 10, padding: 14 }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#166534', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <UserCheck size={16} /> Mahasiswa Sedang Aktif ({activePractitioners.length})
            </div>
            {activePractitioners.length === 0 ? (
              <div style={{ fontSize: 13, color: '#475569' }}>Belum ada mahasiswa yang sedang ditugaskan pada perkara aktif.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {activePractitioners.map((p) => (
                  <div key={p.id} style={{ background: '#fff', border: '1px solid #dcfce7', borderRadius: 8, padding: '10px 12px' }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>{p.name}</div>
                    <div style={{ fontSize: 12, color: '#475569' }}>
                      NIM/NRP: {p.nim}{p.angkatan ? ` · ${p.angkatan}` : ''}
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#15803d', marginTop: 4 }}>
                      Perkara: {(p.assignedCases || []).map((c) => `${c.code} (${c.title})`).join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ border: '1px solid #cbd5e1', background: '#f8fafc', borderRadius: 10, padding: 14 }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#334155', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <UserX size={16} /> Mahasiswa Tidak Aktif / Tersedia ({inactivePractitioners.length})
            </div>
            {inactivePractitioners.length === 0 ? (
              <div style={{ fontSize: 13, color: '#64748b' }}>Semua mahasiswa praktikan saat ini sedang aktif bertugas.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {inactivePractitioners.map((p) => (
                  <div key={p.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>{p.name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        NIM/NRP: {p.nim}{p.angkatan ? ` · ${p.angkatan}` : ''}
                      </div>
                    </div>
                    <span style={{ fontSize: 11.5, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: '#f1f5f9', color: '#475569' }}>
                      Tersedia
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5 Pillars / 7 SOP Cards */}
      <h2 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 14px', fontFamily: 'Space Grotesk', color: '#0f172a' }}>
        Modul Operasional SOP Klinik Hukum (SOP-KH-01 s.d. SOP-KH-07)
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14, marginBottom: 28 }}>
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.code}
              href={m.href}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                background: '#fff',
                border: '1px solid #e2e8f0',
                borderRadius: 12,
                padding: 18,
                textDecoration: 'none',
                color: 'inherit',
                transition: 'border-color 0.2s, box-shadow 0.2s',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 9px', borderRadius: 999, background: m.bg, color: m.color }}>
                    {m.code}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>{m.count}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <Icon size={17} color={m.color} />
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>{m.title}</h3>
                </div>
                <p style={{ margin: 0, fontSize: 12.5, color: '#64748b', lineHeight: 1.5 }}>{m.desc}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 14, fontSize: 12, fontWeight: 700, color: m.color }}>
                Buka Modul <ArrowRight size={14} />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Kode Etik Praktikan (Bagian VI Lampiran D) */}
      <div style={{ background: '#fff', border: '1px solid #fecaca', borderRadius: 12, padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <ShieldAlert size={20} color="#dc2626" />
          <div>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#991b1b', fontFamily: 'Space Grotesk' }}>
              Tata Tertib & Kode Etik Praktikan (6 Larangan Keras — SOP Klinik Hukum Bab VI)
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
              Wajib dijunjung tinggi oleh seluruh Mahasiswa Praktikan STHM dan Paralegal di lingkungan LKBH STHM.
            </p>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
          {KODE_ETIK.map((item) => (
            <div key={item.title} style={{ background: '#fef2f2', border: '1px solid #fee2e2', borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#991b1b', marginBottom: 4 }}>{item.title}</div>
              <div style={{ fontSize: 12, color: '#7f1d1d', lineHeight: 1.45 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
