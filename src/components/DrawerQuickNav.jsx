'use client';

import { useEffect } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';

/**
 * DrawerQuickNav — Floating Vertical Pill yang menempel di tengah pinggir kiri
 * Slide-Over Drawer (.ui-case-drawer-backdrop) untuk berpindah cepat antar kasus / pemohon
 * tanpa menutup Drawer. Mendukung shortcut keyboard Panah Kiri / Panah Kanan.
 */
export default function DrawerQuickNav({
  items = [],
  currentIndex = -1,
  onSelectIndex,
  getItemLabel = (item) => item?.code || item?.title || 'Perkara',
  disabled = false,
}) {
  const total = items.length;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < total - 1;

  useEffect(() => {
    if (total <= 1 || currentIndex < 0 || disabled) return undefined;

    const handleKeyDown = (e) => {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable
      ) {
        return;
      }
      if ((e.key === 'ArrowUp' || e.key === 'ArrowLeft') && hasPrev) {
        e.preventDefault();
        onSelectIndex?.(currentIndex - 1);
      } else if ((e.key === 'ArrowDown' || e.key === 'ArrowRight') && hasNext) {
        e.preventDefault();
        onSelectIndex?.(currentIndex + 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [total, currentIndex, hasPrev, hasNext, disabled, onSelectIndex]);

  if (total <= 1 || currentIndex < 0) return null;

  const prevLabel = hasPrev ? `Sebelumnya (↑): ${getItemLabel(items[currentIndex - 1])}` : 'Sudah di item pertama';
  const nextLabel = hasNext ? `Berikutnya (↓): ${getItemLabel(items[currentIndex + 1])}` : 'Sudah di item terakhir';

  return (
    <div
      className="ui-drawer-quicknav"
      role="navigation"
      aria-label="Navigasi cepat antar perkara"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="ui-drawer-quicknav-btn"
        disabled={disabled || !hasPrev}
        onClick={() => hasPrev && onSelectIndex?.(currentIndex - 1)}
        title={prevLabel}
        aria-label={prevLabel}
      >
        <ChevronUp size={18} strokeWidth={2.2} />
      </button>

      <div className="ui-drawer-quicknav-count" title={`Item ${currentIndex + 1} dari ${total}`}>
        <span className="ui-drawer-quicknav-cur">{currentIndex + 1}</span>
        <span className="ui-drawer-quicknav-sep">-</span>
        <span className="ui-drawer-quicknav-tot">{total}</span>
      </div>

      <button
        type="button"
        className="ui-drawer-quicknav-btn"
        disabled={disabled || !hasNext}
        onClick={() => hasNext && onSelectIndex?.(currentIndex + 1)}
        title={nextLabel}
        aria-label={nextLabel}
      >
        <ChevronDown size={18} strokeWidth={2.2} />
      </button>
    </div>
  );
}
