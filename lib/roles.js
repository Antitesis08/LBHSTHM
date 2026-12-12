export const ALL_ROLES = [
  'SUPER_ADMIN',
  'PEMBINA',
  'PENGAWAS',
  'PENASIHAT',
  'KEPALA_LKBH',
  'SEKRETARIS',
  'BENDAHARA',
  'CONSULTANT',
  'DIVISI_KLINIK_HUKUM',
  'PARALEGAL',
  'CUSTOMER',
];

export const ROLE_LABELS = {
  SUPER_ADMIN: 'TIM IT STHM',
  PEMBINA: 'Ketua Pembina (Ketua STHM)',
  PENGAWAS: 'Dewan Pengawas',
  PENASIHAT: 'Penasihat LKBH',
  KEPALA_LKBH: 'Kepala LKBH STHM',
  SEKRETARIS: 'Sekretaris LKBH',
  BENDAHARA: 'Bendahara LKBH',
  CONSULTANT: 'Petugas',
  DIVISI_KLINIK_HUKUM: 'Divisi Klinik Hukum',
  PARALEGAL: 'Paralegal Tersertifikasi',
  CUSTOMER: 'Klien / Pengguna Luar STHM',
};

export const ROLE_HOME = {
  SUPER_ADMIN: '/super-admin/dashboard',
  PEMBINA: '/pembina/dashboard',
  PENGAWAS: '/pengawas/dashboard',
  PENASIHAT: '/penasihat/dashboard',
  KEPALA_LKBH: '/admin/dashboard',
  SEKRETARIS: '/sekretaris/dashboard',
  BENDAHARA: '/bendahara/dashboard',
  CONSULTANT: '/consultant/dashboard',
  DIVISI_KLINIK_HUKUM: '/klinik-hukum/dashboard',
  PARALEGAL: '/paralegal/dashboard',
  CUSTOMER: '/customer/dashboard',
};

export const CONSULTANT_DIVISIONS = ['LITIGASI', 'NON_LITIGASI'];

export const CONSULTANT_DIVISION_LABELS = {
  LITIGASI: 'Litigasi',
  NON_LITIGASI: 'Non-Litigasi',
};

export const SYSTEM_ADMIN_ROLES = ['SUPER_ADMIN'];
export const LEADERSHIP_ROLES = ['KEPALA_LKBH'];
export const OVERSIGHT_ROLES = ['PEMBINA', 'PENGAWAS'];
export const ADVOCATE_ROLES = ['CONSULTANT', 'DIVISI_KLINIK_HUKUM'];

export function isAdvocateRole(role) {
  return ADVOCATE_ROLES.includes(role);
}

export function isLeadershipRole(role) {
  return LEADERSHIP_ROLES.includes(role);
}

export function getRoleHome(role) {
  return ROLE_HOME[role] || '/login';
}
