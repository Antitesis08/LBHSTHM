'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export function showToast(input, fallbackType = 'success', duration = 4500) {
  if (typeof window === 'undefined') return;
  const text = typeof input === 'string' ? input : input?.message || input?.text || '';
  if (!text) return;

  const inferredType =
    typeof input === 'string'
      ? text.toLowerCase().startsWith('gagal') || text.toLowerCase().includes('error')
        ? 'error'
        : fallbackType
      : input?.type || fallbackType;

  window.dispatchEvent(
    new CustomEvent('lbh:toast', {
      detail: { text, type: inferredType, duration },
    })
  );
}

export default function GlobalToast() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handler = (e) => {
      const detail = e.detail || {};
      const text = (detail.text || '').trim();
      if (!text) return;

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const type = detail.type || 'success';
      const duration = detail.duration || 4500;

      setToasts((prev) => {
        // Avoid spamming identical consecutive toasts
        if (prev.length > 0 && prev[prev.length - 1].text === text) {
          return prev;
        }
        return [...prev.slice(-3), { id, text, type }];
      });

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    };

    window.addEventListener('lbh:toast', handler);
    return () => window.removeEventListener('lbh:toast', handler);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 10050,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        maxWidth: 420,
        width: 'calc(100vw - 48px)',
        pointerEvents: 'none',
      }}
    >
      {toasts.map((t) => {
        const palette =
          t.type === 'error'
            ? { bg: '#7f1d1d', border: '#ef4444', Icon: AlertCircle }
            : t.type === 'info'
              ? { bg: '#1e3a8a', border: '#1F4E42', Icon: Info }
              : { bg: '#14532d', border: '#22c55e', Icon: CheckCircle2 };
        const { Icon } = palette;

        return (
          <div
            key={t.id}
            role="status"
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '12px 16px',
              borderRadius: 10,
              background: palette.bg,
              color: 'var(--txt-on-dark)',
              borderLeft: `4px solid ${palette.border}`,
              boxShadow: '0 10px 28px rgba(15, 23, 42, 0.25)',
              fontSize: 'var(--fs-sm)',
              fontWeight: 500,
              lineHeight: 1.45,
            }}
          >
            <Icon size={17} style={{ flexShrink: 0, marginTop: 1 }} />
            <span style={{ flex: 1 }}>{t.text}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              aria-label="Tutup notifikasi"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--txt-on-dark-muted)',
                cursor: 'pointer',
                padding: 0,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
