'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, CheckCircle2, XCircle, ShieldCheck, RotateCcw } from 'lucide-react';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';
import FileActionButtons from '../../../src/components/FileActionButtons';
import ZipDownloadButton from '../../../src/components/ZipDownloadButton';
import DossierFilesFilterPanel from '../../../src/components/DossierFilesFilterPanel';
import InlineNotice from '../../../src/components/InlineNotice';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';

export default function DossierClient({ cases }) {
  const router = useRouter();
  const [archivingId, setArchivingId] = useState(null);
  const [dossierNumbers, setDossierNumbers] = useState({});
  const [revisionOpenId, setRevisionOpenId] = useState(null);
  const [revisionNotes, setRevisionNotes] = useState({});
  const [caseNotices, setCaseNotices] = useState({});

  const showCaseNotice = (caseId, type, message) => {
    setCaseNotices((prev) => ({ ...prev, [caseId]: { type, message, ts: Date.now() } }));
  };

  const handleArchive = async (caseId) => {
    const manualNumber = (dossierNumbers[caseId] || '').trim();
    if (manualNumber.length < 5) {
      showCaseNotice(caseId, 'error', 'Nomor Dossier wajib diisi secara manual (minimal 5 karakter).');
      return;
    }

    setArchivingId(caseId);
    try {
      const res = await fetch(`/api/cases/${caseId}/dossier`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'APPROVE', dossierNumber: manualNumber }),
      });
      const data = await res.json();
      if (res.ok) {
        showCaseNotice(caseId, 'success', data.message || `Dossier (${data.dossierNumber}) di-ACC dan masuk data LPPM.`);
        window.dispatchEvent(new Event('lbh:refresh-badges'));
        router.refresh();
      } else {
        showCaseNotice(caseId, 'error', data.error || 'Gagal mengarsipkan dossier.');
      }
    } catch {
      showCaseNotice(caseId, 'error', 'Terjadi kesalahan jaringan.');
    } finally {
      setArchivingId(null);
    }
  };

  const handleReturn = async (caseId, action) => {
    const notes = (revisionNotes[caseId] || '').trim();
    if (notes.length < 5) {
      showCaseNotice(caseId, 'error', 'Catatan perbaikan wajib diisi minimal 5 karakter.');
      return;
    }

    setArchivingId(caseId);
    try {
      const res = await fetch(`/api/cases/${caseId}/dossier`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reviewNotes: notes }),
      });
      const data = await res.json();
      if (res.ok) {
        showCaseNotice(
          caseId,
          'info',
          data.message ||
            (action === 'RETURN_TO_CONSULTANT'
              ? 'Dikembalikan ke Petugas untuk perbaikan berkas.'
              : 'Dikembalikan ke Divisi Klinik Hukum untuk perbaikan anonimisasi.')
        );
        setRevisionOpenId(null);
        window.dispatchEvent(new Event('lbh:refresh-badges'));
        router.refresh();
      } else {
        showCaseNotice(caseId, 'error', data.error || 'Gagal mengembalikan perkara.');
      }
    } catch {
      showCaseNotice(caseId, 'error', 'Terjadi kesalahan jaringan.');
    } finally {
      setArchivingId(null);
    }
  };

  return (
    <div>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Sekretaris', href: '/sekretaris/dashboard' },
          { label: 'Verifikasi Akhir & Dossier' },
        ]}
        backHref="/sekretaris/dashboard"
      />

      <div style={{ marginBottom: 24 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
          SOP-06 · Verifikasi akhir, anonimisasi dossier &amp; LPPM STHM
        </span>
        <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, color: 'var(--ink)', margin: '6px 0 8px', letterSpacing: '-0.02em' }}>
          Verifikasi Akhir &amp; Buku Induk Dossier
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
          Periksa ringkasan akhir Petugas serta hasil anonimisasi dokumen dari Divisi Klinik Hukum. Jika sudah sesuai, berikan ACC dan Nomor Dossier untuk menyelesaikan perkara, pengarsipan Dossier, dan pencatatan LPPM STHM.
        </p>
      </div>

      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 20 }}>
        <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
          Daftar Perkara Penyelesaian &amp; Dossier ({cases.length})
        </h3>
        <GroupedCaseAccordion
          cases={cases}
          groupByUser={true}
          pendingMode="DOSSIER"
          emptyMessage="Belum ada berkas hasil anonimisasi dari Divisi Klinik Hukum yang siap diverifikasi & dimasukkan ke Dossier."
          renderRightSummary={(c) => {
            if (c.isArchived) return c.dossierNumber || 'Terarsip';
            if (c.lppmReport) return 'Siap ACC & Dossier';
            return 'Terarsip';
          }}
          renderDetail={(c) => {
            const awaitingVerification =
              !c.isArchived &&
              c.lppmReport &&
              c.lppmReport.syncStatus !== 'PERLU_PERBAIKAN';

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div style={{ fontSize: 13.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div>
                      Klien: <strong>{c.client?.name || '-'}</strong> · Petugas: <strong>{c.consultant?.user?.name || '-'}</strong> · Kategori: <strong>{c.categoryLabel}</strong>
                    </div>
                    <div>
                      Dokumen Anonim: <strong>{c.anonymizedDocuments?.length || 0} berkas</strong> · Dokumen Asli: <strong>{c.documents?.length || 0} berkas</strong>
                    </div>
                  </div>

                  {c.isArchived ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, color: '#15803d', fontWeight: 700 }}>
                        <CheckCircle2 size={16} /> Terarsip ({c.dossierNumber})
                      </span>
                      <ZipDownloadButton
                        href={`/api/cases/${c.id}/dossier/download`}
                        defaultFileName={`Dossier_${(c.code || c.id).replace(/[^a-zA-Z0-9._-]/g, '_')}.zip`}
                        label="Unduh Dossier (ZIP)"
                        style={{ padding: '8px 14px', borderRadius: 7, fontSize: 13 }}
                      />
                    </div>
                  ) : null}
                </div>

                {c.closingNotes && (
                  <div style={{ padding: 12, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 13.5, color: '#1e293b', lineHeight: 1.55 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                      Ringkasan Laporan Akhir dari Petugas:
                    </div>
                    {c.closingNotes}
                  </div>
                )}

                {/* Review Anonymized Submission from Klinik Hukum */}
                {c.lppmReport && (
                  <div style={{ padding: 14, borderRadius: 8, background: '#f0fdfa', border: '1px solid #99f6e4' }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f766e', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <ShieldCheck size={16} /> Paket Anonimisasi &amp; Data LPPM ({c.lppmReport.anonymizedCode})
                    </div>
                    <div style={{ fontSize: 13, color: '#0f172a', marginBottom: 4 }}>
                      <strong>Judul Kajian:</strong> {c.lppmReport.policyBriefTitle}
                    </div>
                    <div style={{ fontSize: 13, color: '#334155', marginBottom: 10 }}>
                      <strong>Ringkasan Anonim:</strong> {c.lppmReport.researchSummary}
                    </div>
                    <DossierFilesFilterPanel caseId={c.id} documents={c.anonymizedDocuments || []} />
                  </div>
                )}

                {awaitingVerification && (
                  <div style={{ padding: 14, borderRadius: 8, background: '#f8fafc', border: '1px solid #cbd5e1', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>No. Dossier</div>
                      <div style={{ fontSize: 12.5, color: '#475569' }}>
                        Contoh: <strong>{`DOSSIER/001/X/${new Date().getFullYear()}/LKBH-STHM`}</strong>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        placeholder="No. Dossier"
                        value={dossierNumbers[c.id] || ''}
                        onChange={(e) => setDossierNumbers((prev) => ({ ...prev, [c.id]: e.target.value }))}
                        style={{ padding: '10px 12px', borderRadius: 6, border: '1.5px solid #cbd5e1', fontSize: 13.5, minWidth: 260, flex: 1, background: '#fff' }}
                      />
                      <button
                        type="button"
                        onClick={() => handleArchive(c.id)}
                        disabled={archivingId === c.id}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          background: '#16a34a', color: '#fff', padding: '10px 16px',
                          borderRadius: 6, fontSize: 13.5, fontWeight: 700, border: 'none', cursor: 'pointer',
                        }}
                      >
                        <Archive size={15} /> {archivingId === c.id ? 'Memproses...' : 'ACC Selesai & Terbitkan Dossier'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRevisionOpenId(revisionOpenId === c.id ? null : c.id)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          background: '#fef2f2', color: '#dc2626', padding: '10px 14px',
                          borderRadius: 6, fontSize: 13.5, fontWeight: 700, border: '1px solid #dc2626', cursor: 'pointer',
                        }}
                      >
                        <XCircle size={15} /> Kembalikan / Revisi
                      </button>
                    </div>

                    {revisionOpenId === c.id && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 10, borderTop: '1px dashed #cbd5e1' }}>
                        <textarea
                          rows={3}
                          placeholder="Tuliskan catatan perbaikan untuk Divisi Klinik Hukum (anonimisasi) atau untuk Petugas (berkas penanganan perkara)..."
                          value={revisionNotes[c.id] || ''}
                          onChange={(e) => setRevisionNotes((prev) => ({ ...prev, [c.id]: e.target.value }))}
                          style={{ width: '100%', padding: 10, borderRadius: 6, border: '1px solid #fca5a5', fontSize: 13.5, boxSizing: 'border-box' }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            disabled={archivingId === c.id}
                            onClick={() => handleReturn(c.id, 'REQUEST_REVISION')}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 6, border: 'none', background: '#dc2626', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
                          >
                            <RotateCcw size={14} /> Kembalikan ke Klinik Hukum
                          </button>
                          <button
                            type="button"
                            disabled={archivingId === c.id}
                            onClick={() => handleReturn(c.id, 'RETURN_TO_CONSULTANT')}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 6, border: 'none', background: '#b45309', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
                          >
                            <RotateCcw size={14} /> Kembalikan ke Petugas
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <InlineNotice
                  notice={caseNotices[c.id]}
                  onClear={() => setCaseNotices((prev) => ({ ...prev, [c.id]: null }))}
                  duration={5000}
                  style={{ marginBottom: 0 }}
                />

                {c.documents?.length > 0 && (
                  <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 8 }}>
                      Berkas Perkara Asli ({c.documents.length})
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {c.documents.map((d) => (
                        <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 13 }}>
                          <span style={{ color: '#0f172a', fontWeight: 500 }}>{d.fileName}</span>
                          <FileActionButtons docId={d.id} fileUrl={d.fileUrl} fileName={d.fileName} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          }}
        />
      </div>
    </div>
  );
}
