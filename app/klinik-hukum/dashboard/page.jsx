import Link from 'next/link';
import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import {
  GraduationCap,
  FileText,
  Scale,
  Users,
  BookOpen,
  ShieldAlert,
  ArrowRight,
  ClipboardCheck,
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

  const [practitionerCount, draftCount, streetLawCount, lppmCount, activeCasesCount] =
    await Promise.all([
      prisma.clinicPractitioner.count().catch(() => 0),
      prisma.clinicDraft.count().catch(() => 0),
      prisma.clinicStreetLaw.count().catch(() => 0),
      prisma.clinicLppmReport.count().catch(() => 0),
      prisma.case.count({ where: { status: { notIn: ['SELESAI', 'DITOLAK'] } } }),
    ]);

  const modules = [
    {
      code: 'SOP-KH-01',
      title: 'Perekrutan & Pembekalan Praktikan',
      desc: 'Seleksi administrasi/wawancara, pembekalan Clinical Legal Education, sertifikat, dan pakta etika praktikan.',
      href: '/klinik-hukum/praktikan',
      count: `${practitionerCount} Praktikan`,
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
      code: 'SOP-KH-03 & 04',
      title: 'Analisis Gelar Kasus & Legal Drafting',
      desc: 'Resume Kasus Awal, draf Legal Opinion, Somasi, Kontrak, materi Mediasi, draf sidang & Lembar Evaluasi Advokat.',
      href: '/klinik-hukum/drafting',
      count: `${draftCount} Draf`,
      color: '#7c3aed',
      bg: '#f5f3ff',
      icon: FileText,
    },
    {
      code: 'SOP-KH-06',
      title: 'Street Law & Penyuluhan Hukum',
      desc: 'Modul penyuluhan komunitas/satuan TNI, laporan kegiatan, daftar hadir peserta, dan intake konsultasi lapangan.',
      href: '/klinik-hukum/street-law',
      count: `${streetLawCount} Kegiatan`,
      color: '#b45309',
      bg: '#fffbeb',
      icon: BookOpen,
    },
    {
      code: 'SOP-KH-07',
      title: 'Dossier Anonim & Sinergi LPPM STHM',
      desc: 'Pengarsipan berkas inkracht, anonimisasi identitas klien, rekap data riset & draf Policy Brief LPPM STHM.',
      href: '/klinik-hukum/lppm',
      count: `${lppmCount} Laporan`,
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
          Selamat datang, <strong>{user?.name}</strong>. Seluruh 5 pilar operasional dan 7 prosedur baku (SOP-KH-01 s.d. SOP-KH-07) Klinik Hukum terintegrasi di sini untuk pembinaan mahasiswa praktikan STHM di bawah supervisi Advokat Publik & Pengurus LKBH.
        </p>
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
