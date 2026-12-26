'use client';

import { useRef, useState } from 'react';
import { UploadCloud, FileCheck2, X } from 'lucide-react';

/**
 * PdfDropzoneInput — Dropzone unggah PDF bergaya Google Drive versi Forest Cream.
 * - Mendukung klik tombol "Jelajah File" maupun Drag & Drop langsung.
 * - Tanpa pengulangan judul/keterangan (cukup ikon awan + tombol Jelajah + 1 baris instruksi tarik file).
 * - Saat file sudah dipilih: berubah menjadi kartu pasif dengan tombol X untuk membatalkan.
 */
export default function PdfDropzoneInput({
  file = null,
  onChange,
  onClear,
  disabled = false,
  required = false,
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
      accept="application/pdf,.pdf"
      required={required && !hasFile}
      disabled={disabled}
      onChange={handleInputChange}
      style={{ display: 'none' }}
    />
  );

  if (hasFile) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          padding: '14px 16px',
          borderRadius: 12,
          border: '1.5px solid #A7D7B8',
          background: '#ECFDF3',
          opacity: disabled ? 0.65 : 1,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: '#15803D',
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
                color: 'var(--txt-success)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {file.name}
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-success)', opacity: 0.9, marginTop: 2 }}>
              PDF siap diunggah ({sizeKb} KB)
            </div>
          </div>
        </div>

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
            border: '1.5px solid #FCA5A5',
            background: '#FEF2F2',
            color: 'var(--txt-danger)',
            display: 'grid',
            placeItems: 'center',
            cursor: disabled ? 'not-allowed' : 'pointer',
            flexShrink: 0,
          }}
        >
          <X size={16} strokeWidth={2.2} />
        </button>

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
        padding: '24px 18px',
        borderRadius: 12,
        border: `1.5px dashed ${dragging ? '#1F4E42' : '#8EB1A3'}`,
        background: dragging ? '#E6F0EC' : '#FAF8F2',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.65 : 1,
        textAlign: 'center',
        transition: 'background-color 150ms ease, border-color 150ms ease',
      }}
    >
      <span
        style={{
          width: 48,
          height: 48,
          borderRadius: 999,
          background: dragging ? '#1F4E42' : '#E6F0EC',
          color: dragging ? '#F2EEE3' : '#1F4E42',
          display: 'grid',
          placeItems: 'center',
          border: '1px solid #B5CEC4',
          transition: 'background-color 150ms ease, color 150ms ease',
        }}
      >
        <UploadCloud size={24} strokeWidth={1.85} />
      </span>

      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '8px 20px',
          borderRadius: 999,
          background: '#1F4E42',
          color: 'var(--txt-on-dark)',
          fontSize: 'var(--fs-sm)',
          fontWeight: 700,
          boxShadow: '0 2px 6px rgba(15, 42, 36, 0.16)',
        }}
      >
        Jelajah
      </span>

      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.4 }}>
        atau tarik file <strong style={{ color: 'var(--txt-primary)' }}>PDF</strong> ke sini untuk diunggah
      </span>

      {hiddenInput}
    </label>
  );
}
