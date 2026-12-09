'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, XCircle, FileText, Clock, Send } from 'lucide-react';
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
      showInvNotice('Nomor surat undangan wajib diisi minimal 5 karakter (contoh: B/012/LKBH-STHM/XII/2026).', 'error');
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
      router.refresh();
    } catch (err) {
      showNotice(err.message || 'Terjadi kesalahan koneksi.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Sekretaris', href: '/sekretaris/dashboard' },
          { label: 'Validasi Berkas & No. Undangan' },
        ]}
        backHref="/sekretaris/dashboard"
      />
      <div style={{ marginBottom: 24 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          SOP-01: Validasi Berkas Permohonan oleh Sekretaris
        </span>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a', margin: '4px 0 8px' }}>
          Validasi Kelengkapan Berkas Permohonan
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: '#64748b' }}>
          Periksa kelengkapan dan kesesuaian dokumen pemohon. Berkas yang sesuai diteruskan ke Kepala LKBH untuk keputusan Gelar Kasus (penentuan jalur Litigasi atau Non-Litigasi dilakukan setelah Gelar Kasus); jika kurang/salah, kembalikan pesan perbaikan ke klien.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 20, alignItems: 'start' }}>
        <ClientCaseSelector
          cases={cases}
          selectedCaseId={selectedCase?.id}
          onSelectCase={handleSelectCase}
          isPendingFn={(c) => c.status === 'DIAJUKAN'}
          title="Klien Menunggu Validasi"
          emptyText="Tidak ada permohonan yang menunggu validasi berkas."
          accentColor="#16a34a"
          accentBg="#f0fdf4"
          renderCaseBadge={(c) => (
            <span style={{ fontSize: 10.5, padding: '2px 8px', borderRadius: 999, background: c.status === 'MENUNGGU_DOKUMEN' ? '#fee2e2' : '#fef3c7', color: c.status === 'MENUNGGU_DOKUMEN' ? '#991b1b' : '#92400e', fontWeight: 700 }}>
              {c.status === 'MENUNGGU_DOKUMEN' ? 'Menunggu Perbaikan' : 'Baru Diajukan'}
            </span>
          )}
          renderCaseMeta={(c) => `${c.documents?.length || 0} dokumen terlampir`}
        />

        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 22 }}>
          {!selectedCase ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8', fontSize: 13 }}>
              Klik nama klien di sebelah kiri untuk membuka daftar kasusnya, lalu pilih kasus yang ingin divalidasi.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>{selectedCase.code}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}>
                    Pemohon: {selectedCase.client?.name || '-'}
                  </span>
                </div>
                <h2 style={{ margin: '4px 0', fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{selectedCase.title}</h2>
                <p style={{ margin: 0, fontSize: 13, color: '#475569', lineHeight: 1.5 }}>{selectedCase.description}</p>
              </div>

              <div style={{ padding: 14, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FileText size={15} /> Dokumen Lampiran Klien ({selectedCase.documents?.length || 0})
                </div>
                <p style={{ margin: '0 0 10px', fontSize: 11, color: '#64748b' }}>
                  Centang berkas di bawah jika tidak sesuai / perlu direvisi oleh klien.
                </p>
                {selectedCase.documents?.length === 0 ? (
                  <div style={{ fontSize: 12, color: '#b91c1c' }}>Belum ada dokumen yang diunggah klien.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {selectedCase.documents.map((d) => {
                      const isFlagged = flaggedFiles.includes(d.fileName);
                      return (
                        <div
                          key={d.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            flexWrap: 'wrap',
                            padding: '8px 10px',
                            background: isFlagged ? '#fef2f2' : '#fff',
                            borderRadius: 6,
                            border: `1px solid ${isFlagged ? '#fca5a5' : '#e2e8f0'}`,
                          }}
                        >
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', minWidth: 0, flex: 1 }}>
                            <input
                              type="checkbox"
                              checked={isFlagged}
                              onChange={() => toggleFlaggedFile(d.fileName)}
                              style={{ accentColor: '#dc2626', width: 15, height: 15, flexShrink: 0 }}
                            />
                            <span style={{ fontSize: 12, fontWeight: 600, color: isFlagged ? '#991b1b' : '#0f172a', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {d.fileName}
                            </span>
                            {isFlagged && (
                              <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: '#dc2626', color: '#fff', flexShrink: 0 }}>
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
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px dashed #cbd5e1' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                    Tandai jika ada berkas wajib yang belum dilampirkan (kurang):
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {MISSING_DOC_OPTIONS.map((opt) => {
                      const checked = flaggedFiles.includes(opt);
                      return (
                        <label
                          key={opt}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '4px 9px',
                            borderRadius: 6,
                            cursor: 'pointer',
                            background: checked ? '#fee2e2' : '#fff',
                            color: checked ? '#991b1b' : '#334155',
                            border: `1px solid ${checked ? '#fca5a5' : '#cbd5e1'}`,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleFlaggedFile(opt)}
                            style={{ accentColor: '#dc2626' }}
                          />
                          {opt}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {flaggedFiles.length > 0 && (
                <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', fontSize: 12, fontWeight: 600 }}>
                  {flaggedFiles.length} berkas sedang dicentang perlu revisi/kurang — tidak dapat mengirim ke Ketua LKBH selama masih ada centang aktif.
                </div>
              )}

              {/* Penomoran Surat Undangan Gelar Kasus oleh Sekretaris (sebelum Kepala LKBH menerbitkan undangan) */}
              <div style={{ padding: 14, borderRadius: 10, background: '#f0f9ff', border: '1px solid #bae6fd', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0369a1' }}>
                  Penomoran Surat Undangan Gelar Kasus (Wajib Tersedia Sebelum Surat Dikeluarkan Kepala LKBH)
                </div>
                <div style={{ fontSize: 12, color: '#0c4a6e' }}>
                  Masukkan nomor surat undangan resmi untuk para pejabat (bukan generate otomatis). Nomor ini akan otomatis tampil pada Surat Undangan Kepala LKBH.
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    value={invitationNumber}
                    onChange={(e) => setInvitationNumber(e.target.value)}
                    placeholder="Contoh: B/012/LKBH-STHM/XII/2026"
                    style={{ flex: 1, minWidth: 220, padding: '8px 10px', borderRadius: 7, border: '1px solid #7dd3fc', fontSize: 13, background: '#fff' }}
                  />
                  <button
                    type="button"
                    disabled={savingInvNo}
                    onClick={handleSaveInvitationNumber}
                    style={{ padding: '8px 14px', borderRadius: 7, border: 'none', background: '#0369a1', color: '#fff', fontSize: 12.5, fontWeight: 700, cursor: savingInvNo ? 'wait' : 'pointer' }}
                  >
                    {savingInvNo ? 'Menyimpan...' : 'Simpan No. Surat Undangan'}
                  </button>
                </div>
                <InlineNotice notice={invNotice} style={{ marginTop: 2 }} />
              </div>

              <InlineNotice notice={notice} style={{ marginTop: 0 }} />

              {!selectedCase.invitationNumber && (
                <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fffbeb', border: '1px solid #f59e0b', color: '#92400e', fontSize: 12, fontWeight: 600 }}>
                  Simpan Nomor Surat Undangan Gelar Kasus di atas terlebih dahulu untuk membuka tombol ACC dokumen.
                </div>
              )}

              <button
                type="button"
                disabled={loading || !selectedCase.invitationNumber || flaggedFiles.length > 0}
                onClick={() => handleValidate('VALID')}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  padding: '12px 16px', borderRadius: 8, border: 'none',
                  background: !selectedCase.invitationNumber || flaggedFiles.length > 0 ? '#94a3b8' : '#16a34a',
                  color: '#fff', fontSize: 13, fontWeight: 700,
                  cursor: loading ? 'wait' : !selectedCase.invitationNumber || flaggedFiles.length > 0 ? 'not-allowed' : 'pointer',
                }}
              >
                <CheckCircle2 size={16} /> Berkas Sesuai → Kirim ke Kepala LKBH (Keputusan Gelar Kasus)
              </button>

              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#991b1b' }}>
                  Jika Dokumen Kurang / Salah — Pesan Pengembalian ke Klien:
                  <textarea
                    rows={3}
                    value={returnNotes}
                    onChange={(e) => setReturnNotes(filterSafeTextInput(e.target.value, (m) => showNotice(m, 'error')))}
                    placeholder="Contoh: Lampiran KTP kurang jelas dan Surat Keterangan Tidak Mampu belum dilampirkan."
                    style={{ padding: 10, borderRadius: 8, border: '1px solid #fecaca', fontSize: 13 }}
                  />
                  <span style={{ fontSize: 11, fontWeight: 500, color: '#64748b' }}>
                    Minimal 10 karakter ({returnNotes.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
                  </span>
                </label>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleValidate('INVALID')}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    padding: '11px 16px', borderRadius: 8, border: '1px solid #dc2626',
                    background: '#fef2f2', color: '#b91c1c', fontSize: 13, fontWeight: 700, cursor: loading ? 'wait' : 'pointer',
                  }}
                >
                  <XCircle size={16} /> Kembalikan ke Klien (Dokumen Kurang / Salah)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
