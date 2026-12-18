'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, Trash2, CheckCircle2, FileText, CheckSquare, Square, Download } from 'lucide-react';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../lib/fileLimits';
import { splitFileName, renameFileObject } from '../../lib/fileNameHelper';
import FileActionButtons from './FileActionButtons';
import UploadFileNameInput from './UploadFileNameInput';

export default function JadwalGelarKasusActions({
  hearingId,
  stage,
  role,
  loFileName,
  loFileUrl,
  invitedOfficials = [],
  allLkbhUsers = [],
  mode = 'all',
}) {
  const router = useRouter();
  const recipientPool = allLkbhUsers.length > 0 ? allLkbhUsers : invitedOfficials;

  const [pdfFile, setPdfFile] = useState(null);
  const [pdfBaseName, setPdfBaseName] = useState('');
  const [pdfExt, setPdfExt] = useState('.pdf');
  const [selectedIds, setSelectedIds] = useState(() => recipientPool.map((u) => u.id));
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    setSelectedIds((allLkbhUsers.length > 0 ? allLkbhUsers : invitedOfficials).map((u) => u.id));
  }, [hearingId]);

  const showMsg = (type, text) => {
    setMsg({ type, text });
    if (text) setTimeout(() => setMsg({ type: '', text: '' }), 5000);
  };

  const toggleRecipient = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allSelected = recipientPool.length > 0 && selectedIds.length === recipientPool.length;
  const toggleAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(recipientPool.map((u) => u.id));
  };

  const handleUploadLo = async (e) => {
    e.preventDefault();
    if (!pdfFile) {
      setMsg({
        type: 'error',
        text:
          role === 'KEPALA_LKBH'
            ? 'Pilih file PDF Legal Opinion yang sudah ditandatangani Ketua STHM / Pembina STHM.'
            : 'Pilih file PDF Draf Legal Opinion hasil Gelar Kasus terlebih dahulu.',
      });
      return;
    }
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.set('file', renameFileObject(pdfFile, pdfBaseName));
      const res = await fetch(`/api/gelar-kasus/${hearingId}/legal-opinion`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah Legal Opinion.');
      showMsg('success', data.message);
      setPdfFile(null);
      setPdfBaseName('');
      setPdfExt('.pdf');
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    if (selectedIds.length === 0) {
      setMsg({ type: 'error', text: 'Pilih minimal satu pengguna LKBH penerima Legal Opinion.' });
      return;
    }
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch(`/api/gelar-kasus/${hearingId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipientIds: selectedIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyelesaikan gelar kasus.');
      showMsg('success', data.message);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    const ok = window.confirm(
      'Yakin ingin menghapus jadwal Gelar Kasus ini? Jadwal akan ikut terhapus di seluruh halaman pejabat lainnya.'
    );
    if (!ok) return;

    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch(`/api/gelar-kasus/${hearingId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus jadwal.');
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
      setLoading(false);
    }
  };

  const normalizedLoUrl = loFileUrl
    ? loFileUrl.startsWith('/') || loFileUrl.startsWith('http')
      ? loFileUrl
      : `/${loFileUrl}`
    : '';

  const showLoSection = mode === 'all' || mode === 'lo';
  const showJadwalSection = mode === 'all' || mode === 'jadwal';

  return (
    <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
      {msg.text && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 600,
            background: msg.type === 'error' ? '#fee2e2' : '#dcfce7',
            color: msg.type === 'error' ? '#991b1b' : '#166534',
          }}
        >
          {msg.text}
        </div>
      )}

      {/* SEKRETARIS: Unggah Draf PDF Legal Opinion hasil gelar kasus -> dikirim ke Kepala LKBH */}
      {showLoSection && role === 'SEKRETARIS' && ['GELAR_KASUS', 'GELAR_KASUS_LO_SENT'].includes(stage) && (
        <form
          onSubmit={handleUploadLo}
          style={{
            padding: 18,
            borderRadius: 10,
            background: '#f0f9ff',
            border: '1.5px solid #bae6fd',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ fontSize: 16, fontWeight: 800, color: '#0369a1' }}>
            Kirim Draf Legal Opinion (PDF) Hasil Gelar Kasus ke Kepala LKBH
          </div>
          <div style={{ fontSize: 14.5, color: '#0c4a6e', lineHeight: 1.6 }}>
            Sekretaris menyusun dan mengunggah <strong>Draf Legal Opinion (PDF)</strong> hasil Rapat Gelar Kasus (maks. {MAX_DOCUMENT_SIZE_MB} MB) untuk dikirimkan ke <strong>Kepala LKBH</strong>. Kepala LKBH selanjutnya akan memintakan tanda tangan Ketua STHM / Pembina STHM secara offline lalu mengunggah versi bertanda tangan untuk disebarkan ke seluruh pengguna LKBH.
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a
              href="/templates/Template_Legal_Opinion_LKBH_STHM.docx"
              download
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 700, color: '#0369a1', background: '#fff', border: '1.5px solid #7dd3fc', borderRadius: 8, padding: '8px 14px', textDecoration: 'none' }}
            >
              <Download size={16} /> Unduh Template Legal Opinion (.docx)
            </a>
          </div>

          {stage === 'GELAR_KASUS_LO_SENT' && normalizedLoUrl && (
            <div style={{ padding: 12, borderRadius: 8, background: '#fff', border: '1px solid #7dd3fc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#0369a1' }}>
                Draf terkirim ke Kepala LKBH: {loFileName}
              </span>
              <FileActionButtons
                fileUrl={normalizedLoUrl}
                fileName={loFileName || 'Draf_Legal_Opinion.pdf'}
                previewLabel="Preview"
                downloadLabel="Unduh PDF"
              />
            </div>
          )}

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                if (f) {
                  const err = validateClientFileSize(f, { kind: 'document' });
                  if (err) {
                    setMsg({ type: 'error', text: err });
                    e.target.value = '';
                    setPdfFile(null);
                    setPdfBaseName('');
                    setPdfExt('.pdf');
                    return;
                  }
                  const parts = splitFileName(f.name, '.pdf');
                  setPdfBaseName(parts.baseName);
                  setPdfExt(parts.ext || '.pdf');
                } else {
                  setPdfBaseName('');
                  setPdfExt('.pdf');
                }
                setMsg({ type: '', text: '' });
                setPdfFile(f);
              }}
              style={{ fontSize: 14.5 }}
            />
            {pdfFile && (
              <div style={{ flex: '1 1 260px', minWidth: 240 }}>
                <UploadFileNameInput
                  baseName={pdfBaseName}
                  ext={pdfExt}
                  disabled={loading}
                  onChange={setPdfBaseName}
                  label="Nama File sebelum diunggah"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={loading || !pdfFile}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 18px',
                borderRadius: 8,
                border: 'none',
                background: !pdfFile ? '#94a3b8' : '#0369a1',
                color: '#fff',
                fontSize: 15,
                fontWeight: 700,
                cursor: loading || !pdfFile ? 'not-allowed' : 'pointer',
              }}
            >
              <UploadCloud size={17} /> {loading ? 'Mengirim...' : loFileUrl ? 'Perbarui & Kirim Ulang Draf ke Kepala LKBH' : 'Kirim Draf Legal Opinion ke Kepala LKBH'}
            </button>
          </div>
        </form>
      )}

      {/* SEKRETARIS: Info jika Kepala LKBH sudah unggah versi bertanda tangan Ketua STHM */}
      {showLoSection && role === 'SEKRETARIS' && stage === 'GELAR_KASUS_LO_SIGNED' && (
        <div
          style={{
            padding: 18,
            borderRadius: 10,
            background: '#eff6ff',
            border: '1.5px solid #93c5fd',
            color: '#1e3a8a',
            fontSize: 15,
            fontWeight: 600,
            lineHeight: 1.6,
          }}
        >
          Kepala LKBH telah mengunggah PDF Legal Opinion yang sudah ditandatangani Ketua STHM / Pembina STHM ({loFileName}). Menunggu Kepala LKBH menyebarkannya ke seluruh pengguna LKBH untuk menyelesaikan Gelar Kasus.
        </div>
      )}

      {/* KEPALA LKBH: Info jika Draf LO belum diunggah Sekretaris */}
      {showLoSection && role === 'KEPALA_LKBH' && stage === 'GELAR_KASUS' && (
        <div
          style={{
            padding: 18,
            borderRadius: 10,
            background: '#fffbeb',
            border: '1.5px solid #fde68a',
            color: '#92400e',
            fontSize: 15,
            fontWeight: 600,
            lineHeight: 1.6,
          }}
        >
          Menunggu Sekretaris mengunggah Draf PDF Legal Opinion hasil Gelar Kasus untuk perkara ini. Setelah Sekretaris mengirimkannya, Anda dapat mengunduh draf tersebut untuk dimintakan tanda tangan Ketua STHM / Pembina STHM secara offline.
        </div>
      )}

      {/* KEPALA LKBH: Tahap 2A — Preview Draf LO dari Sekretaris + Unggah PDF LO Bertanda Tangan Ketua STHM */}
      {showLoSection && role === 'KEPALA_LKBH' && stage === 'GELAR_KASUS_LO_SENT' && normalizedLoUrl && (
        <div
          style={{
            padding: 20,
            borderRadius: 10,
            background: '#f8fafc',
            border: '1.5px solid #cbd5e1',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
              <FileText size={18} color="#1d4ed8" /> Draf Legal Opinion dari Sekretaris: {loFileName}
            </div>
            <FileActionButtons
              fileUrl={normalizedLoUrl}
              fileName={loFileName || 'Draf_Legal_Opinion.pdf'}
              previewLabel="Preview Layar Penuh"
              downloadLabel="Unduh Draf PDF"
            />
          </div>

          <iframe
            src={normalizedLoUrl}
            title={`Preview ${loFileName}`}
            style={{ width: '100%', height: 380, border: '1px solid #cbd5e1', borderRadius: 8, background: '#fff' }}
          />

          <div style={{ padding: 14, borderRadius: 8, background: '#fffbeb', border: '1.5px solid #f59e0b', color: '#92400e', fontSize: 14.5, lineHeight: 1.6 }}>
            <strong>Langkah Berikutnya:</strong> Unduh dan cetak Draf Legal Opinion di atas untuk dimintakan <strong>tanda tangan Ketua STHM / Pembina STHM secara offline</strong>. Setelah ditandatangani, unggah dokumen PDF Legal Opinion yang sudah bertanda tangan pada formulir di bawah ini.
          </div>

          <form
            onSubmit={handleUploadLo}
            style={{
              padding: 16,
              borderRadius: 10,
              background: '#eff6ff',
              border: '1.5px solid #93c5fd',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#1e3a8a' }}>
              Unggah PDF Legal Opinion Bertanda Tangan Ketua STHM / Pembina STHM
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  if (f) {
                    const err = validateClientFileSize(f, { kind: 'document' });
                    if (err) {
                      setMsg({ type: 'error', text: err });
                      e.target.value = '';
                      setPdfFile(null);
                      setPdfBaseName('');
                      setPdfExt('.pdf');
                      return;
                    }
                    const parts = splitFileName(f.name, '.pdf');
                    setPdfBaseName(parts.baseName);
                    setPdfExt(parts.ext || '.pdf');
                  } else {
                    setPdfBaseName('');
                    setPdfExt('.pdf');
                  }
                  setMsg({ type: '', text: '' });
                  setPdfFile(f);
                }}
                style={{ fontSize: 14.5 }}
              />
              {pdfFile && (
                <div style={{ flex: '1 1 260px', minWidth: 240 }}>
                  <UploadFileNameInput
                    baseName={pdfBaseName}
                    ext={pdfExt}
                    disabled={loading}
                    onChange={setPdfBaseName}
                    label="Nama File sebelum diunggah"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={loading || !pdfFile}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '12px 18px',
                  borderRadius: 8,
                  border: 'none',
                  background: !pdfFile ? '#94a3b8' : '#1d4ed8',
                  color: '#fff',
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: loading || !pdfFile ? 'not-allowed' : 'pointer',
                }}
              >
                <UploadCloud size={17} /> {loading ? 'Mengunggah...' : 'Unggah PDF LO Bertanda Tangan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* KEPALA LKBH: Tahap 2B — Preview LO Bertanda Tangan + Sebarkan ke Seluruh Pengguna LKBH & Selesaikan Gelar Kasus */}
      {showLoSection && role === 'KEPALA_LKBH' && stage === 'GELAR_KASUS_LO_SIGNED' && normalizedLoUrl && (
        <div
          style={{
            padding: 20,
            borderRadius: 10,
            background: '#f8fafc',
            border: '1.5px solid #cbd5e1',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
              <FileText size={18} color="#16a34a" /> Legal Opinion Bertanda Tangan Ketua STHM: {loFileName}
            </div>
            <FileActionButtons
              fileUrl={normalizedLoUrl}
              fileName={loFileName || 'Legal_Opinion_TTD.pdf'}
              previewLabel="Preview Layar Penuh"
              downloadLabel="Unduh PDF"
              variant="green"
            />
          </div>

          <iframe
            src={normalizedLoUrl}
            title={`Preview ${loFileName}`}
            style={{ width: '100%', height: 400, border: '1px solid #bbf7d0', borderRadius: 8, background: '#fff' }}
          />

          <form
            onSubmit={handleUploadLo}
            style={{
              padding: 14,
              borderRadius: 8,
              background: '#fff',
              border: '1px solid #cbd5e1',
              display: 'flex',
              gap: 10,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: 13.5, fontWeight: 700, color: '#475569' }}>
              Ganti file LO bertanda tangan (opsional):
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                if (f) {
                  const err = validateClientFileSize(f, { kind: 'document' });
                  if (err) {
                    setMsg({ type: 'error', text: err });
                    e.target.value = '';
                    setPdfFile(null);
                    setPdfBaseName('');
                    setPdfExt('.pdf');
                    return;
                  }
                  const parts = splitFileName(f.name, '.pdf');
                  setPdfBaseName(parts.baseName);
                  setPdfExt(parts.ext || '.pdf');
                } else {
                  setPdfBaseName('');
                  setPdfExt('.pdf');
                }
                setMsg({ type: '', text: '' });
                setPdfFile(f);
              }}
              style={{ fontSize: 13.5 }}
            />
            {pdfFile && (
              <>
                <div style={{ flex: '1 1 220px', minWidth: 200 }}>
                  <UploadFileNameInput
                    baseName={pdfBaseName}
                    ext={pdfExt}
                    disabled={loading}
                    onChange={setPdfBaseName}
                    label="Nama File"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    padding: '9px 14px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#1d4ed8',
                    color: '#fff',
                    fontSize: 13.5,
                    fontWeight: 700,
                    cursor: loading ? 'wait' : 'pointer',
                  }}
                >
                  Perbarui PDF
                </button>
              </>
            )}
          </form>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
              <strong style={{ fontSize: 15, color: '#0f172a' }}>
                Sebarkan Legal Opinion ke Seluruh Pengguna LKBH ({selectedIds.length} / {recipientPool.length})
              </strong>
              <button
                type="button"
                onClick={toggleAll}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '6px 12px', borderRadius: 6, border: '1px solid #cbd5e1',
                  background: '#f8fafc', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', color: '#0f172a',
                }}
              >
                {allSelected ? <CheckSquare size={15} /> : <Square size={15} />}
                {allSelected ? 'Hapus Semua' : 'Pilih Semua'}
              </button>
            </div>
            <div style={{ maxHeight: 260, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {recipientPool.map((u) => {
                const checked = selectedIds.includes(u.id);
                return (
                  <label
                    key={u.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '10px 12px', borderRadius: 8, cursor: 'pointer',
                      background: checked ? '#f0fdf4' : '#f8fafc',
                      border: `1.5px solid ${checked ? '#86efac' : '#e2e8f0'}`, fontSize: 14.5,
                    }}
                  >
                    <input type="checkbox" checked={checked} onChange={() => toggleRecipient(u.id)} style={{ width: 18, height: 18 }} />
                    <strong style={{ color: '#0f172a' }}>{u.name}</strong>
                    {u.roleLabel && (
                      <span style={{ fontSize: 12.5, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: '#e0f2fe', color: '#0369a1' }}>
                        {u.roleLabel}
                      </span>
                    )}
                    <span style={{ color: '#64748b', fontSize: 13.5 }}>({u.email})</span>
                  </label>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={loading || selectedIds.length === 0}
            onClick={handleComplete}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '14px 20px',
              borderRadius: 10,
              border: 'none',
              background: selectedIds.length === 0 ? '#94a3b8' : '#16a34a',
              color: '#fff',
              fontSize: 15.5,
              fontWeight: 700,
              cursor: loading ? 'wait' : selectedIds.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            <CheckCircle2 size={18} /> {loading ? 'Menyelesaikan...' : `Selesaikan Gelar Kasus & Sebar Legal Opinion (${selectedIds.length} Pengguna LKBH)`}
          </button>
        </div>
      )}

      {/* KEPALA LKBH: Tombol Hapus hanya tampil jika Legal Opinion belum keluar */}
      {showJadwalSection && role === 'KEPALA_LKBH' && !loFileUrl && stage !== 'GELAR_KASUS_SELESAI' && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            disabled={loading}
            onClick={handleDelete}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '10px 14px',
              borderRadius: 8,
              border: '1px solid #fecaca',
              background: '#fef2f2',
              color: '#b91c1c',
              fontSize: 14,
              fontWeight: 700,
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            <Trash2 size={16} /> Hapus Jadwal Gelar Kasus
          </button>
        </div>
      )}
    </div>
  );
}
