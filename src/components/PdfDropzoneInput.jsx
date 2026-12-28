'use client';

import { useRef, useState } from 'react';
import { UploadCloud, FileCheck2, Eye, X } from 'lucide-react';

/**
 * PdfDropzoneInput — Dropzone unggah berkas Forest Cream + kartu file terpilih Biru Slate.
 * - Mendukung klik tombol "Jelajah" maupun Drag & Drop langsung.
 * - Mendukung PDF (default) maupun multi-format kuitansi via props `accept` & `formatLabel`.
 * - Saat file sudah dipilih: berubah menjadi kartu Biru Slate (.ui-file-picked-card) dengan tombol X batal (+ tombol Preview opsional).
 */
export default function PdfDropzoneInput({
  file = null,
  onChange,
  onClear,
  onPreview,
  disabled = false,
  required = false,
  accept = 'application/pdf,.pdf',
  formatLabel = 'PDF',
  readyText = '',
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const hasFile = Boolean(file);
  const sizeKb = file ? Math.max(1, Math.round(file.size / 1024)) : 0;

  const handleInputChange = (e) => {
    const picked = e.target.files?.[0] || null;
    if (!picked && hasFile) return;
    onChange?.(e);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled && !hasFile) setDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (disabled || hasFile) return;
    const dropped = e.dataTransfer?.files?.[0];
    if (!dropped) return;
    onChange?.({
      target: {
        files: [dropped],
        value: dropped.name,
      },
    });
  };

  const handleClear = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    if (typeof onClear === 'function') {
      onClear();
    } else if (typeof onChange === 'function') {
      onChange({ target: { files: [], value: '' } });
    }
  };

  const hiddenInput = (
    <input
      ref={inputRef}
      type="file"
      accept={accept}
      required={required && !hasFile}
      disabled={disabled}
      onChange={handleInputChange}
      style={{ display: 'none' }}
    />
  );

  if (hasFile) {
    return (
      <div
        className="ui-file-picked-card"
        style={{
          opacity: disabled ? 0.65 : 1,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: 'var(--status-info-solid)',
              color: 'var(--txt-on-dark)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <FileCheck2 size={18} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 'var(--fs-sm)',
                fontWeight: 700,
                color: 'var(--txt-info)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {file.name}
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-info)', opacity: 0.85, marginTop: 2 }}>
              {readyText || `${formatLabel === 'PDF' ? 'PDF' : 'Berkas'} siap diunggah (${sizeKb} KB)`}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {typeof onPreview === 'function' && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onPreview(file);
              }}
              disabled={disabled}
              className="ui-preview-btn"
              style={{ padding: '6px 11px', fontSize: 'var(--fs-xs)' }}
            >
              <Eye size={13} /> Preview
            </button>
          )}
          <button
            type="button"
            onClick={handleClear}
            disabled={disabled}
            title="Batalkan file terpilih"
            aria-label="Batalkan file terpilih"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: '1.5px solid var(--status-danger-border)',
              background: 'var(--status-danger-bg)',
              color: 'var(--txt-danger)',
              display: 'grid',
              placeItems: 'center',
              cursor: disabled ? 'not-allowed' : 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        {hiddenInput}
      </div>
    );
  }

  return (
    <label
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        padding: '22px 18px',
        borderRadius: 12,
        border: `1.5px dashed ${dragging ? 'var(--brand-primary)' : 'var(--border-brand)'}`,
        background: dragging ? 'var(--bg-tint-green)' : 'var(--bg-subtle)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.65 : 1,
        textAlign: 'center',
        transition: 'background-color 150ms ease, border-color 150ms ease',
      }}
    >
      <span
        style={{
          width: 46,
          height: 46,
          borderRadius: 999,
          background: dragging ? 'var(--brand-primary)' : 'var(--bg-tint-green)',
          color: dragging ? 'var(--txt-on-dark)' : 'var(--txt-brand)',
          display: 'grid',
          placeItems: 'center',
          border: '1px solid var(--border-brand)',
          transition: 'background-color 150ms ease, color 150ms ease',
        }}
      >
        <UploadCloud size={22} strokeWidth={1.85} />
      </span>

      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '7px 20px',
          borderRadius: 999,
          background: 'var(--brand-primary)',
          color: 'var(--txt-on-dark)',
          fontSize: 'var(--fs-sm)',
          fontWeight: 700,
          boxShadow: '0 2px 6px rgba(15, 42, 36, 0.16)',
        }}
      >
        Jelajah
      </span>

      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.4 }}>
        atau tarik file <strong style={{ color: 'var(--txt-primary)' }}>{formatLabel}</strong> ke sini untuk diunggah
      </span>

      {hiddenInput}
    </label>
  );
}
