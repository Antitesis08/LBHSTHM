'use client';

import { useState, useEffect } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';

/**
 * SafePdfIframe — Memuat PDF via fetch() -> Blob (application/pdf) -> blob: URL
 * sehingga browser / download manager (seperti IDM) atau header Content-Disposition: attachment
 * TIDAK PERNAH memicu unduhan otomatis saat pengguna hanya ingin melakukan Preview.
 */
export default function SafePdfIframe({ src, title = 'Pratinjau Dokumen PDF', style = {} }) {
  const [blobUrl, setBlobUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!src) {
      setBlobUrl('');
      setError('');
      setLoading(false);
      return;
    }

    // Jika sudah blob: atau data: URL, langsung gunakan tanpa fetch ulang
    if (src.startsWith('blob:') || src.startsWith('data:')) {
      setBlobUrl(src);
      setError('');
      setLoading(false);
      return;
    }

    let cancelled = false;
    let objectUrl = '';
    setLoading(true);
    setError('');
    setBlobUrl('');

    fetch(src, { credentials: 'same-origin' })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(
            res.status === 404
              ? 'Berkas dokumen tidak ditemukan di server.'
              : `Gagal memuat dokumen (HTTP ${res.status}).`
          );
        }
        const buf = await res.arrayBuffer();
        if (cancelled) return;
        const pdfBlob = new Blob([buf], { type: 'application/pdf' });
        objectUrl = URL.createObjectURL(pdfBlob);
        setBlobUrl(objectUrl);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Gagal memuat pratinjau PDF.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src]);

  if (loading) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          minHeight: 220,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          background: 'var(--bg-subtle)',
          color: 'var(--txt-muted)',
          fontSize: 'var(--fs-sm)',
          fontWeight: 600,
          ...style,
        }}
      >
        <Loader2 size={18} className="animate-spin" /> Memuat pratinjau PDF...
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          minHeight: 220,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: 20,
          textAlign: 'center',
          background: 'var(--bg-subtle)',
          color: 'var(--txt-danger)',
          fontSize: 'var(--fs-sm)',
          fontWeight: 600,
          boxSizing: 'border-box',
          ...style,
        }}
      >
        <AlertCircle size={24} />
        <div>{error}</div>
      </div>
    );
  }

  if (!blobUrl) return null;

  return (
    <iframe
      src={blobUrl}
      title={title}
      style={{ width: '100%', height: '100%', border: 'none', background: 'var(--bg-card)', ...style }}
    />
  );
}
