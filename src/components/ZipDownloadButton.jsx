'use client';

import { useState } from 'react';
import { FolderArchive } from 'lucide-react';
import FileDownloadRenameModal from './FileDownloadRenameModal';

export default function ZipDownloadButton({
  href,
  defaultFileName = 'Arsip.zip',
  label = 'Unduh (ZIP)',
  style = {},
}) {
  const [renameOpen, setRenameOpen] = useState(false);

  const handleConfirm = (finalName) => {
    const separator = href.includes('?') ? '&' : '?';
    const targetUrl = `${href}${separator}filename=${encodeURIComponent(finalName)}`;
    const link = document.createElement('a');
    link.href = targetUrl;
    link.download = finalName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setRenameOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setRenameOpen(true);
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 7,
          padding: '10px 16px',
          borderRadius: 8,
          border: 'none',
          background: 'var(--brand-primary)',
          color: 'var(--txt-on-dark)',
          fontSize: 'var(--fs-base)',
          fontWeight: 700,
          cursor: 'pointer',
          flexShrink: 0,
          ...style,
        }}
      >
        <FolderArchive size={16} /> {label}
      </button>

      <FileDownloadRenameModal
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        initialFileName={defaultFileName}
        onConfirm={handleConfirm}
      />
    </>
  );
}
