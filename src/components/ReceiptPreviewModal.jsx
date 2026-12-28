'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Download, FileText, Image as ImageIcon, ExternalLink } from 'lucide-react';

function isPdfReceipt(url = '', fileName = '', mimeType = '') {
  const mime = String(mimeType || '').toLowerCase();
  const cleanUrl = String(url || '').toLowerCase().split('?')[0];
  const cleanName = String(fileName || '').toLowerCase();
  return mime.includes('pdf') || cleanUrl.endsWith('.pdf') || cleanName.endsWith('.pdf');
}

export default function ReceiptPreviewModal({
  open,
  onClose,
  title = 'Pratinjau Bukti Kuitansi',
  fileUrl = '',
  fileName = '',
  mimeType = '',
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !fileUrl || typeof document === 'undefined') return null;

  const isPdf = isPdfReceipt(fileUrl, fileName, mimeType);
  const displayName = fileName || fileUrl.split('/').pop() || 'kuitansi';

  return createPortal(
    <div
      className="ui-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: 'rgba(15, 23, 42, 0.7)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="ui-modal-card"
        style={{
          background: 'var(--bg-card)',
          borderRadius: 16,
          width: 'min(100%, 880px)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 64px rgba(15, 23, 42, 0.32)',
          border: '1px solid var(--border-strong)',
        }}
      >
        <div
          style={{
            padding: '16px 20px',
            background: 'var(--brand-primary)',
            color: 'var(--txt-on-dark)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            {isPdf ? <FileText size={20} color="#fde047" /> : <ImageIcon size={20} color="#fde047" />}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{title}</div>
              <div
                style={{
                  fontSize: 12.5,
                  color: 'var(--txt-on-dark-muted)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {displayName}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 12px',
                borderRadius: 8,
                background: 'rgba(255,255,255,0.14)',
                color: 'var(--txt-on-dark)',
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <ExternalLink size={15} /> Buka Tab Baru
            </a>
            <a
              href={fileUrl}
              download={displayName}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 12px',
                borderRadius: 8,
                background: '#eab308',
                color: 'var(--txt-primary)',
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              <Download size={15} /> Unduh
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: 'rgba(255,255,255,0.14)',
                color: 'var(--txt-on-dark)',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div
          style={{
            flex: 1,
            overflow: 'auto',
            background: 'var(--bg-subtle)',
            padding: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 360,
          }}
        >
          {isPdf ? (
            <iframe
              src={fileUrl}
              title={displayName}
              style={{
                width: '100%',
                height: '68vh',
                border: '1px solid var(--border-strong)',
                borderRadius: 10,
                background: 'var(--bg-card)',
              }}
            />
          ) : (
            <img
              src={fileUrl}
              alt={displayName}
              style={{
                maxWidth: '100%',
                maxHeight: '72vh',
                objectFit: 'contain',
                borderRadius: 10,
                boxShadow: '0 8px 28px rgba(15, 23, 42, 0.14)',
                background: 'var(--bg-card)',
              }}
            />
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
