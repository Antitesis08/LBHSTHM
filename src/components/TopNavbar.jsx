'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Menu,
  X,
  LayoutDashboard,
  ClipboardList,
  CalendarDays,
  Users,
  FileText,
  FileCheck,
  Archive,
  LogOut,
  UserCircle,
} from 'lucide-react';
import { ROLE_LABELS, getRoleHome, isAdvocateRole } from '../../lib/roles';
import NotificationBell from './NotificationBell';

function getNavItems(role) {
  const navItems = [];
  if (role === 'CUSTOMER') {
    navItems.push({ label: 'Kasus Saya', href: '/customer/dashboard', icon: ClipboardList });
    navItems.push({ label: 'Ajukan Bantuan', href: '/customer/pengajuan', icon: FileText });
    navItems.push({ label: 'Rating Kepuasan', href: '/customer/rating', icon: FileCheck });
  } else if (role === 'DIVISI_KLINIK_HUKUM') {
    navItems.push({ label: 'Dashboard Klinik Hukum', href: '/klinik-hukum/dashboard', icon: LayoutDashboard });
    navItems.push({ label: 'Praktikan', href: '/klinik-hukum/praktikan', icon: Users });
    navItems.push({ label: 'Anonimisasi Berkas Kasus', href: '/klinik-hukum/lppm', icon: FileCheck });
    navItems.push({ label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays });
    navItems.push({ label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText });
  } else if (isAdvocateRole(role)) {
    navItems.push({ label: 'Dashboard Petugas', href: '/consultant/dashboard', icon: LayoutDashboard });
    navItems.push({ label: 'Kasus Ditugaskan', href: '/consultant/kasus', icon: ClipboardList });
    navItems.push({ label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays });
    navItems.push({ label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText });
    navItems.push({ label: 'Profil Petugas', href: '/consultant/profil', icon: UserCircle });
  } else if (role === 'SEKRETARIS') {
    navItems.push({ label: 'Buku Induk Registrasi', href: '/sekretaris/dashboard', icon: ClipboardList });
    navItems.push({ label: 'Validasi Berkas & No. Undangan', href: '/sekretaris/gelar-kasus', icon: FileText });
    navItems.push({ label: 'Jadwalkan Gelar Kasus', href: '/sekretaris/jadwalkan-gelar-kasus', icon: CalendarDays });
    navItems.push({ label: 'Daftar Gelar Kasus & LO', href: '/jadwal-gelar-kasus', icon: CalendarDays });
    navItems.push({ label: 'Surat Perintah (SPRIN)', href: '/sekretaris/surat-tugas', icon: FileCheck });
    navItems.push({ label: 'Verifikasi Akhir & Dossier', href: '/sekretaris/dossier', icon: LayoutDashboard });
    navItems.push({ label: 'Arsip Dossier', href: '/arsip-dossier', icon: Archive });
    navItems.push({ label: 'Format Dokumen', href: '/dokumen-template', icon: FileText });
    navItems.push({ label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText });
    navItems.push({ label: 'Rating Klien', href: '/rating-klien', icon: FileCheck });
  } else if (role === 'BENDAHARA') {
    navItems.push({ label: 'Ikhtisar Keuangan', href: '/bendahara/dashboard', icon: LayoutDashboard });
    navItems.push({ label: 'Anggaran Kasus', href: '/bendahara/anggaran', icon: ClipboardList });
    navItems.push({ label: 'Buku Kas & Neraca', href: '/bendahara/neraca', icon: FileText });
    navItems.push({ label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays });
    navItems.push({ label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText });
  } else if (role === 'PARALEGAL') {
    navItems.push({ label: 'Kasus Asistensi', href: '/paralegal/dashboard', icon: ClipboardList });
    navItems.push({ label: 'Observasi Kasus', href: '/paralegal/observasi', icon: FileText });
    navItems.push({ label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays });
    navItems.push({ label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText });
  } else if (role === 'PENGAWAS') {
    navItems.push({ label: 'Audit Pengawasan', href: '/pengawas/dashboard', icon: LayoutDashboard });
    navItems.push({ label: 'Kirim Laporan', href: '/pengawas/laporan', icon: FileText });
    navItems.push({ label: 'Kepatuhan SOP', href: '/pengawas/kepatuhan', icon: ClipboardList });
    navItems.push({ label: 'Rating Klien', href: '/rating-klien', icon: FileCheck });
    navItems.push({ label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays });
    navItems.push({ label: 'Arsip Dossier', href: '/arsip-dossier', icon: Archive });
    navItems.push({ label: 'Data LPPM STHM', href: '/pengawas/lppm', icon: Users });
    navItems.push({ label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText });
  } else if (role === 'PEMBINA') {
    navItems.push({ label: 'Dashboard Pembina', href: '/pembina/dashboard', icon: LayoutDashboard });
    navItems.push({ label: 'Laporan Pengawas', href: '/pembina/laporan', icon: FileText });
    navItems.push({ label: 'Arsip Dossier', href: '/arsip-dossier', icon: Archive });
    navItems.push({ label: 'Rating Klien', href: '/rating-klien', icon: FileCheck });
    navItems.push({ label: 'Keuangan LKBH', href: '/bendahara/dashboard', icon: ClipboardList });
    navItems.push({ label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays });
  } else if (role === 'PENASIHAT') {
    navItems.push({ label: 'Masukan & Nasihat', href: '/penasihat/dashboard', icon: FileText });
    navItems.push({ label: 'Audit Pengawasan', href: '/pengawas/dashboard', icon: LayoutDashboard });
    navItems.push({ label: 'Kepatuhan SOP', href: '/pengawas/kepatuhan', icon: ClipboardList });
    navItems.push({ label: 'Arsip Dossier', href: '/arsip-dossier', icon: Archive });
    navItems.push({ label: 'Data LPPM STHM', href: '/pengawas/lppm', icon: Users });
    navItems.push({ label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays });
    navItems.push({ label: 'Rating Klien', href: '/rating-klien', icon: FileCheck });
  } else if (role === 'KEPALA_LKBH') {
    navItems.push({ label: 'Dashboard Kepala', href: '/admin/dashboard', icon: LayoutDashboard });
    navItems.push({ label: 'Manajemen Perkara', href: '/admin/kasus', icon: ClipboardList });
    navItems.push({ label: 'Daftar Petugas', href: '/admin/konsultan', icon: Users });
    navItems.push({ label: 'Gelar Kasus (BAGK)', href: '/admin/gelar-kasus', icon: FileCheck });
    navItems.push({ label: 'Jadwal Gelar Kasus & LO', href: '/jadwal-gelar-kasus', icon: CalendarDays });
    navItems.push({ label: 'Saran Penasihat', href: '/admin/saran-penasihat', icon: FileText });
    navItems.push({ label: 'Laporan Pengawas', href: '/admin/laporan-pengawas', icon: FileText });
    navItems.push({ label: 'Arsip Dossier', href: '/arsip-dossier', icon: Archive });
    navItems.push({ label: 'Rating Klien', href: '/rating-klien', icon: FileCheck });
    navItems.push({ label: 'Keuangan LKBH', href: '/bendahara/dashboard', icon: LayoutDashboard });
  } else if (role === 'SUPER_ADMIN') {
    navItems.push({ label: 'Dashboard TIM IT STHM', href: '/super-admin/dashboard', icon: LayoutDashboard });
    navItems.push({ label: 'Manajemen User', href: '/admin/users', icon: Users });
    navItems.push({ label: 'Konten Landing Page', href: '/super-admin/landing-page', icon: LayoutDashboard });
    navItems.push({ label: 'Format Dokumen', href: '/dokumen-template', icon: FileText });
    navItems.push({ label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText });
    navItems.push({ label: 'Rating Klien', href: '/rating-klien', icon: FileCheck });
    navItems.push({ label: 'Backup & Restore', href: '/super-admin/backup', icon: FileText });
  }
  return navItems;
}

export default function TopNavbar({ role, userName }) {
  const [mobileNav, setMobileNav] = useState(false);
  const [drawerClosing, setDrawerClosing] = useState(false);
  const [badges, setBadges] = useState({});
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    const fetchBadges = async () => {
      try {
        const res = await fetch('/api/nav-badges', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.badges) {
          setBadges(data.badges);
        }
      } catch {
        // ignore transient network errors
      }
    };

    fetchBadges();
    const handleRefresh = () => fetchBadges();
    window.addEventListener('lbh:refresh-badges', handleRefresh);
    const intervalId = setInterval(fetchBadges, 30000);

    return () => {
      cancelled = true;
      window.removeEventListener('lbh:refresh-badges', handleRefresh);
      clearInterval(intervalId);
    };
  }, [pathname]);

  const closeMobileNav = () => {
    setDrawerClosing(true);
    setTimeout(() => {
      setMobileNav(false);
      setDrawerClosing(false);
    }, 180);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const navItems = getNavItems(role);
  const initials = userName
    ? userName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase()
    : (role || 'US').substring(0, 2).toUpperCase();

  const renderSidebarBody = (onLinkClick) => (
    <div className="sidebar-inner">
      {/* Brand Header: Logo STHM + Sekolah Tinggi Hukum Militer */}
      <div className="sidebar-header">
        <div className="sidebar-header-row">
          <Link href={getRoleHome(role)} onClick={onLinkClick} className="sidebar-brand-link">
            <img
              src="/img/logo_LKBH-removebg-preview.png"
              alt="Logo STHM"
              className="sidebar-logo"
            />
            <div className="sidebar-brand-text">
              <div className="sidebar-brand-title">LKBH STHM</div>
              <div className="sidebar-brand-sub">Sekolah Tinggi Hukum Militer</div>
            </div>
          </Link>
          {onLinkClick && (
            <button
              type="button"
              onClick={onLinkClick}
              aria-label="Tutup navigasi"
              className="sidebar-close-btn"
            >
              <X size={18} strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div className="sidebar-role-badge">{ROLE_LABELS[role] || role}</div>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Navigasi Utama" className="sidebar-nav">
        <div className="sidebar-section-label">Menu navigasi</div>
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== `/${(role || '').toLowerCase()}` &&
              item.href !== '/admin/dashboard' &&
              item.href !== '/sekretaris/dashboard' &&
              item.href !== '/bendahara/dashboard' &&
              item.href !== '/consultant/dashboard' &&
              item.href !== '/paralegal/dashboard' &&
              item.href !== '/pengawas/dashboard' &&
              item.href !== '/pembina/dashboard' &&
              item.href !== '/super-admin/dashboard' &&
              item.href !== '/customer/dashboard' &&
              pathname.startsWith(item.href));

          const badgeCount = Number(badges[item.href] || 0);

          return (
            <Link
              key={item.href + item.label}
              href={item.href}
              onClick={onLinkClick}
              className={`portal-nav-link${isActive ? ' is-active' : ''}`}
            >
              <span className="portal-nav-link-main">
                <item.icon size={18} strokeWidth={1.75} className="portal-nav-link-icon" />
                <span className="portal-nav-link-label">{item.label}</span>
              </span>
              {badgeCount > 0 && (
                <span
                  aria-label={`${badgeCount} tugas perlu tindakan`}
                  title={`${badgeCount} perlu tindakan aksi`}
                  className="portal-nav-badge"
                >
                  {badgeCount > 99 ? '99+' : badgeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Account Section */}
      <div className="sidebar-footer">
        <div className="sidebar-account-row">
          <div className="sidebar-account-info">
            <div className="sidebar-avatar">{initials}</div>
            <div className="sidebar-account-meta">
              <div className="sidebar-account-name">{userName}</div>
              <div className="sidebar-account-status">Sesi aktif</div>
            </div>
          </div>
          <NotificationBell />
        </div>

        <div className="sidebar-footer-actions">
          {role === 'CUSTOMER' && (
            <Link href="/customer/profil" onClick={onLinkClick} className="sidebar-profile-btn">
              <UserCircle size={16} strokeWidth={1.75} /> Profil &amp; keamanan akun
            </Link>
          )}
          <button type="button" onClick={handleLogout} className="sidebar-logout-btn">
            <LogOut size={16} strokeWidth={1.75} /> Keluar
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed/Sticky Left Sidebar */}
      <aside className="portal-sidebar">{renderSidebarBody(undefined)}</aside>

      {/* Mobile Compact Top Bar */}
      <header className="portal-mobile-bar">
        <button
          type="button"
          onClick={() => setMobileNav(true)}
          aria-label="Buka menu navigasi"
          className="mobile-menu-btn"
        >
          <Menu size={18} strokeWidth={1.75} />
        </button>
        <Link href={getRoleHome(role)} className="mobile-brand-link">
          <img
            src="/img/logo_LKBH-removebg-preview.png"
            alt="Logo STHM"
            className="mobile-brand-logo"
          />
          <div className="sidebar-brand-text">
            <div className="mobile-brand-title">LKBH STHM</div>
            <div className="mobile-brand-sub">Sekolah Tinggi Hukum Militer</div>
          </div>
        </Link>
        <div style={{ marginLeft: 'auto' }}>
          <NotificationBell />
        </div>
      </header>

      {/* Mobile Slide-Out Left Drawer */}
      {mobileNav && (
        <div
          className={`ui-modal-backdrop mobile-drawer-overlay${drawerClosing ? ' is-closing' : ''}`}
          onClick={closeMobileNav}
        >
          <aside
            className={`ui-drawer-panel mobile-drawer-aside${drawerClosing ? ' is-closing' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarBody(closeMobileNav)}
          </aside>
        </div>
      )}
    </>
  );
}
