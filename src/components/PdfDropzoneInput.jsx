'use client';

import { UploadCloud, FileCheck2 } from 'lucide-react';
import { MAX_DOCUMENT_SIZE_MB } from '../../lib/fileLimits';

/**
 * PdfDropzoneInput — Pengganti input file bawaan browser ("Choose File")
 * dengan gaya Dropzone Forest Cream yang konsisten di seluruh portal.
 */
export default function PdfDropzoneInput({
  file = null,
  onChange,
  disabled = false,
  title = 'Pilih File PDF',
  subtitle = `Format PDF (.pdf) · Maksimal ${MAX_DOCUMENT_SIZE_MB} MB`,
  required = false,
}) {
  const hasFile = Boolean(file);
  const sizeKb = file ? Math.max(1, Math.round(file.size / 1024)) : 0;

  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
        padding: '14px 16px',
        borderRadius: 11,
        border: `1.5px dashed ${hasFile ? '#15803D' : '#8EB1A3'}`,
        background: hasFile ? '#ECFDF3' : '#FAF8F2',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.65 : 1,
        transition: 'background-color 140ms ease, border-color 140ms ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
        <span
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: hasFile ? '#15803D' : '#1F4E42',
            color: '#F2EEE3',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          {hasFile ? <FileCheck2 size={18} /> : <UploadCloud size={18} />}
        </span>
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 700,
              color: hasFile ? '#166534' : '#0F2A24',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {hasFile ? file.name : title}
          </div>
          <div style={{ fontSize: 12, color: hasFile ? '#166534' : '#4B5B53', opacity: 0.9, marginTop: 2 }}>
            {hasFile ? `PDF dipilih (${sizeKb} KB) · Klik untuk mengganti file` : subtitle}
          </div>
        </div>
      </div>

      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '6px 12px',
          borderRadius: 8,
          border: '1.5px solid #1F4E42',
          background: '#FFFFFF',
          color: '#1F4E42',
          fontSize: 12,
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {hasFile ? 'Ganti PDF' : 'Pilih PDF'}
      </span>

      <input
        type="file"
        accept="application/pdf,.pdf"
        required={required}
        disabled={disabled}
        onChange={onChange}
        style={{ display: 'none' }}
      />
    </label>
  );
}
