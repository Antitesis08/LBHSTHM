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
  Wallet,
} from 'lucide-react';
import { ROLE_LABELS, getRoleHome, isAdvocateRole } from '../../lib/roles';
import NotificationBell from './NotificationBell';
import RoleUserGuideButton from './RoleUserGuideButton';

const cachedBadgesByRole = new Map();

function getNavGroups(role) {
  if (role === 'CUSTOMER') {
    return [
      {
        title: 'Layanan Saya',
        items: [
          { label: 'Kasus Saya', href: '/customer/dashboard', icon: ClipboardList },
          { label: 'Ajukan Bantuan', href: '/customer/pengajuan', icon: FileText },
          { label: 'Rating Kepuasan', href: '/customer/rating', icon: FileCheck },
        ],
      },
    ];
  }
  if (role === 'DIVISI_KLINIK_HUKUM') {
    return [
      {
        title: 'Utama',
        items: [
          { label: 'Dashboard Klinik', href: '/klinik-hukum/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        title: 'Operasional',
        items: [
          { label: 'Praktikan', href: '/klinik-hukum/praktikan', icon: Users },
          { label: 'Anonimisasi & LPPM', href: '/klinik-hukum/lppm', icon: FileCheck },
        ],
      },
      {
        title: 'Koordinasi',
        items: [
          { label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays },
          { label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText },
        ],
      },
    ];
  }
  if (isAdvocateRole(role)) {
    return [
      {
        title: 'Utama',
        items: [
          { label: 'Dashboard Petugas', href: '/consultant/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        title: 'Operasional',
        items: [
          { label: 'Kasus Ditugaskan', href: '/consultant/kasus', icon: ClipboardList },
          { label: 'Pembiayaan Perkara', href: '/consultant/pembiayaan', icon: Wallet },
        ],
      },
      {
        title: 'Koordinasi',
        items: [
          { label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays },
          { label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText },
        ],
      },
      {
        title: 'Akun',
        items: [
          { label: 'Profil Petugas', href: '/consultant/profil', icon: UserCircle },
        ],
      },
    ];
  }
  if (role === 'SEKRETARIS') {
    return [
      {
        title: 'Utama',
        items: [
          { label: 'Buku Induk Registrasi', href: '/sekretaris/dashboard', icon: ClipboardList },
        ],
      },
      {
        title: 'Operasional',
        items: [
          { label: 'Validasi Berkas', href: '/sekretaris/gelar-kasus', icon: FileText },
          { label: 'Jadwalkan Gelar Kasus', href: '/sekretaris/jadwalkan-gelar-kasus', icon: CalendarDays },
          { label: 'Surat Perintah (SPRIN)', href: '/surat-perintah', icon: FileCheck },
          { label: 'Verifikasi & Dossier', href: '/sekretaris/dossier', icon: LayoutDashboard },
        ],
      },
      {
        title: 'Koordinasi',
        items: [
          { label: 'Gelar Kasus & LO', href: '/jadwal-gelar-kasus', icon: CalendarDays },
          { label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText },
        ],
      },
      {
        title: 'Arsip & Data',
        items: [
          { label: 'Arsip Dossier', href: '/arsip-dossier', icon: Archive },
          { label: 'Format Dokumen', href: '/dokumen-template', icon: FileText },
          { label: 'Rating Klien', href: '/rating-klien', icon: FileCheck },
        ],
      },
    ];
  }
  if (role === 'BENDAHARA') {
    return [
      {
        title: 'Utama',
        items: [
          { label: 'Ikhtisar Keuangan', href: '/bendahara/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        title: 'Operasional',
        items: [
          { label: 'Pembiayaan Perkara', href: '/bendahara/anggaran', icon: ClipboardList },
          { label: 'Buku Kas & Neraca', href: '/bendahara/neraca', icon: FileText },
        ],
      },
      {
        title: 'Koordinasi',
        items: [
          { label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays },
          { label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText },
        ],
      },
    ];
  }
  if (role === 'PARALEGAL') {
    return [
      {
        title: 'Operasional',
        items: [
          { label: 'Kasus Asistensi', href: '/paralegal/dashboard', icon: ClipboardList },
          { label: 'Observasi Kasus', href: '/paralegal/observasi', icon: FileText },
        ],
      },
      {
        title: 'Koordinasi',
        items: [
          { label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays },
          { label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText },
        ],
      },
    ];
  }
  if (role === 'PENGAWAS') {
    return [
      {
        title: 'Utama',
        items: [
          { label: 'Audit Pengawasan', href: '/pengawas/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        title: 'Operasional',
        items: [
          { label: 'Kirim Laporan', href: '/pengawas/laporan', icon: FileText },
          { label: 'Kepatuhan SOP', href: '/pengawas/kepatuhan', icon: ClipboardList },
        ],
      },
      {
        title: 'Koordinasi',
        items: [
          { label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays },
          { label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText },
        ],
      },
      {
        title: 'Arsip & Data',
        items: [
          { label: 'Arsip Dossier', href: '/arsip-dossier', icon: Archive },
          { label: 'Data LPPM STHM', href: '/pengawas/lppm', icon: Users },
          { label: 'Rating Klien', href: '/rating-klien', icon: FileCheck },
        ],
      },
    ];
  }
  if (role === 'PEMBINA') {
    return [
      {
        title: 'Utama',
        items: [
          { label: 'Dashboard Pembina', href: '/pembina/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        title: 'Pengawasan & Laporan',
        items: [
          { label: 'Laporan Pengawas', href: '/pembina/laporan', icon: FileText },
          { label: 'Keuangan LKBH', href: '/bendahara/dashboard', icon: ClipboardList },
          { label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays },
        ],
      },
      {
        title: 'Arsip & Data',
        items: [
          { label: 'Arsip Dossier', href: '/arsip-dossier', icon: Archive },
          { label: 'Rating Klien', href: '/rating-klien', icon: FileCheck },
        ],
      },
    ];
  }
  if (role === 'PENASIHAT') {
    return [
      {
        title: 'Operasional',
        items: [
          { label: 'Masukan & Nasihat', href: '/penasihat/dashboard', icon: FileText },
        ],
      },
      {
        title: 'Pengawasan',
        items: [
          { label: 'Audit Pengawasan', href: '/pengawas/dashboard', icon: LayoutDashboard },
          { label: 'Kepatuhan SOP', href: '/pengawas/kepatuhan', icon: ClipboardList },
          { label: 'Jadwal Gelar Kasus', href: '/jadwal-gelar-kasus', icon: CalendarDays },
        ],
      },
      {
        title: 'Arsip & Data',
        items: [
          { label: 'Arsip Dossier', href: '/arsip-dossier', icon: Archive },
          { label: 'Data LPPM STHM', href: '/pengawas/lppm', icon: Users },
          { label: 'Rating Klien', href: '/rating-klien', icon: FileCheck },
        ],
      },
    ];
  }
  if (role === 'KEPALA_LKBH') {
    return [
      {
        title: 'Utama',
        items: [
          { label: 'Dashboard Kepala', href: '/admin/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        title: 'Operasional',
        items: [
          { label: 'Manajemen Perkara', href: '/admin/kasus', icon: ClipboardList },
          { label: 'Daftar Petugas', href: '/admin/konsultan', icon: Users },
          { label: 'Gelar Kasus (BAGK)', href: '/admin/gelar-kasus', icon: FileCheck },
          { label: 'Surat Perintah (SPRIN)', href: '/surat-perintah', icon: FileCheck },
        ],
      },
      {
        title: 'Koordinasi',
        items: [
          { label: 'Gelar Kasus & LO', href: '/jadwal-gelar-kasus', icon: CalendarDays },
          { label: 'Saran Penasihat', href: '/admin/saran-penasihat', icon: FileText },
          { label: 'Laporan Pengawas', href: '/admin/laporan-pengawas', icon: FileText },
        ],
      },
      {
        title: 'Arsip & Data',
        items: [
          { label: 'Arsip Dossier', href: '/arsip-dossier', icon: Archive },
          { label: 'Rating Klien', href: '/rating-klien', icon: FileCheck },
          { label: 'Keuangan LKBH', href: '/bendahara/dashboard', icon: LayoutDashboard },
        ],
      },
    ];
  }
  if (role === 'SUPER_ADMIN') {
    return [
      {
        title: 'Utama',
        items: [
          { label: 'Dashboard TIM IT', href: '/super-admin/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        title: 'Administrasi',
        items: [
          { label: 'Manajemen User', href: '/admin/users', icon: Users },
          { label: 'Konten Landing Page', href: '/super-admin/landing-page', icon: LayoutDashboard },
          { label: 'Backup & Restore', href: '/super-admin/backup', icon: FileText },
        ],
      },
      {
        title: 'Koordinasi & Data',
        items: [
          { label: 'Format Dokumen', href: '/dokumen-template', icon: FileText },
          { label: 'Masukan Penasihat', href: '/masukan-penasihat', icon: FileText },
          { label: 'Rating Klien', href: '/rating-klien', icon: FileCheck },
        ],
      },
    ];
  }
  return [];
}

export default function TopNavbar({ role, userName }) {
  const [mobileNav, setMobileNav] = useState(false);
  const [drawerClosing, setDrawerClosing] = useState(false);
  const [badges, setBadges] = useState(() => cachedBadgesByRole.get(role) || {});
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
          cachedBadgesByRole.set(role, data.badges);
          setBadges(data.badges);
        }
      } catch {
        // ignore transient network errors
      }
    };

    fetchBadges();
    const handleRefresh = () => fetchBadges();
    window.addEventListener('lbh:refresh-badges', handleRefresh);
    const intervalId = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchBadges();
    }, 60000);
    const onVisibility = () => {
      if (!document.hidden) fetchBadges();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      window.removeEventListener('lbh:refresh-badges', handleRefresh);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(intervalId);
    };
  }, [pathname, role]);

  const closeMobileNav = () => {
    setDrawerClosing(true);
    setTimeout(() => {
      setMobileNav(false);
      setDrawerClosing(false);
    }, 180);
  };

  const handleLogout = async () => {
    cachedBadgesByRole.clear();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('lbh:clear-nav-cache'));
    }
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } finally {
      window.location.replace('/login');
    }
  };

  const navGroups = getNavGroups(role);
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

      {/* Grouped Navigation Links */}
      <nav aria-label="Navigasi Utama" className="sidebar-nav">
        {navGroups.map((group) => (
          <div key={group.title} className="sidebar-nav-group">
            <div className="sidebar-group-label">{group.title}</div>
            {group.items.map((item) => {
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
                  item.href !== '/klinik-hukum/dashboard' &&
                  pathname.startsWith(item.href));

              const badgeCount = Number(badges[item.href] || 0);

              return (
                <Link
                  key={item.href + item.label}
                  href={item.href}
                  title={item.label}
                  onClick={onLinkClick}
                  className={`portal-nav-link${isActive ? ' is-active' : ''}`}
                >
                  <span className="portal-nav-link-main">
                    <item.icon size={17} strokeWidth={1.8} className="portal-nav-link-icon" />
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
          </div>
        ))}
      </nav>

      {/* Bottom Account Section */}
      <div className="sidebar-footer">
        <div className="sidebar-account-row">
          <div className="sidebar-account-info">
            <div className="sidebar-avatar">{initials}</div>
            <div className="sidebar-account-meta">
              <div className="sidebar-account-name" title={userName}>{userName}</div>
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
        <div className="mobile-bar-actions">
          <RoleUserGuideButton role={role} variant="mobile-bar" />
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
