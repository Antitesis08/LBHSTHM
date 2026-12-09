'use client';

import { useEffect, useRef } from 'react';
import { showToast } from './GlobalToast';

/**
 * Unified notification bridge:
 * All notifications are dispatched strictly to GlobalToast (bottom-right corner)
 * so no inline or top-of-page alert banners clutter cards.
 */
export default function InlineNotice({ notice, onClear, duration = 4500 }) {
  const lastKeyRef = useRef('');

  useEffect(() => {
    const text = typeof notice === 'string' ? notice : notice?.message || notice?.text || '';
    if (!text) {
      lastKeyRef.current = '';
      return;
    }
    const key = `${text}::${notice?.ts || ''}`;
    if (lastKeyRef.current === key) return;
    lastKeyRef.current = key;

    showToast(notice, 'success', duration);

    if (typeof onClear === 'function') {
      const t = setTimeout(() => onClear(), duration);
      return () => clearTimeout(t);
    }
  }, [notice, onClear, duration]);

  return null;
}
