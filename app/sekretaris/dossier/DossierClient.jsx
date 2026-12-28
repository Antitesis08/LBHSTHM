'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, CheckCircle2, XCircle, ShieldCheck, RotateCcw, FileText, FolderArchive } from 'lucide-react';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';
import FileActionButtons from '../../../src/components/FileActionButtons';
import ZipDownloadButton from '../../../src/components/ZipDownloadButton';
import DossierFilesFilterPanel from '../../../src/components/DossierFilesFilterPanel';
import InlineNotice from '../../../src/components/InlineNotice';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import TaskStatusBadge from '../../../src/components/TaskStatusBadge';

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

  const pendingCount = cases.filter(
    (c) => !c.isArchived && c.lppmReport && c.lppmReport.syncStatus !== 'PERLU_PERBAIKAN'
  ).length;
  const archivedCount = cases.filter((c) => c.isArchived).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Sekretaris', href: '/sekretaris/dashboard' },
          { label: 'Verifikasi Akhir & Dossier' },
        ]}
        backHref="/sekretaris/dashboard"
      />

      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Verifikasi Akhir &amp; Buku Induk Dossier</h1>
          <p className="cust-page-sub">
            Periksa laporan akhir Petugas dan hasil anonimisasi Divisi Klinik Hukum, lalu terbitkan Nomor Dossier untuk pengarsipan resmi dan pencatatan LPPM STHM.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 14px',
              borderRadius: 999,
              background: 'var(--status-danger-bg)',
              border: '1px solid var(--status-danger-border)',
              color: 'var(--txt-danger)',
              fontSize: 'var(--fs-xs)',
              fontWeight: 700,
            }}
          >
            Siap ACC: {pendingCount}
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 14px',
              borderRadius: 999,
              background: 'var(--status-success-bg)',
              border: '1px solid var(--status-success-border)',
              color: 'var(--txt-success)',
              fontSize: 'var(--fs-xs)',
              fontWeight: 700,
            }}
          >
            Terarsip: {archivedCount}
          </span>
        </div>
      </div>

      <div className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '16px 22px',
            borderBottom: '1px solid var(--line)',
            background: 'var(--bg-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
            Daftar Perkara Penyelesaian &amp; Dossier ({cases.length})
          </h2>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
            Klik nama pemohon lalu buka Detail untuk menerbitkan Nomor Dossier
          </span>
        </div>

        <div style={{ padding: 18 }}>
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Info Ringkas Perkara */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                      gap: 10,
                      padding: 14,
                      borderRadius: 12,
                      background: 'var(--bg-subtle)',
                      border: '1px solid #E2DDD1',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Pemohon</div>
                      <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)', marginTop: 2 }}>{c.client?.name || '-'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Petugas</div>
                      <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)', marginTop: 2 }}>{c.consultant?.user?.name || '-'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Kategori</div>
                      <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)', marginTop: 2 }}>{c.categoryLabel}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Kelengkapan Berkas</div>
                      <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-muted)', marginTop: 2 }}>
                        {c.anonymizedDocuments?.length || 0} Anonim · {c.documents?.length || 0} Asli
                      </div>
                    </div>
                  </div>

                  {/* Status Terarsip */}
                  {c.isArchived && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 12,
                        padding: '14px 16px',
                        borderRadius: 12,
                        background: 'var(--status-success-bg)',
                        border: '1.5px solid var(--status-success-border)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <CheckCircle2 size={20} color="#15803D" />
                        <div>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-success)' }}>
                            Dossier Resmi Terarsip
                          </div>
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-success)', opacity: 0.9 }}>
                            Nomor Dossier: <strong>{c.dossierNumber}</strong>
                          </div>
                        </div>
                      </div>
                      <ZipDownloadButton
                        href={`/api/cases/${c.id}/dossier/download`}
                        defaultFileName={`Dossier_${(c.code || c.id).replace(/[^a-zA-Z0-9._-]/g, '_')}.zip`}
                        label="Unduh Dossier (ZIP)"
                        style={{
                          padding: '9px 15px',
                          borderRadius: 9,
                          fontSize: 'var(--fs-sm)',
                          background: 'var(--brand-primary)',
                          color: 'var(--txt-on-dark)',
                        }}
                      />
                    </div>
                  )}

                  {/* Tugas Utama: Penerbitan Nomor Dossier (Highlighted Task Tray) */}
                  {awaitingVerification && (
                    <div className="ui-task-tray">
                      <div className="ui-task-tray-label">
                        <span className="ui-task-tray-dot" />
                        TUGAS SEKRETARIS · PENERBITAN NOMOR DOSSIER
                      </div>
                      <div className="ui-task-card">
                        <div className="ui-task-card-head">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', width: '100%' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div className="ui-task-icon-box">
                                <FolderArchive size={16} />
                              </div>
                              <div>
                                <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                                  ACC Akhir &amp; Penomoran Dossier
                                </div>
                                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                                  Contoh format: <strong>{`DOSSIER/001/X/${new Date().getFullYear()}/LKBH-STHM`}</strong>
                                </div>
                              </div>
                            </div>
                            <TaskStatusBadge done={false} pendingLabel="Perlu Aksi" />
                          </div>
                        </div>

                        <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <input
                              type="text"
                              placeholder="Masukkan Nomor Dossier resmi..."
                              value={dossierNumbers[c.id] || ''}
                              onChange={(e) => setDossierNumbers((prev) => ({ ...prev, [c.id]: e.target.value }))}
                              style={{
                                padding: '10px 14px',
                                borderRadius: 9,
                                border: '1.5px solid var(--border-brand)',
                                fontSize: 'var(--fs-sm)',
                                minWidth: 240,
                                flex: 1,
                                background: 'var(--bg-card)',
                                color: 'var(--txt-primary)',
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleArchive(c.id)}
                              disabled={archivingId === c.id}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 7,
                                background: 'var(--brand-primary)',
                                color: 'var(--txt-on-dark)',
                                padding: '10px 16px',
                                borderRadius: 9,
                                fontSize: 'var(--fs-sm)',
                                fontWeight: 700,
                                border: 'none',
                                cursor: archivingId === c.id ? 'wait' : 'pointer',
                              }}
                            >
                              <Archive size={15} /> {archivingId === c.id ? 'Memproses...' : 'ACC Selesai & Terbitkan Dossier'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setRevisionOpenId(revisionOpenId === c.id ? null : c.id)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                background: 'var(--status-danger-bg)',
                                color: 'var(--txt-danger)',
                                padding: '10px 14px',
                                borderRadius: 9,
                                fontSize: 'var(--fs-sm)',
                                fontWeight: 700,
                                border: '1.5px solid var(--status-danger-border)',
                                cursor: 'pointer',
                              }}
                            >
                              <XCircle size={15} /> Kembalikan / Revisi
                            </button>
                          </div>

                          {revisionOpenId === c.id && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 12, borderTop: '1px dashed var(--border-strong)' }}>
                              <textarea
                                rows={3}
                                placeholder="Tuliskan catatan perbaikan untuk Divisi Klinik Hukum (anonimisasi) atau untuk Petugas (berkas penanganan perkara)..."
                                value={revisionNotes[c.id] || ''}
                                onChange={(e) => setRevisionNotes((prev) => ({ ...prev, [c.id]: e.target.value }))}
                                style={{
                                  width: '100%',
                                  padding: 11,
                                  borderRadius: 9,
                                  border: '1.5px solid var(--status-danger-border)',
                                  fontSize: 'var(--fs-sm)',
                                  boxSizing: 'border-box',
                                  background: 'var(--bg-card)',
                                }}
                              />
                              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  disabled={archivingId === c.id}
                                  onClick={() => handleReturn(c.id, 'REQUEST_REVISION')}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    padding: '8px 14px',
                                    borderRadius: 8,
                                    border: 'none',
                                    background: 'var(--status-danger-solid)',
                                    color: 'var(--txt-on-dark)',
                                    fontSize: 'var(--fs-sm)',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                >
                                  <RotateCcw size={14} /> Kembalikan ke Klinik Hukum
                                </button>
                                <button
                                  type="button"
                                  disabled={archivingId === c.id}
                                  onClick={() => handleReturn(c.id, 'RETURN_TO_CONSULTANT')}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    padding: '8px 14px',
                                    borderRadius: 8,
                                    border: 'none',
                                    background: '#7A5312',
                                    color: 'var(--txt-on-dark)',
                                    fontSize: 'var(--fs-sm)',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                >
                                  <RotateCcw size={14} /> Kembalikan ke Petugas
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  <InlineNotice
                    notice={caseNotices[c.id]}
                    onClear={() => setCaseNotices((prev) => ({ ...prev, [c.id]: null }))}
                    duration={5000}
                    style={{ marginBottom: 0 }}
                  />

                  {/* Ringkasan Laporan Akhir */}
                  {c.closingNotes && (
                    <div
                      style={{
                        padding: 14,
                        borderRadius: 11,
                        background: 'var(--bg-subtle)',
                        border: '1px solid #E2DDD1',
                        fontSize: 'var(--fs-sm)',
                        color: 'var(--txt-primary)',
                        lineHeight: 1.6,
                      }}
                    >
                      <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                        Ringkasan Laporan Akhir dari Petugas
                      </div>
                      {c.closingNotes}
                    </div>
                  )}

                  {/* Paket Anonimisasi dari Klinik Hukum */}
                  {c.lppmReport && (
                    <div
                      style={{
                        padding: 15,
                        borderRadius: 12,
                        background: 'var(--bg-tint-green)',
                        border: '1.5px solid var(--border-brand)',
                      }}
                    >
                      <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-brand)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 7 }}>
                        <ShieldCheck size={17} /> Paket Anonimisasi &amp; Data LPPM ({c.lppmReport.anonymizedCode})
                      </div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)', marginBottom: 4 }}>
                        <strong>Judul Kajian:</strong> {c.lppmReport.policyBriefTitle}
                      </div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', marginBottom: 12, lineHeight: 1.55 }}>
                        <strong>Ringkasan Anonim:</strong> {c.lppmReport.researchSummary}
                      </div>
                      <DossierFilesFilterPanel caseId={c.id} documents={c.anonymizedDocuments || []} />
                    </div>
                  )}

                  {/* Berkas Perkara Asli */}
                  {c.documents?.length > 0 && (
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 11, padding: 14 }}>
                      <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 7 }}>
                        <FileText size={15} color="#1F4E42" /> Berkas Perkara Asli ({c.documents.length})
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {c.documents.map((d) => (
                          <div
                            key={d.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 10,
                              flexWrap: 'wrap',
                              padding: '8px 10px',
                              borderRadius: 8,
                              background: 'var(--bg-subtle)',
                              border: '1px solid var(--border-subtle)',
                              fontSize: 'var(--fs-sm)',
                            }}
                          >
                            <span style={{ color: 'var(--txt-primary)', fontWeight: 600 }}>{d.fileName}</span>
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
    </div>
  );
}
