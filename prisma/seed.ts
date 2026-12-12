import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function upsertAdvocate(email, name, role, passwordHash, profileData) {
  const user = await prisma.user.upsert({
    where: { email },
    update: { role, name, isActive: true, isVerified: true, hasManualPassword: true },
    create: {
      email,
      name,
      passwordHash,
      role,
      isVerified: true,
      isActive: true,
      hasManualPassword: true,
      provider: 'CREDENTIALS',
    },
  })

  await prisma.consultantProfile.upsert({
    where: { userId: user.id },
    update: {
      type: profileData.type,
      division: profileData.division || 'NON_LITIGASI',
      specialization: profileData.specialization,
      isAvailable: true,
      barNumber: profileData.barNumber,
    },
    create: {
      userId: user.id,
      type: profileData.type,
      division: profileData.division || 'NON_LITIGASI',
      specialization: profileData.specialization,
      isAvailable: true,
      barNumber: profileData.barNumber,
    },
  })

  return user
}

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10)

  // 1. Super Admin TI
  const superAdmin = await prisma.user.upsert({
    where: { email: 'superadmin@sthm.ac.id' },
    update: { role: 'SUPER_ADMIN', name: 'Super Admin TI LKBH STHM', isActive: true, hasManualPassword: true },
    create: {
      email: 'superadmin@sthm.ac.id',
      name: 'Super Admin TI LKBH STHM',
      passwordHash,
      role: 'SUPER_ADMIN',
      isVerified: true,
      isActive: true,
      hasManualPassword: true,
      provider: 'CREDENTIALS',
    },
  })

  // 2. Ketua Pembina (Ketua STHM ex-officio — AD Pasal 21.1, Sprin hlm. 37)
  const pembina = await prisma.user.upsert({
    where: { email: 'pembina@sthm.ac.id' },
    update: { role: 'PEMBINA', name: 'Brigjen TNI R. Deltanto Sarwi Diatmiko, S.H., M.H. (Ketua Pembina)', isActive: true, hasManualPassword: true },
    create: {
      email: 'pembina@sthm.ac.id',
      name: 'Brigjen TNI R. Deltanto Sarwi Diatmiko, S.H., M.H. (Ketua Pembina)',
      passwordHash,
      role: 'PEMBINA',
      isVerified: true,
      isActive: true,
      hasManualPassword: true,
      provider: 'CREDENTIALS',
    },
  })

  // 3. Dewan Pengawas (AD Pasal 21.2, Sprin hlm. 37)
  const pengawas = await prisma.user.upsert({
    where: { email: 'pengawas@sthm.ac.id' },
    update: { role: 'PENGAWAS', name: 'Kolonel Chk Iga Kalaringga J, S.H., M.H. (Ketua Dewan Pengawas)', isActive: true, hasManualPassword: true },
    create: {
      email: 'pengawas@sthm.ac.id',
      name: 'Kolonel Chk Iga Kalaringga J, S.H., M.H. (Ketua Dewan Pengawas)',
      passwordHash,
      role: 'PENGAWAS',
      isVerified: true,
      isActive: true,
      hasManualPassword: true,
      provider: 'CREDENTIALS',
    },
  })

  // 3b. Penasihat LKBH (Saran Pendapat Hukum & Legal Opinion ke Ketua LKBH)
  await prisma.user.upsert({
    where: { email: 'penasihat@sthm.ac.id' },
    update: { role: 'PENASIHAT', name: 'Penasihat Hukum LKBH STHM', isActive: true, hasManualPassword: true },
    create: {
      email: 'penasihat@sthm.ac.id',
      name: 'Penasihat Hukum LKBH STHM',
      passwordHash,
      role: 'PENASIHAT',
      isVerified: true,
      isActive: true,
      hasManualPassword: true,
      provider: 'CREDENTIALS',
    },
  })

  // 4. Kepala LKBH STHM (AD Pasal 22.1, Sgas hlm. 38)
  const kepala = await prisma.user.upsert({
    where: { email: 'kepala@sthm.ac.id' },
    update: { role: 'KEPALA_LKBH', name: 'Dr. Prastopo, S.H., M.H. (Kepala LKBH STHM)', isActive: true, hasManualPassword: true },
    create: {
      email: 'kepala@sthm.ac.id',
      name: 'Dr. Prastopo, S.H., M.H. (Kepala LKBH STHM)',
      passwordHash,
      role: 'KEPALA_LKBH',
      isVerified: true,
      isActive: true,
      hasManualPassword: true,
      provider: 'CREDENTIALS',
    },
  })

  // 5. Sekretaris LKBH STHM (AD Pasal 22.2, Sprin hlm. 37)
  const sekretaris = await prisma.user.upsert({
    where: { email: 'sekretaris@sthm.ac.id' },
    update: { role: 'SEKRETARIS', name: 'Mayor Chk Dedy Faisal, S.I.P., S.H., M.H. (Sekretaris LKBH)', isActive: true, hasManualPassword: true },
    create: {
      email: 'sekretaris@sthm.ac.id',
      name: 'Mayor Chk Dedy Faisal, S.I.P., S.H., M.H. (Sekretaris LKBH)',
      passwordHash,
      role: 'SEKRETARIS',
      isVerified: true,
      isActive: true,
      hasManualPassword: true,
      provider: 'CREDENTIALS',
    },
  })

  // 6. Bendahara LKBH STHM (AD Pasal 22.3, Sprin hlm. 37)
  const bendahara = await prisma.user.upsert({
    where: { email: 'bendahara@sthm.ac.id' },
    update: { role: 'BENDAHARA', name: 'Letda Chk Febi Biyanto, S.H. (Bendahara LKBH)', isActive: true, hasManualPassword: true },
    create: {
      email: 'bendahara@sthm.ac.id',
      name: 'Letda Chk Febi Biyanto, S.H. (Bendahara LKBH)',
      passwordHash,
      role: 'BENDAHARA',
      isVerified: true,
      isActive: true,
      hasManualPassword: true,
      provider: 'CREDENTIALS',
    },
  })

  // 7. Konsultan / Advokat (Kategori Litigasi — AD Pasal 23.1, Sgas hlm. 38)
  const divLitigasi = await upsertAdvocate(
    'litigasi@sthm.ac.id',
    'Muhammad Budiyanto, S.H. (Konsultan Litigasi)',
    'CONSULTANT',
    passwordHash,
    {
      type: 'ADVOKAT',
      division: 'LITIGASI',
      specialization: ['PENDAMPINGAN_HUKUM', 'PRO_BONO'],
      barNumber: 'ADV/LKBH-STHM/2026/001',
    }
  )

  // 8. Konsultan / Advokat (Kategori Non-Litigasi — AD Pasal 23.2, Sprin hlm. 37)
  const divNonLitigasi = await upsertAdvocate(
    'nonlitigasi@sthm.ac.id',
    'Letkol Chk Bungak Sarira Kadompi, S.Th., S.H. (Konsultan Non-Litigasi)',
    'CONSULTANT',
    passwordHash,
    {
      type: 'PENGACARA_PUBLIK',
      division: 'NON_LITIGASI',
      specialization: ['KONSULTASI_HUKUM', 'LEGAL_OPINION', 'MEDIASI'],
      barNumber: 'NL/LKBH-STHM/2026/002',
    }
  )

  // 9. Divisi Unit Pelaksana Klinik Hukum (AD Pasal 23.3, Sprin hlm. 37)
  const divKlinik = await upsertAdvocate(
    'klinik@sthm.ac.id',
    'Mayor Chk Moh. Faisal H, S.Pd., S.H., M.H. (Kepala Divisi Klinik Hukum)',
    'DIVISI_KLINIK_HUKUM',
    passwordHash,
    {
      type: 'PENGACARA_PUBLIK',
      specialization: ['KONSULTASI_HUKUM', 'PRO_BONO'],
      barNumber: 'KH/LKBH-STHM/2026/003',
    }
  )

  // 10. Paralegal Tersertifikasi (Non-Sarjana Bersertifikasi Hukum Sah)
  const paralegal = await prisma.user.upsert({
    where: { email: 'paralegal@sthm.ac.id' },
    update: { role: 'PARALEGAL', name: 'Ahmad Fauzi (Paralegal Tersertifikasi LKBH STHM)', isActive: true, hasManualPassword: true },
    create: {
      email: 'paralegal@sthm.ac.id',
      name: 'Ahmad Fauzi (Paralegal Tersertifikasi LKBH STHM)',
      passwordHash,
      role: 'PARALEGAL',
      isVerified: true,
      isActive: true,
      hasManualPassword: true,
      provider: 'CREDENTIALS',
    },
  })

  // 11. Customer / Pengguna di luar STHM (ART Pasal 1.9)
  const customer = await prisma.user.upsert({
    where: { email: 'customer@gmail.com' },
    update: { role: 'CUSTOMER', name: 'Budi Santoso (Klien / Pengguna Luar STHM)', isActive: true, hasManualPassword: true },
    create: {
      email: 'customer@gmail.com',
      name: 'Budi Santoso (Klien / Pengguna Luar STHM)',
      passwordHash,
      role: 'CUSTOMER',
      isVerified: true,
      isActive: true,
      hasManualPassword: true,
      provider: 'CREDENTIALS',
    },
  })

  // Sample initial financial records (Lampiran F)
  const initialFinancesCount = await prisma.financialRecord.count()
  if (initialFinancesCount === 0) {
    await prisma.financialRecord.createMany({
      data: [
        {
          type: 'INCOME',
          category: 'Dukungan/Hibah Institusi STHM',
          amount: 50000000,
          description: 'Alokasi DIPA Anggaran Operasional LKBH STHM Tahun 2026',
          recordedBy: 'Letda Chk Febi Biyanto, S.H.',
        },
        {
          type: 'INCOME',
          category: 'Kerjasama Bantuan Hukum Kemenkumham',
          amount: 25000000,
          description: 'Dana Verifikasi Penyaluran Bantuan Hukum Pro Bono',
          recordedBy: 'Letda Chk Febi Biyanto, S.H.',
        },
        {
          type: 'EXPENSE',
          category: 'Operasional Litigasi dan Non-Litigasi',
          amount: 4500000,
          description: 'Biaya transportasi pendampingan sidang dan akomodasi perkara perdata',
          recordedBy: 'Letda Chk Febi Biyanto, S.H.',
        },
        {
          type: 'EXPENSE',
          category: 'Administrasi dan Kesekretariatan',
          amount: 1750000,
          description: 'Pengadaan ATK, materai berkas perkara, dan penggandaan berkas dossier',
          recordedBy: 'Letda Chk Febi Biyanto, S.H.',
        },
      ],
    })
  }

  console.log('Seed 11 Role LKBH STHM berhasil:', {
    SuperAdmin: superAdmin.email,
    Pembina: pembina.email,
    Pengawas: pengawas.email,
    KepalaLKBH: kepala.email,
    Sekretaris: sekretaris.email,
    Bendahara: bendahara.email,
    DivisiLitigasi: divLitigasi.email,
    DivisiNonLitigasi: divNonLitigasi.email,
    DivisiKlinikHukum: divKlinik.email,
    Paralegal: paralegal.email,
    Customer: customer.email,
  })
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
