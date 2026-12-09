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
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 10,
        marginBottom: 16,
        padding: '10px 14px',
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 10,
      }}
    >
      <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, fontSize: 12.5 }}>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <span key={`${item.label}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {idx > 0 && <ChevronRight size={14} color="#94a3b8" />}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    color: '#475569',
                    textDecoration: 'none',
                    fontWeight: 500,
                  }}
                >
                  {idx === 0 && <Home size={13} color="#64748b" />}
                  {item.label}
                </Link>
              ) : (
                <span style={{ color: '#0f172a', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  {idx === 0 && <Home size={13} color="#16a34a" />}
                  {item.label}
                </span>
              )}
            </span>
          );
        })}
      </nav>

      {(backHref || items.length > 1) && (
        <button
          type="button"
          onClick={handleBack}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            borderRadius: 7,
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            color: '#0f172a',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={14} /> {backLabel}
        </button>
      )}
    </div>
  );
}
