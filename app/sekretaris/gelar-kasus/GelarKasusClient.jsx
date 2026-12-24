'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, XCircle, FileText } from 'lucide-react';
import FileActionButtons from '../../../src/components/FileActionButtons';
import ClientCaseSelector from '../../../src/components/ClientCaseSelector';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';
import { parseRevisionInfo } from '../../../lib/docRevisionHelper';
import InlineNotice from '../../../src/components/InlineNotice';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';

const MISSING_DOC_OPTIONS = [
  'Formulir Bantuan Hukum (Lampiran E — Formulir 1)',
  'KTP / Identitas Pemohon',
  'SKTM / Bukti Tidak Mampu',
  'Surat Kronologi Perkara',
  'Bukti Pendukung Lainnya',
];

export default function GelarKasusClient({ cases }) {
  const router = useRouter();
  const [selectedCase, setSelectedCase] = useState(null);
  const [flaggedFiles, setFlaggedFiles] = useState([]);
  const [returnNotes, setReturnNotes] = useState('');
  const [invitationNumber, setInvitationNumber] = useState('');
  const [savingInvNo, setSavingInvNo] = useState(false);
  const [invNotice, setInvNotice] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });

  const showNotice = (text, type = 'info') => {
    setNotice({ text, type });
    setTimeout(() => setNotice({ type: '', text: '' }), 5000);
  };

  const showInvNotice = (text, type = 'success') => {
    setInvNotice({ text, type });
    setTimeout(() => setInvNotice({ type: '', text: '' }), 5000);
  };

  const handleSelectCase = (c) => {
    setSelectedCase(c);
    const rev = parseRevisionInfo(c.rejectionReason || '');
    setFlaggedFiles(rev.flaggedFiles);
    setReturnNotes(rev.notes);
    setInvitationNumber(c.invitationNumber || '');
  };

  const handleSaveInvitationNumber = async () => {
    if (!selectedCase) return;
    if (invitationNumber.trim().length < 5) {
      showInvNotice('Nomor surat undangan wajib diisi minimal 5 karakter (contoh: 012/LKBH-STHM/XII/2026).', 'error');
      return;
    }
    setSavingInvNo(true);
    try {
      const res = await fetch(`/api/cases/${selectedCase.id}/invitation-number`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invitationNumber: invitationNumber.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan nomor surat undangan.');
      setSelectedCase((prev) => (prev ? { ...prev, invitationNumber: data.case.invitationNumber } : prev));
      showInvNotice(data.message, 'success');
      router.refresh();
    } catch (err) {
      showInvNotice(err.message || 'Terjadi kesalahan koneksi.', 'error');
    } finally {
      setSavingInvNo(false);
    }
  };

  const toggleFlaggedFile = (label) => {
    setFlaggedFiles((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handleValidate = async (decision) => {
    if (!selectedCase) return;
    if (decision === 'VALID' && (!selectedCase.invitationNumber || selectedCase.invitationNumber.trim().length < 5)) {
      const msg = 'Wajib menyimpan Nomor Surat Undangan Gelar Kasus terlebih dahulu sebelum melakukan ACC dokumen.';
      showValidationAlert(msg);
      showNotice(msg, 'error');
      return;
    }
    if (decision === 'VALID' && flaggedFiles.length > 0) {
      const msg =
        'Tidak dapat mengirim ke Ketua LKBH karena masih ada berkas yang dicentang perlu revisi atau kurang. Hilangkan semua centang terlebih dahulu jika berkas sudah sesuai, atau klik Kembalikan ke Klien.';
      showValidationAlert(msg);
      showNotice(msg, 'error');
      return;
    }
    if (decision === 'INVALID') {
      const notesErr = validateSafeText(returnNotes, { label: 'Pesan pengembalian dokumen', minLength: 10 });
      if (notesErr) {
        showValidationAlert(notesErr);
        showNotice(notesErr, 'error');
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/cases/${selectedCase.id}/validate-docs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          notes: decision === 'INVALID' ? returnNotes.trim() : undefined,
          flaggedFiles: decision === 'INVALID' ? flaggedFiles : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan validasi berkas.');

      showNotice(data.message || 'Validasi berkas berhasil disimpan.', 'success');
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      setSelectedCase(null);
      router.refresh();
    } catch (err) {
      showNotice(err.message || 'Terjadi kesalahan koneksi.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const isAlreadySentToKepala = selectedCase
    ? !['DIAJUKAN', 'MENUNGGU_DOKUMEN'].includes(selectedCase.status)
    : false;

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', paddingBottom: 48 }}>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Sekretaris', href: '/sekretaris/dashboard' },
          { label: 'Validasi Berkas & No. Undangan' },
        ]}
        backHref="/sekretaris/dashboard"
      />

      <div style={{ marginBottom: 24 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
          SOP-01 · Validasi berkas permohonan oleh Sekretaris
        </span>
        <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, color: 'var(--ink)', margin: '6px 0 8px', letterSpacing: '-0.02em' }}>
          Validasi Kelengkapan Berkas Permohonan
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)', lineHeight: 1.6 }}>
          {!selectedCase
            ? 'Langkah 1: Pilih nama klien dan kasus yang akan diperiksa.'
            : 'Langkah 2: Periksa kelengkapan berkas pemohon dan tetapkan nomor surat undangan.'}
        </p>
      </div>

      {/* LANGKAH 1: Hanya tampilkan daftar klien & kasus */}
      {!selectedCase ? (
        <ClientCaseSelector
          cases={cases}
          selectedCaseId={null}
          onSelectCase={handleSelectCase}
          isPendingFn={(c) => c.status === 'DIAJUKAN'}
          title="Klien Menunggu Validasi"
          emptyText="Tidak ada permohonan yang menunggu validasi berkas."
          accentColor="#16a34a"
          accentBg="#f0fdf4"
          large={true}
          renderCaseBadge={(c) => {
            const isVerified = c.status === 'DIVERIFIKASI';
            const isWaitFix = c.status === 'MENUNGGU_DOKUMEN';
            return (
              <span
                style={{
                  fontSize: 13,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: isVerified ? '#dcfce7' : isWaitFix ? '#fee2e2' : '#fef3c7',
                  color: isVerified ? '#166534' : isWaitFix ? '#991b1b' : '#92400e',
                  fontWeight: 700,
                }}
              >
                {isVerified ? 'Sudah Divalidasi' : isWaitFix ? 'Menunggu Perbaikan' : 'Baru Diajukan'}
              </span>
            );
          }}
          renderCaseMeta={(c) => `${c.documents?.length || 0} dokumen terlampir`}
        />
      ) : (
        /* LANGKAH 2: Detail kasus & form validasi ukuran besar */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <button
              type="button"
              onClick={() => setSelectedCase(null)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 16px',
                borderRadius: 8,
                border: '1.5px solid #cbd5e1',
                background: '#fff',
                color: '#0f172a',
                fontSize: 15,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={18} /> Kembali ke Daftar Klien
            </button>
          </div>

          <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 26, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                <span style={{ fontSize: 14.5, fontWeight: 700, color: '#475569' }}>{selectedCase.code}</span>
                <span style={{ fontSize: 14, fontWeight: 700, padding: '4px 12px', borderRadius: 999, background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}>
                  Pemohon: {selectedCase.client?.name || '-'}
                </span>
              </div>
              <h2 style={{ margin: '6px 0 8px', fontSize: 22, fontWeight: 800, color: '#0f172a' }}>{selectedCase.title}</h2>
              <p style={{ margin: 0, fontSize: 15.5, color: '#334155', lineHeight: 1.6 }}>{selectedCase.description}</p>
            </div>

            <div style={{ padding: 18, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8, color: '#0f172a' }}>
                <FileText size={18} /> Dokumen Lampiran Klien ({selectedCase.documents?.length || 0})
              </div>
              {!isAlreadySentToKepala && (
                <p style={{ margin: '0 0 12px', fontSize: 14, color: '#475569' }}>
                  Centang berkas di bawah jika tidak sesuai / perlu direvisi oleh klien.
                </p>
              )}
              {selectedCase.documents?.length === 0 ? (
                <div style={{ fontSize: 14.5, color: '#b91c1c', fontWeight: 600 }}>Belum ada dokumen yang diunggah klien.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {selectedCase.documents.map((d) => {
                    const isFlagged = !isAlreadySentToKepala && flaggedFiles.includes(d.fileName);
                    return (
                      <div
                        key={d.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 12,
                          flexWrap: 'wrap',
                          padding: '12px 14px',
                          background: isFlagged ? '#fef2f2' : '#fff',
                          borderRadius: 8,
                          border: `1.5px solid ${isFlagged ? '#fca5a5' : '#cbd5e1'}`,
                        }}
                      >
                        <label style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: isAlreadySentToKepala ? 'default' : 'pointer', minWidth: 0, flex: 1 }}>
                          {!isAlreadySentToKepala && (
                            <input
                              type="checkbox"
                              checked={isFlagged}
                              onChange={() => toggleFlaggedFile(d.fileName)}
                              style={{ accentColor: '#dc2626', width: 20, height: 20, flexShrink: 0 }}
                            />
                          )}
                          <span style={{ fontSize: 15, fontWeight: 600, color: isFlagged ? '#991b1b' : '#0f172a', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {d.fileName}
                          </span>
                          {isFlagged && (
                            <span style={{ fontSize: 12.5, fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: '#dc2626', color: '#fff', flexShrink: 0 }}>
                              Perlu Revisi
                            </span>
                          )}
                        </label>
                        <FileActionButtons
                          docId={d.id}
                          fileUrl={d.fileUrl}
                          fileName={d.fileName}
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Pilihan dokumen yang belum diunggah / kurang */}
              {!isAlreadySentToKepala && (
                <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px dashed #cbd5e1' }}>
                  <div style={{ fontSize: 14.5, fontWeight: 700, color: '#334155', marginBottom: 10 }}>
                    Tandai jika ada berkas wajib yang belum dilampirkan (kurang):
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {MISSING_DOC_OPTIONS.map((opt) => {
                      const checked = flaggedFiles.includes(opt);
                      return (
                        <label
                          key={opt}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: 14,
                            fontWeight: 600,
                            padding: '8px 12px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            background: checked ? '#fee2e2' : '#fff',
                            color: checked ? '#991b1b' : '#1e293b',
                            border: `1.5px solid ${checked ? '#fca5a5' : '#cbd5e1'}`,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleFlaggedFile(opt)}
                            style={{ accentColor: '#dc2626', width: 18, height: 18 }}
                          />
                          {opt}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {!isAlreadySentToKepala && flaggedFiles.length > 0 && (
              <div style={{ padding: '12px 14px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', fontSize: 14, fontWeight: 600 }}>
                {flaggedFiles.length} berkas sedang dicentang perlu revisi/kurang — tidak dapat mengirim ke Ketua LKBH selama masih ada centang aktif.
              </div>
            )}

            {/* Penomoran Surat Undangan Gelar Kasus oleh Sekretaris */}
            <div style={{ padding: 18, borderRadius: 10, background: '#f0f9ff', border: '1px solid #bae6fd', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#0369a1' }}>
                Penomoran Surat Undangan Gelar Kasus (Wajib Tersedia Sebelum Surat Dikeluarkan Kepala LKBH)
              </div>
              <div style={{ fontSize: 14.5, color: '#0c4a6e' }}>
                Masukkan nomor surat undangan
              </div>
              <div style={{ fontSize: 13.5, color: '#475569' }}>
                Contoh: <strong>012/LKBH-STHM/XII/2026</strong>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={invitationNumber}
                  onChange={(e) => setInvitationNumber(e.target.value)}
                  placeholder="No. Surat Undangan"
                  style={{ flex: 1, minWidth: 240, padding: '12px 14px', borderRadius: 8, border: '1.5px solid #7dd3fc', fontSize: 15, background: '#fff' }}
                />
                <button
                  type="button"
                  disabled={savingInvNo}
                  onClick={handleSaveInvitationNumber}
                  style={{ padding: '12px 20px', borderRadius: 8, border: 'none', background: '#0369a1', color: '#fff', fontSize: 15, fontWeight: 700, cursor: savingInvNo ? 'wait' : 'pointer' }}
                >
                  {savingInvNo ? 'Menyimpan...' : 'Simpan No. Surat Undangan'}
                </button>
              </div>
              <InlineNotice notice={invNotice} style={{ marginTop: 2 }} />
            </div>

            <InlineNotice notice={notice} style={{ marginTop: 0 }} />

            {isAlreadySentToKepala ? (
              <div style={{ padding: '14px 16px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #86efac', color: '#166534', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircle2 size={20} /> Berkas sudah divalidasi (ACC) dan diteruskan ke Kepala LKBH.
              </div>
            ) : (
              <>
                {!selectedCase.invitationNumber && (
                  <div style={{ padding: '12px 14px', borderRadius: 8, background: '#fffbeb', border: '1px solid #f59e0b', color: '#92400e', fontSize: 14, fontWeight: 600 }}>
                    Simpan Nomor Surat Undangan Gelar Kasus di atas terlebih dahulu untuk membuka tombol ACC dokumen.
                  </div>
                )}

                <button
                  type="button"
                  disabled={loading || !selectedCase.invitationNumber || flaggedFiles.length > 0}
                  onClick={() => handleValidate('VALID')}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                    padding: '15px 20px', borderRadius: 10, border: 'none',
                    background: !selectedCase.invitationNumber || flaggedFiles.length > 0 ? '#94a3b8' : '#16a34a',
                    color: '#fff', fontSize: 16, fontWeight: 700,
                    cursor: loading ? 'wait' : !selectedCase.invitationNumber || flaggedFiles.length > 0 ? 'not-allowed' : 'pointer',
                  }}
                >
                  <CheckCircle2 size={20} /> Berkas Sesuai → Kirim ke Kepala LKBH (Keputusan Gelar Kasus)
                </button>

                <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 15, fontWeight: 700, color: '#991b1b' }}>
                    Jika Dokumen Kurang / Salah — Pesan Pengembalian ke Klien:
                    <textarea
                      rows={3}
                      value={returnNotes}
                      onChange={(e) => setReturnNotes(filterSafeTextInput(e.target.value, (m) => showNotice(m, 'error')))}
                      placeholder="Contoh: Lampiran KTP kurang jelas dan Surat Keterangan Tidak Mampu belum dilampirkan."
                      style={{ padding: 12, borderRadius: 8, border: '1.5px solid #fecaca', fontSize: 15 }}
                    />
                    <span style={{ fontSize: 13.5, fontWeight: 500, color: '#475569' }}>
                      Minimal 10 karakter ({returnNotes.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
                    </span>
                  </label>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleValidate('INVALID')}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                      padding: '14px 20px', borderRadius: 10, border: '1.5px solid #dc2626',
                      background: '#fef2f2', color: '#b91c1c', fontSize: 15.5, fontWeight: 700, cursor: loading ? 'wait' : 'pointer',
                    }}
                  >
                    <XCircle size={20} /> Kembalikan ke Klien (Dokumen Kurang / Salah)
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
