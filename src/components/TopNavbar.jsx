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
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Brand Header: Logo STHM + Sekolah Tinggi Hukum Militer */}
      <div
        style={{
          padding: '20px 18px 16px',
          borderBottom: '1px solid #e2e8f0',
          background: 'linear-gradient(180deg, #22352b 0%, #2b4235 100%)',
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Link
            href={getRoleHome(role)}
            onClick={onLinkClick}
            style={{ display: 'flex', alignItems: 'center', gap: 11, textDecoration: 'none', color: 'inherit', minWidth: 0 }}
          >
            <img
              src="/img/logo_LKBH-removebg-preview.png"
              alt="Logo STHM"
              style={{
                width: 48,
                height: 48,
                objectFit: 'contain',
                flexShrink: 0,
                background: 'rgba(255,255,255,0.94)',
                borderRadius: 10,
                padding: 3,
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: '0.03em', lineHeight: 1.15 }}>
                LBH STHM
              </div>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#d8e3d6', lineHeight: 1.3, marginTop: 2 }}>
                Sekolah Tinggi Hukum Militer
              </div>
            </div>
          </Link>
          {onLinkClick && (
            <button
              type="button"
              onClick={onLinkClick}
              aria-label="Tutup navigasi"
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: 'none',
                borderRadius: 8,
                width: 32,
                height: 32,
                display: 'grid',
                placeItems: 'center',
                color: '#fff',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div
          style={{
            marginTop: 12,
            padding: '5px 10px',
            borderRadius: 6,
            background: 'rgba(255,255,255,0.12)',
            fontSize: 10.5,
            fontWeight: 700,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            color: '#f0fdf4',
            display: 'inline-block',
          }}
        >
          {ROLE_LABELS[role] || role}
        </div>
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Navigasi Utama"
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '14px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <div
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: '#94a3b8',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            padding: '4px 10px 6px',
          }}
        >
          Menu Navigasi
        </div>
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
              className="portal-nav-link"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '11px 14px',
                borderRadius: 8,
                fontSize: 14.5,
                fontWeight: isActive ? 700 : 500,
                color: isActive ? '#14532d' : '#334155',
                background: isActive ? '#ecfdf5' : 'transparent',
                borderLeft: isActive ? '3px solid #16a34a' : '3px solid transparent',
                textDecoration: 'none',
                transition: 'background 0.15s ease, color 0.15s ease',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <item.icon size={18} style={{ flexShrink: 0, color: isActive ? '#16a34a' : '#64748b' }} />
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.label}
                </span>
              </span>
              {badgeCount > 0 && (
                <span
                  aria-label="Ada aksi perlu dilakukan"
                  title="Perlu tindakan aksi"
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: '#dc2626',
                    flexShrink: 0,
                  }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Account Section */}
      <div
        style={{
          borderTop: '1px solid #e2e8f0',
          padding: '12px 14px 16px',
          background: '#f8fafc',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: '#22352b',
                color: '#ffffff',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700,
                fontSize: 12,
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: '#0f172a',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {userName}
              </div>
              <div style={{ fontSize: 10.5, color: '#64748b' }}>Aktif</div>
            </div>
          </div>
          <NotificationBell />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {role === 'CUSTOMER' && (
            <Link
              href="/customer/profil"
              onClick={onLinkClick}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '7px 10px',
                borderRadius: 7,
                border: '1px solid #cbd5e1',
                background: '#fff',
                color: '#334155',
                fontSize: 12,
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <UserCircle size={15} /> Profil & Keamanan Akun
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              width: '100%',
              padding: '8px 10px',
              borderRadius: 7,
              border: '1px solid #fecaca',
              background: '#fef2f2',
              color: '#dc2626',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <LogOut size={14} /> Keluar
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
          style={{
            display: 'grid',
            placeItems: 'center',
            width: 38,
            height: 38,
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            background: '#fff',
            color: '#0f172a',
            cursor: 'pointer',
          }}
        >
          <Menu size={20} />
        </button>
        <Link
          href={getRoleHome(role)}
          style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', color: '#0f172a', minWidth: 0 }}
        >
          <img
            src="/img/logo_LKBH-removebg-preview.png"
            alt="Logo STHM"
            style={{ width: 34, height: 34, objectFit: 'contain', flexShrink: 0 }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 800, lineHeight: 1.15 }}>LBH STHM</div>
            <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Sekolah Tinggi Hukum Militer</div>
          </div>
        </Link>
        <div style={{ marginLeft: 'auto' }}>
          <NotificationBell />
        </div>
      </header>

      {/* Mobile Slide-Out Left Drawer */}
      {mobileNav && (
        <div
          className={`ui-modal-backdrop${drawerClosing ? ' is-closing' : ''}`}
          onClick={closeMobileNav}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            zIndex: 900,
          }}
        >
          <aside
            className={`ui-drawer-panel${drawerClosing ? ' is-closing' : ''}`}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              bottom: 0,
              width: 280,
              maxWidth: '85vw',
              background: '#ffffff',
              boxShadow: '8px 0 30px rgba(0,0,0,0.2)',
            }}
          >
            {renderSidebarBody(closeMobileNav)}
          </aside>
        </div>
      )}
    </>
  );
}
