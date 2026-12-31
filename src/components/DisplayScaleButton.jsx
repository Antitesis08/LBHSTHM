'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Settings, X, Check, RotateCcw, Type } from 'lucide-react';

const STORAGE_KEY = 'lbh_font_scale';

const SCALE_OPTIONS = [
  {
    id: 'sm',
    label: 'Kecil',
    short: 'A-',
    previewSize: 13,
    desc: 'Huruf lebih ringkas (10–24px) agar memuat lebih banyak baris data tanpa mengubah layout.',
  },
  {
    id: 'md',
    label: 'Sedang',
    short: 'A',
    badge: 'Standar',
    previewSize: 14,
    desc: 'Ukuran teks standar (11–27px) yang seimbang untuk penggunaan harian.',
  },
  {
    id: 'lg',
    label: 'Besar',
    short: 'A+',
    badge: 'Nyaman Dibaca',
    previewSize: 16,
    desc: 'Teks diperbesar (12.5–30px) agar lebih jelas dibaca, resolusi halaman tetap utuh.',
  },
];

function applyScaleToDom(scale) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (scale === 'sm' || scale === 'lg') {
    root.setAttribute('data-font-scale', scale);
  } else {
    root.removeAttribute('data-font-scale');
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lbh-font-scale-change', { detail: scale }));
  }
}

export default function DisplayScaleButton() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [scale, setScale] = useState('md');

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'sm' || saved === 'md' || saved === 'lg') {
        setScale(saved);
        applyScaleToDom(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  function handleSelect(nextScale) {
    setScale(nextScale);
    applyScaleToDom(nextScale);
    try {
      localStorage.setItem(STORAGE_KEY, nextScale);
    } catch {
      // ignore storage errors
    }
  }

  const activeOption = SCALE_OPTIONS.find((opt) => opt.id === scale) || SCALE_OPTIONS[1];

  if (!mounted) return null;

  return createPortal(
    <>
      <button
        type="button"
        className="display-scale-fab"
        onClick={() => setOpen(true)}
        aria-label="Pengaturan Ukuran Teks"
        title={`Pengaturan Ukuran Teks (${activeOption.label})`}
      >
        <Settings size={20} strokeWidth={2.1} aria-hidden="true" />
        {scale !== 'md' && (
          <span className="display-scale-fab-pill">{activeOption.short}</span>
        )}
      </button>

      {open && (
        <div
          className="ui-modal-backdrop ui-scale-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="display-scale-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1250,
            background: 'rgba(15, 42, 36, 0.54)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className="ui-modal-card ui-scale-modal-card"
            style={{
              width: 'min(100%, 480px)',
              maxHeight: 'calc(100dvh - 24px)',
              background: 'var(--bg-subtle)',
              border: '1px solid #C8C0AE',
              borderRadius: 16,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 24px 60px rgba(15, 42, 36, 0.28)',
              fontFamily: "'Poppins', sans-serif",
            }}
          >
            {/* Header */}
            <div
              style={{
                flexShrink: 0,
                background: '#1F4E42',
                color: 'var(--txt-on-dark)',
                padding: '16px 18px',
                borderBottom: '2px solid var(--brand-gold)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <span
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: 'rgba(242, 238, 227, 0.14)',
                    border: '1px solid rgba(216, 194, 138, 0.45)',
                    color: 'var(--txt-on-dark)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Type size={19} />
                </span>
                <div>
                  <h2 id="display-scale-title" style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>
                    Pengaturan Ukuran Teks
                  </h2>
                  <p style={{ margin: '2px 0 0', fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark)', opacity: 0.85 }}>
                    Ubah ukuran huruf di semua halaman tanpa mengubah resolusi layar.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup pengaturan"
                className="ui-modal-close-btn"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 8,
                  border: '1px solid rgba(242, 238, 227, 0.25)',
                  background: 'rgba(255, 255, 255, 0.1)',
                  color: 'var(--txt-on-dark)',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div
              style={{
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                WebkitOverflowScrolling: 'touch',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {SCALE_OPTIONS.map((opt) => {
                  const isActive = scale === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelect(opt.id)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '13px 15px',
                        borderRadius: 12,
                        border: isActive ? '2px solid var(--brand-primary)' : '1px solid #D5CEC0',
                        background: isActive ? 'var(--bg-selected)' : 'var(--bg-card)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                        transition: 'border-color 140ms ease, background-color 140ms ease',
                      }}
                    >
                      <span
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 10,
                          background: isActive ? 'var(--brand-primary)' : 'var(--bg-subtle)',
                          color: isActive ? 'var(--txt-on-dark)' : 'var(--txt-primary)',
                          border: isActive ? '1px solid var(--brand-primary)' : '1px solid #DDD6C8',
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 800,
                          fontSize: opt.id === 'sm' ? 13 : opt.id === 'lg' ? 19 : 16,
                          flexShrink: 0,
                        }}
                      >
                        {opt.short}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 2 }}>
                          <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                            {opt.label}
                          </span>
                          {opt.badge && (
                            <span
                              style={{
                                fontSize: 'var(--fs-2xs)',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 999,
                                whiteSpace: 'nowrap',
                                background: isActive ? '#1F4E42' : '#F3EFE4',
                                color: isActive ? 'var(--txt-on-dark)' : '#4B5B53',
                                border: isActive ? 'none' : '1px solid #DCD4C4',
                              }}
                            >
                              {opt.badge}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.45 }}>
                          {opt.desc}
                        </div>
                      </div>
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 999,
                          background: isActive ? 'var(--brand-primary)' : 'transparent',
                          border: isActive ? '1px solid var(--brand-primary)' : '1.5px solid #C8C0AE',
                          color: 'var(--txt-on-dark)',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {isActive && <Check size={14} strokeWidth={2.8} />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Live Preview Box */}
              <div
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid #DDD6C8',
                  borderLeft: '3.5px solid var(--brand-primary)',
                  borderRadius: 10,
                  padding: '12px 14px',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--txt-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                  Pratinjau Teks ({activeOption.label})
                </div>
                <div style={{ fontSize: activeOption.previewSize, color: 'var(--txt-primary)', lineHeight: 1.55, fontWeight: 500 }}>
                  LKBH STHM memberikan pelayanan bantuan hukum pro bono secara profesional, transparan, dan akuntabel.
                </div>
              </div>
            </div>

            {/* Footer */}
            <div
              style={{
                flexShrink: 0,
                padding: '12px 18px',
                borderTop: '1px solid #E5DFD2',
                background: '#F5F1E7',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                onClick={() => handleSelect('md')}
                disabled={scale === 'md'}
                className="btn-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  minHeight: 44,
                  padding: '8px 14px',
                  fontSize: 'var(--fs-xs)',
                  opacity: scale === 'md' ? 0.5 : 1,
                  cursor: scale === 'md' ? 'default' : 'pointer',
                }}
              >
                <RotateCcw size={13.5} />
                Reset Standar
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn-primary"
                style={{ minHeight: 44, padding: '8px 20px', fontSize: 'var(--fs-sm)', background: '#1F4E42', borderColor: '#1F4E42' }}
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
