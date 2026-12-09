'use client';

import { useState } from 'react';
import { FileText } from 'lucide-react';
import FileActionButtons from './FileActionButtons';
import FilePreviewModal from './FilePreviewModal';

export default function DocumentList({ docs, flaggedFiles = [] }) {
  const [previewDoc, setPreviewDoc] = useState(null);

  if (!docs || docs.length === 0) {
    return (
      <div style={{ textAlign: 'center', color: '#9aa39b', padding: '40px 0', fontSize: 13 }}>
        <FileText size={28} style={{ marginBottom: 8, opacity: 0.5 }} />
        <p>Belum ada dokumen untuk kasus ini.</p>
      </div>
    );
  }

  return (
    <>
      <div className="document-grid">
        {docs.map((doc) => {
          const isFlagged = flaggedFiles.includes(doc.fileName);
          return (
          <div
            className="document-card"
            key={doc.id}
            id={`doc-${doc.id}`}
            onClick={() => setPreviewDoc(doc)}
            style={{
              cursor: 'pointer',
              alignItems: 'center',
              gap: 12,
              background: isFlagged ? '#fef2f2' : undefined,
              borderColor: isFlagged ? '#fca5a5' : undefined,
            }}
          >
            <div className={`file-icon ${doc.isGenerated ? '' : 'warm'}`}>
              <FileText size={20} />
            </div>
            <div style={{ minWidth: 0, flex: '1 1 180px', overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <strong style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: isFlagged ? '#991b1b' : undefined }}>
                  {doc.fileName}
                </strong>
                {isFlagged && (
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: '#dc2626', color: '#fff' }}>
                    Perlu Revisi
                  </span>
                )}
              </div>
              <span>
                {doc.fileType?.split('/').pop()?.toUpperCase() || 'PDF'}
                {doc.isGenerated ? ' · Otomatis' : ''}
                {doc.source === 'EXTERNAL_OFFICIAL' ? ' · Resmi' : ''}
                {doc.uploader ? ` · ${doc.uploader.name}` : ''}
              </span>
              <span>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(doc.createdAt))}</span>
            </div>
            <FileActionButtons
              docId={doc.id}
              fileUrl={doc.fileUrl}
              fileName={doc.fileName}
            />
          </div>
          );
        })}
      </div>

      <FilePreviewModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        docId={previewDoc?.id}
        fileUrl={previewDoc?.fileUrl}
        fileName={previewDoc?.fileName || 'Dokumen.pdf'}
      />
    </>
  );
}
