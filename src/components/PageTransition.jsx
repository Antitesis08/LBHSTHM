'use client';

import { usePathname } from 'next/navigation';

export default function PageTransition({ children }) {
  const pathname = usePathname();

  return (
    <div key={pathname} className="portal-page-enter">
      {children}
    </div>
  );
}
