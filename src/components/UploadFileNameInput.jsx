'use client';

export default function UploadFileNameInput({
  baseName,
  ext,
  onChange,
  disabled = false,
  label = 'Nama File sebelum diunggah',
  compact = false,
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 4 : 6, width: '100%' }}>
      {!compact && label && (
        <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
          {label}
        </span>
      )}
      <div style={{ display: 'flex', alignItems: 'stretch', width: '100%' }}>
        <input
          type="text"
          value={baseName}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder="Masukkan nama file"
          aria-label={label || 'Nama File sebelum diunggah'}
          style={{
            flex: 1,
            minWidth: 0,
            padding: compact ? '7px 10px' : '9px 12px',
            fontSize: compact ? 13 : 14,
            fontWeight: 600,
            color: 'var(--txt-primary)',
            border: '1.5px solid var(--border-strong)',
            borderRight: ext ? 'none' : '1.5px solid var(--border-strong)',
            borderRadius: ext ? '7px 0 0 7px' : 7,
            background: disabled ? 'var(--bg-subtle)' : 'var(--bg-card)',
            boxSizing: 'border-box',
          }}
        />
        {ext && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: compact ? '0 10px' : '0 12px',
              background: 'var(--bg-subtle)',
              border: '1.5px solid var(--border-strong)',
              borderRadius: '0 7px 7px 0',
              fontSize: compact ? 12.5 : 13.5,
              fontWeight: 700,
              color: 'var(--txt-secondary)',
              userSelect: 'none',
            }}
          >
            {ext}
          </span>
        )}
      </div>
    </div>
  );
}
