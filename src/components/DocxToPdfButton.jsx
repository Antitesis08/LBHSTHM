'use client';

import { useRef, useState } from 'react';
import { FileUp, Loader2 } from 'lucide-react';
import { showToast } from './GlobalToast';

/**
 * Reusable DOCX -> PDF Converter button.
 * If `onConvertedFile` is provided, passes the converted PDF `File` object directly
 * (and also offers immediate download if `autoDownload` is true).
 */
export default function DocxToPdfButton({
  label = 'Convert DOCX → PDF',
  onConvertedFile = null,
  autoDownload = true,
  style = {},
}) {
  const inputRef = useRef(null);
  const [converting, setConverting] = useState(false);

  const handleFilePick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.docx')) {
      showToast('Pilih file berformat .docx untuk dikonversi ke PDF.', 'error');
      return;
    }

    setConverting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/tools/docx-to-pdf', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Gagal mengonversi DOCX ke PDF.');
      }

      const blob = await res.blob();
      const pdfName = file.name.replace(/\.docx$/i, '.pdf');
      const pdfFile = new File([blob], pdfName, { type: 'application/pdf' });

      if (autoDownload) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = pdfName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      }

      if (typeof onConvertedFile === 'function') {
        onConvertedFile(pdfFile);
        showToast(`Berhasil konversi "${pdfName}" dan langsung dilampirkan sebagai PDF.`, 'success');
      } else {
        showToast(`Berhasil konversi "${pdfName}" ke PDF.`, 'success');
      }
    } catch (err) {
      showToast(err.message || 'Terjadi kesalahan saat konversi DOCX ke PDF.', 'error');
    } finally {
      setConverting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={converting}
        onClick={() => inputRef.current?.click()}
        className="btn-primary"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '8px 14px',
          borderRadius: 8,
          border: 'none',
          background: 'var(--brand-primary)',
          color: 'var(--txt-on-dark)',
          fontSize: 'var(--fs-xs)',
          fontWeight: 700,
          cursor: converting ? 'wait' : 'pointer',
          ...style,
        }}
      >
        {converting ? <Loader2 size={15} /> : <FileUp size={15} />}
        {converting ? 'Mengonversi...' : label}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleFilePick}
        style={{ display: 'none' }}
      />
    </>
  );
}
