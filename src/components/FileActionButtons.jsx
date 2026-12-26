'use client';

import { useState } from 'react';
import { Eye, Download } from 'lucide-react';
import FilePreviewModal from './FilePreviewModal';
import FileDownloadRenameModal from './FileDownloadRenameModal';

const VARIANT_STYLES = {
  default: {
    previewBg: '#1F4E42',
    previewColor: '#F2EEE3',
    previewBorder: '1px solid #1F4E42',
    downloadBg: '#FFFFFF',
    downloadColor: '#1F4E42',
    downloadBorder: '1.5px solid #1F4E42',
  },
  green: {
    previewBg: '#1F4E42',
    previewColor: '#F2EEE3',
    previewBorder: '1px solid #1F4E42',
    downloadBg: '#FFFFFF',
    downloadColor: '#1F4E42',
    downloadBorder: '1.5px solid #1F4E42',
  },
  blue: {
    previewBg: '#1F4E42',
    previewColor: '#F2EEE3',
    previewBorder: '1px solid #1F4E42',
    downloadBg: '#FFFFFF',
    downloadColor: '#1F4E42',
    downloadBorder: '1.5px solid #1F4E42',
  },
  dark: {
    previewBg: '#1F4E42',
    previewColor: '#F2EEE3',
    previewBorder: '1px solid #1F4E42',
    downloadBg: '#FFFFFF',
    downloadColor: '#1F4E42',
    downloadBorder: '1.5px solid #1F4E42',
  },
};

function getDirectUrl(fileUrl) {
  if (!fileUrl) return '';
  if (fileUrl.startsWith('/') || fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
    return fileUrl;
  }
  if (fileUrl.startsWith('uploads/')) {
    return `/${fileUrl}`;
  }
  return '';
}

export default function FileActionButtons({
  docId,
  fileUrl,
  fileName = 'Dokumen.pdf',
  previewLabel = 'Preview',
  downloadLabel = 'Unduh',
  variant = 'default',
  hidePreview = false,
}) {
  const [open, setOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const directUrl = getDirectUrl(fileUrl);
  const theme = VARIANT_STYLES[variant] || VARIANT_STYLES.default;
  const isZipFile = String(fileName || '').toLowerCase().endsWith('.zip');
  const showPreview = !hidePreview && !isZipFile;

  const baseStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '6px 11px',
    borderRadius: 6,
    fontSize: 'var(--fs-xs)',
    fontWeight: 600,
    cursor: 'pointer',
    textDecoration: 'none',
    whiteSpace: 'nowrap',
    lineHeight: 1.2,
  };

  const triggerBrowserDownload = (href, finalName) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = finalName || fileName || 'Dokumen.pdf';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleConfirmDownload = async (finalName) => {
    if (downloading) return;
    setDownloading(true);
    try {
      let targetUrl = directUrl;
      if (!targetUrl && docId) {
        const res = await fetch(`/api/documents/${docId}/download`);
        const data = await res.json();
        if (res.ok && data.url) {
          targetUrl = data.url;
        }
      }
      if (!targetUrl) return;

      if (targetUrl.startsWith('blob:') || targetUrl.startsWith('data:')) {
        triggerBrowserDownload(targetUrl, finalName);
      } else {
        try {
          const fileRes = await fetch(targetUrl);
          if (!fileRes.ok) throw new Error('Download fetch failed');
          const blob = await fileRes.blob();
          const blobUrl = URL.createObjectURL(blob);
          triggerBrowserDownload(blobUrl, finalName);
          setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
        } catch {
          triggerBrowserDownload(targetUrl, finalName);
        }
      }
      setRenameOpen(false);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', flexShrink: 0 }}
      >
        {showPreview && (
          <button
            type="button"
            className="ui-preview-btn"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(true);
            }}
          >
            <Eye size={14} /> {previewLabel}
          </button>
        )}

        {(directUrl || docId) && (
          <button
            type="button"
            className="ui-download-btn"
            disabled={downloading}
            onClick={(e) => {
              e.stopPropagation();
              setRenameOpen(true);
            }}
            style={{ opacity: downloading ? 0.65 : 1 }}
          >
            <Download size={14} /> {downloading ? 'Mengunduh...' : downloadLabel}
          </button>
        )}
      </div>

      {showPreview && (
        <FilePreviewModal
          open={open}
          onClose={() => setOpen(false)}
          fileUrl={fileUrl}
          docId={docId}
          fileName={fileName}
        />
      )}

      <FileDownloadRenameModal
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        initialFileName={fileName || 'Dokumen.pdf'}
        onConfirm={handleConfirmDownload}
        downloading={downloading}
      />
    </>
  );
}
