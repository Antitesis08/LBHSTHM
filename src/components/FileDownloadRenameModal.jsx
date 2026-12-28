'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, X, FileEdit } from 'lucide-react';
import { buildFinalFileName, splitFileName } from '../../lib/fileNameHelper';

export default function FileDownloadRenameModal({
  open,
  onClose,
  initialFileName = 'Dokumen.pdf',
  onConfirm,
  downloading = false,
}) {
  const [baseName, setBaseName] = useState('');
  const [ext, setExt] = useState('');

  useEffect(() => {
    if (open) {
      const parts = splitFileName(initialFileName || 'Dokumen.pdf');
      setBaseName(parts.baseName);
      setExt(parts.ext);
    }
  }, [open, initialFileName]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !downloading) onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, downloading, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const finalName = buildFinalFileName(baseName, ext, 'Dokumen');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (downloading) return;
    onConfirm?.(finalName);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ubah Nama File Sebelum Unduh"
      onClick={() => {
        if (!downloading) onClose?.();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        background: 'rgba(15, 23, 42, 0.58)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 520,
          background: 'var(--bg-card)',
          borderRadius: 14,
          border: '1px solid var(--border-strong)',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)',
          padding: 24,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 'var(--fs-lg)', fontWeight: 800, color: 'var(--txt-primary)' }}>
            <FileEdit size={22} color="#1d4ed8" /> Ubah Nama File Sebelum Unduh
          </div>
          <button
            type="button"
            disabled={downloading}
            onClick={() => onClose?.()}
            aria-label="Tutup"
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-strong)',
              borderRadius: 8,
              width: 34,
              height: 34,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: downloading ? 'not-allowed' : 'pointer',
              color: 'var(--txt-secondary)',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: '0 0 16px', fontSize: 'var(--fs-base)', color: 'var(--txt-muted)', lineHeight: 1.55 }}>
          Anda dapat menyesuaikan nama berkas terlebih dahulu sebelum mengunduhnya. Format ekstensi file tetap dijaga otomatis.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label
              htmlFor="rename-download-input"
              style={{ display: 'block', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', marginBottom: 8 }}
            >
              Nama File
            </label>
            <div style={{ display: 'flex', alignItems: 'stretch' }}>
              <input
                id="rename-download-input"
                type="text"
                autoFocus
                disabled={downloading}
                value={baseName}
                onChange={(e) => setBaseName(e.target.value)}
                placeholder="Masukkan nama file"
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: '12px 14px',
                  fontSize: 'var(--fs-md)',
                  fontWeight: 600,
                  color: 'var(--txt-primary)',
                  border: '1.5px solid #5A6B64',
                  borderRight: ext ? 'none' : '1.5px solid #5A6B64',
                  borderRadius: ext ? '8px 0 0 8px' : 8,
                  outline: 'none',
                  background: 'var(--bg-card)',
                }}
              />
              {ext && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '0 14px',
                    background: 'var(--bg-subtle)',
                    border: '1.5px solid #5A6B64',
                    borderRadius: '0 8px 8px 0',
                    fontSize: 'var(--fs-md)',
                    fontWeight: 800,
                    color: 'var(--txt-secondary)',
                    userSelect: 'none',
                  }}
                >
                  {ext}
                </span>
              )}
            </div>
          </div>

          <div
            style={{
              padding: '10px 14px',
              borderRadius: 8,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
              fontSize: 'var(--fs-sm)',
              color: 'var(--txt-muted)',
              wordBreak: 'break-all',
            }}
          >
            Nama file hasil unduhan: <strong style={{ color: 'var(--txt-primary)' }}>{finalName}</strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            <button
              type="button"
              disabled={downloading}
              onClick={() => onClose?.()}
              style={{
                padding: '11px 18px',
                borderRadius: 8,
                border: '1.5px solid var(--border-strong)',
                background: 'var(--bg-card)',
                color: 'var(--txt-secondary)',
                fontSize: 'var(--fs-base)',
                fontWeight: 700,
                cursor: downloading ? 'not-allowed' : 'pointer',
              }}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={downloading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '11px 20px',
                borderRadius: 8,
                border: 'none',
                background: downloading ? '#5A6B64' : 'var(--status-info-solid)',
                color: 'var(--txt-on-dark)',
                fontSize: 'var(--fs-base)',
                fontWeight: 700,
                cursor: downloading ? 'wait' : 'pointer',
              }}
            >
              <Download size={16} /> {downloading ? 'Mengunduh...' : 'Unduh File'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
