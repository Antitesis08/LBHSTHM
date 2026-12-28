'use client';

import { useEffect, useState, useCallback } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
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

const VARIANT_META = {
  success: {
    title: 'Berhasil',
    accent: '#1F4E42',
    border: 'var(--status-success-border)',
    iconBg: '#ECFDF3',
    iconColor: '#166534',
    haloColor: 'rgba(22, 101, 52, 0.28)',
    titleColor: 'var(--txt-success)',
    btnBg: '#1F4E42',
    Icon: CheckCircle2,
  },
  info: {
    title: 'Informasi',
    accent: '#1E3A5F',
    border: 'var(--status-info-border)',
    iconBg: '#EFF6FF',
    iconColor: '#1E3A5F',
    haloColor: 'rgba(30, 58, 95, 0.26)',
    titleColor: 'var(--txt-info)',
    btnBg: '#1E3A5F',
    Icon: Info,
  },
  error: {
    title: 'Perhatian',
    accent: '#991B1B',
    border: 'var(--status-danger-border)',
    iconBg: '#FEF2F2',
    iconColor: '#991B1B',
    haloColor: 'rgba(153, 27, 27, 0.28)',
    titleColor: 'var(--txt-danger)',
    btnBg: '#991B1B',
    Icon: AlertCircle,
  },
};

export default function GlobalToast() {
  const prefersReducedMotion = useReducedMotion();
  const [queue, setQueue] = useState([]);

  const dismissCurrent = useCallback(() => {
    setQueue((prev) => prev.slice(1));
  }, []);

  useEffect(() => {
    const handler = (e) => {
      const detail = e.detail || {};
      const text = String(detail.text || '').trim();
      if (!text) return;

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const type =
        detail.type === 'error' || detail.type === 'info' || detail.type === 'success'
          ? detail.type
          : 'success';

      setQueue((prev) => {
        // Hindari duplikasi pesan identik yang sudah ada di antrean aktif
        if (prev.some((item) => item.text === text && item.type === type)) {
          return prev;
        }
        return [...prev.slice(-4), { id, text, type }];
      });
    };

    window.addEventListener('lbh:toast', handler);
    return () => window.removeEventListener('lbh:toast', handler);
  }, []);

  const current = queue[0] || null;

  useEffect(() => {
    if (!current) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        dismissCurrent();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current, dismissCurrent]);

  const meta = current ? VARIANT_META[current.type] || VARIANT_META.success : null;

  return (
    <AnimatePresence>
      {current && meta && (
        <motion.div
          key="lbh-center-popup-backdrop"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="lbh-popup-title"
          aria-describedby="lbh-popup-message"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) dismissCurrent();
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100000,
            background: 'rgba(15, 42, 36, 0.42)',
            backdropFilter: 'blur(2.5px)',
            WebkitBackdropFilter: 'blur(2.5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <motion.div
            key={current.id}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.92, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 6 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 440, damping: 30 }
            }
            style={{
              position: 'relative',
              width: 'min(100%, 400px)',
              background: 'var(--bg-subtle)',
              borderRadius: 18,
              border: `1.5px solid ${meta.border}`,
              borderTop: `4px solid ${meta.accent}`,
              boxShadow: '0 24px 60px rgba(15, 42, 36, 0.28)',
              padding: '28px 24px 22px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 12,
            }}
          >
            {/* Tombol Tutup Sudut Kanan Atas */}
            <button
              type="button"
              onClick={dismissCurrent}
              aria-label="Tutup notifikasi"
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                width: 30,
                height: 30,
                borderRadius: 8,
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-card)',
                color: 'var(--txt-muted)',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={15} />
            </button>

            {/* Ikon Semantik Besar dengan Animasi Halo Tipis Berulang */}
            <div style={{ position: 'relative', width: 64, height: 64, display: 'grid', placeItems: 'center', marginTop: 2 }}>
              {!prefersReducedMotion && (
                <motion.span
                  aria-hidden="true"
                  animate={{ scale: [1, 1.34, 1.34], opacity: [0.55, 0, 0] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    border: `2px solid ${meta.haloColor}`,
                    background: meta.haloColor,
                    pointerEvents: 'none',
                  }}
                />
              )}
              <motion.div
                animate={prefersReducedMotion ? undefined : { scale: [1, 1.06, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  position: 'relative',
                  zIndex: 1,
                  width: 60,
                  height: 60,
                  borderRadius: '50%',
                  background: meta.iconBg,
                  border: `1.5px solid ${meta.border}`,
                  color: meta.iconColor,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <meta.Icon size={30} strokeWidth={2.1} />
              </motion.div>
            </div>

            {/* Judul Singkat */}
            <h3
              id="lbh-popup-title"
              style={{
                margin: 0,
                fontSize: 'var(--fs-lg)',
                fontWeight: 700,
                color: meta.titleColor,
                lineHeight: 1.25,
              }}
            >
              {meta.title}
            </h3>

            {/* Pesan Inti */}
            <p
              id="lbh-popup-message"
              style={{
                margin: 0,
                fontSize: 'var(--fs-sm)',
                fontWeight: 500,
                color: 'var(--txt-secondary)',
                lineHeight: 1.6,
                maxWidth: 340,
                wordBreak: 'break-word',
              }}
            >
              {current.text}
            </p>

            {/* Tombol Tutup Utama */}
            <button
              type="button"
              onClick={dismissCurrent}
              autoFocus
              style={{
                marginTop: 8,
                width: '100%',
                minHeight: 40,
                padding: '9px 18px',
                borderRadius: 10,
                border: 'none',
                background: meta.btnBg,
                color: 'var(--txt-on-dark)',
                fontSize: 'var(--fs-sm)',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              Mengerti
              {queue.length > 1 && (
                <span style={{ fontSize: 'var(--fs-2xs)', opacity: 0.82 }}>
                  (1/{queue.length})
                </span>
              )}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
