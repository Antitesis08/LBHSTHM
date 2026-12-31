'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Download, ExternalLink, X, FileText, Loader2, AlertCircle } from 'lucide-react';
import SafePdfIframe from './SafePdfIframe';

function normalizeDirectUrl(url) {
  if (!url) return '';
  if (url.startsWith('/') || url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  if (url.startsWith('uploads/')) {
    return `/${url}`;
  }
  return '';
}

function isImageFile(name, url) {
  const target = `${name || ''} ${url || ''}`.toLowerCase();
  return /\.(png|jpe?g|webp|gif)(\?|$|\s)/.test(target);
}

function isNonPreviewableFile(name, url) {
  const target = `${name || ''} ${url || ''}`.toLowerCase();
  return /\.(docx?|xlsx?|pptx?|zip|rar|7z)(\?|$|\s)/.test(target);
}

export default function FilePreviewModal({ open, onClose, fileUrl, docId, fileName = 'Dokumen.pdf' }) {
  const [resolvedUrl, setResolvedUrl] = useState('');
  const [resolvedName, setResolvedName] = useState(fileName);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [closing, setClosing] = useState(false);

  const handleClose = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      onClose?.();
    }, 170);
  };

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setError('');
    setResolvedName(fileName || 'Dokumen.pdf');

    const direct = normalizeDirectUrl(fileUrl);
    if (direct) {
      setResolvedUrl(direct);
      setLoading(false);
    } else if (docId) {
      setLoading(true);
      setResolvedUrl('');
      fetch(`/api/documents/${docId}/download`)
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Gagal memuat pratinjau dokumen.');
          if (!cancelled) {
            setResolvedUrl(data.url);
            if (data.fileName) setResolvedName(data.fileName);
          }
        })
        .catch((err) => {
          if (!cancelled) setError(err.message || 'Gagal memuat pratinjau dokumen.');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      setResolvedUrl('');
      setError('Tautan dokumen tidak tersedia.');
    }

    return () => {
      cancelled = true;
    };
  }, [open, fileUrl, docId, fileName]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const isBlob = resolvedUrl.startsWith('blob:');
  const showAsImage = resolvedUrl && !isBlob && isImageFile(resolvedName, resolvedUrl);
  const nonPreviewable = resolvedUrl && !isBlob && isNonPreviewableFile(resolvedName, resolvedUrl);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau ${resolvedName}`}
      className={`ui-modal-backdrop${closing ? ' is-closing' : ''}`}
      onMouseDown={handleClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10100,
        background: 'rgba(15, 42, 36, 0.72)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className={`ui-modal-card ui-file-preview-card${closing ? ' is-closing' : ''}`}
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          width: '95vw',
          maxWidth: 980,
          background: 'var(--bg-card)',
          borderRadius: 14,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          border: '1.5px solid var(--border-brand)',
          boxShadow: '0 24px 60px rgba(15, 42, 36, 0.35)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            padding: '13px 18px',
            background: 'var(--brand-primary)',
            color: 'var(--txt-on-dark)',
            borderBottom: '2px solid var(--brand-gold)',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: 'rgba(242, 238, 227, 0.14)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
                color: 'var(--txt-on-dark)',
              }}
            >
              <FileText size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 'var(--fs-base)',
                  fontWeight: 700,
                  color: 'var(--txt-on-dark)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {resolvedName}
              </div>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark)', opacity: 0.82 }}>
                Pratinjau Dokumen — Periksa isi berkas sebelum memutuskan untuk mengunduh
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
            {resolvedUrl && !isBlob && (
              <>
                <a
                  href={resolvedUrl}
                  download={resolvedName || true}
                  className="ui-file-preview-action"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '7px 12px',
                    borderRadius: 8,
                    background: '#F2EEE3',
                    color: 'var(--txt-brand)',
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  <Download size={14} /> Unduh
                </a>
                <a
                  href={resolvedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ui-file-preview-action"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '7px 10px',
                    borderRadius: 8,
                    background: 'rgba(242, 238, 227, 0.14)',
                    color: 'var(--txt-on-dark)',
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  <ExternalLink size={13} /> Tab Baru
                </a>
              </>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Tutup Pratinjau"
              className="notif-modal-close"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 8,
                border: '1px solid rgba(242, 238, 227, 0.24)',
                background: 'rgba(242, 238, 227, 0.12)',
                color: 'var(--txt-on-dark)',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Mobile PDF Fallback Helper Strip (<= 768px) */}
        {!loading && !error && !nonPreviewable && !showAsImage && resolvedUrl && !isBlob && (
          <div className="ui-pdf-mobile-hint">
            <span>Pratinjau PDF di sebagian browser HP terbatas.</span>
            <a href={resolvedUrl} target="_blank" rel="noopener noreferrer">
              Buka di Tab Baru
            </a>
          </div>
        )}

        {/* Viewer Body */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            background: '#EFECE3',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'auto',
          }}
        >
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--txt-muted)', fontSize: 'var(--fs-sm)', fontWeight: 600 }}>
              <Loader2 size={18} className="animate-spin" /> Memuat pratinjau dokumen...
            </div>
          ) : error ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--txt-danger)', fontSize: 'var(--fs-sm)' }}>
              <AlertCircle size={28} style={{ margin: '0 auto 8px', display: 'block' }} />
              {error}
            </div>
          ) : nonPreviewable ? (
            <div
              style={{
                padding: 28,
                maxWidth: 440,
                textAlign: 'center',
                background: 'var(--bg-card)',
                borderRadius: 14,
                border: '1.5px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <FileText size={34} color="#1F4E42" />
              <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                Pratinjau Tidak Tersedia untuk Format Ini
              </div>
              <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', lineHeight: 1.55 }}>
                Browser tidak dapat menampilkan pratinjau langsung untuk file <strong>{resolvedName}</strong>. Klik tombol di bawah jika ingin mengunduh dan membukanya di perangkat Anda.
              </div>
              <a
                href={resolvedUrl}
                download={resolvedName || true}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '9px 16px',
                  borderRadius: 9,
                  background: 'var(--brand-primary)',
                  color: 'var(--txt-on-dark)',
                  fontSize: 'var(--fs-sm)',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                <Download size={15} /> Unduh Berkas
              </a>
            </div>
          ) : showAsImage ? (
            <img
              src={resolvedUrl}
              alt={resolvedName}
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', padding: 12 }}
            />
          ) : resolvedUrl ? (
            <SafePdfIframe
              src={resolvedUrl}
              title={`Pratinjau ${resolvedName}`}
            />
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}
