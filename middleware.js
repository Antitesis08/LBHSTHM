import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { ADVOCATE_ROLES } from './lib/roles';

const secret = new TextEncoder().encode(process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || 'development-only-change-me');
const cookieName = 'lbh_session';

/**
 * Middleware that protects top-level route namespaces based on user role.
 * SUPER_ADMIN is strictly scoped to user management (/super-admin, /admin/users, /admin/konsultan).
 */
export async function middleware(request) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/login') ||
    pathname.startsWith('/unauthorized') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(cookieName)?.value;
  let user = null;

  if (token) {
    try {
      const { payload } = await jwtVerify(token, secret);
      user = { role: payload.role };
    } catch {
      user = null;
    }
  }

  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const { role } = user;

  if (pathname.startsWith('/super-admin')) {
    if (role !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/pembina')) {
    if (role !== 'PEMBINA') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/customer')) {
    if (role !== 'CUSTOMER') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/consultant')) {
    if (![...ADVOCATE_ROLES, 'KEPALA_LKBH'].includes(role)) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/admin/users') || pathname.startsWith('/admin/konsultan/tambah')) {
    if (role !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/admin/konsultan')) {
    if (!['SUPER_ADMIN', 'KEPALA_LKBH'].includes(role)) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/admin')) {
    if (role !== 'KEPALA_LKBH') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/sekretaris')) {
    if (role !== 'SEKRETARIS') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/bendahara')) {
    if (!['BENDAHARA', 'KEPALA_LKBH', 'PEMBINA'].includes(role)) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/paralegal')) {
    if (!['PARALEGAL', 'DIVISI_KLINIK_HUKUM', 'KEPALA_LKBH'].includes(role)) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/jadwal-gelar-kasus')) {
    if (['CUSTOMER', 'SUPER_ADMIN'].includes(role)) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/penasihat')) {
    if (role !== 'PENASIHAT') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/pengawas')) {
    if (!['PENGAWAS', 'PENASIHAT'].includes(role)) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/arsip-dossier')) {
    if (!['SEKRETARIS', 'KEPALA_LKBH', 'PENGAWAS', 'PEMBINA', 'PENASIHAT'].includes(role)) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  } else if (pathname.startsWith('/masukan-penasihat')) {
    if (['CUSTOMER', 'PEMBINA'].includes(role)) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/super-admin/:path*',
    '/pembina/:path*',
    '/customer/:path*',
    '/consultant/:path*',
    '/admin/:path*',
    '/sekretaris/:path*',
    '/bendahara/:path*',
    '/paralegal/:path*',
    '/jadwal-gelar-kasus/:path*',
    '/penasihat/:path*',
    '/pengawas/:path*',
    '/arsip-dossier/:path*',
    '/masukan-penasihat/:path*',
  ],
};
