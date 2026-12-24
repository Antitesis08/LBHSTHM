'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronRight, Home } from 'lucide-react';

/**
 * Reusable Hierarchical Navigation Header:
 * - Breadcrumbs trail (Level 1 -> Level 2 -> Level 3)
 * - Clear "Kembali" (Back) button
 */
export default function PageBreadcrumbs({ items = [], backHref = '', backLabel = 'Kembali' }) {
  const router = useRouter();

  const handleBack = () => {
    if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  };

  return (
    <div className="portal-breadcrumb-bar">
      <nav aria-label="Breadcrumb" className="portal-breadcrumb-nav">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <span key={`${item.label}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {idx > 0 && <ChevronRight size={14} strokeWidth={1.75} color="var(--muted)" />}
              {item.href && !isLast ? (
                <Link href={item.href} className="portal-breadcrumb-link">
                  {idx === 0 && <Home size={14} strokeWidth={1.75} />}
                  {item.label}
                </Link>
              ) : (
                <span className="portal-breadcrumb-current">
                  {idx === 0 && <Home size={14} strokeWidth={1.75} color="var(--olive)" />}
                  {item.label}
                </span>
              )}
            </span>
          );
        })}
      </nav>

      {(backHref || items.length > 1) && (
        <button type="button" onClick={handleBack} className="portal-back-btn">
          <ArrowLeft size={14} strokeWidth={1.75} /> {backLabel}
        </button>
      )}
    </div>
  );
}
