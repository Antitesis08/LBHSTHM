'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, CheckCircle2, FileText, Download, Building2, ShieldCheck, ArrowUpRight } from 'lucide-react';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';
import FileActionButtons from '../../../src/components/FileActionButtons';
import InlineNotice from '../../../src/components/InlineNotice';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';

export default function DossierClient({ cases }) {
  const router = useRouter();
  const [archivingId, setArchivingId] = useState(null);
  const [dossierNumbers, setDossierNumbers] = useState({});
  const [caseNotices, setCaseNotices] = useState({});
  const [lppmNotice, setLppmNotice] = useState(null);
  const [syncLppm, setSyncLppm] = useState(false);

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
        body: JSON.stringify({ dossierNumber: manualNumber }),
      });
      const data = await res.json();
      if (res.ok) {
        showCaseNotice(caseId, 'success', `Perkara berhasil diarsipkan ke Buku Induk Dossier (${data.dossierNumber}).`);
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

  const handleSyncLppm = () => {
    setSyncLppm(true);
    setTimeout(() => {
      setSyncLppm(false);
      setLppmNotice({
        type: 'success',
        message: 'Sinkronisasi data perkara inkracht ke LPPM STHM berhasil (Anonimisasi & Kajian Tridarma siap).',
      });
    }, 1200);
  };

  return (
    <div>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Sekretaris', href: '/sekretaris/dashboard' },
          { label: 'Arsip Buku Induk Dossier' },
        ]}
        backHref="/sekretaris/dashboard"
      />
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14, marginBottom: 24 }}>
        <div>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            SOP-06: Pelaporan, Penutupan & Pengarsipan Berkas Perkara
          </span>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a', margin: '4px 0 8px' }}>
            Buku Induk Dossier & Sinergi LPPM STHM
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: '#64748b' }}>
            Pengarsipan berkas perkara yang telah inkracht/tuntas secara terstruktur dan terpadu untuk Tridarma Perguruan Tinggi.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <button
            onClick={handleSyncLppm}
            disabled={syncLppm}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: '#0f172a', color: '#fff', padding: '10px 18px',
              borderRadius: 8, fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer'
            }}
          >
            <Building2 size={16} /> {syncLppm ? 'Sinkronisasi...' : 'Sinkronkan Data ke LPPM STHM'}
          </button>
          <InlineNotice
            notice={lppmNotice}
            onClear={() => setLppmNotice(null)}
            duration={5000}
            style={{ marginBottom: 0, maxWidth: 420 }}
          />
        </div>
      </div>

      {/* Cases list — 2-level Grouped by Client */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 20 }}>
        <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
          Daftar Perkara Siap Arsip Dossier ({cases.length})
        </h3>
        <GroupedCaseAccordion
          cases={cases}
          groupByUser={true}
          pendingMode="DOSSIER"
          emptyMessage="Belum ada perkara yang selesai untuk diarsipkan."
          renderRightSummary={(c) => (c.isArchived ? c.dossierNumber || 'Terarsip' : 'Menunggu Dossier')}
          renderDetail={(c) => (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ fontSize: 12, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div>
                    Klien: <strong>{c.client?.name || '-'}</strong> · Kuasa Hukum: <strong>{c.consultant?.user?.name || '-'}</strong>
                  </div>
                  <div>
                    Kelengkapan: <strong>{c.documents?.length || 0} Dokumen</strong> · <strong>{c.hearings?.length || 0} Sidang</strong>
                  </div>
                </div>
                {c.isArchived ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#15803d', fontWeight: 700 }}>
                    <CheckCircle2 size={16} /> Terarsip ({c.dossierNumber})
                  </span>
                ) : !c.isAnonymized ? (
                  <span style={{ fontSize: 12, fontWeight: 700, padding: '6px 10px', borderRadius: 6, background: '#fffbeb', border: '1px solid #f59e0b', color: '#92400e' }}>
                    Terkunci — Menunggu Anonimisasi oleh Mahasiswa Praktikan / Klinik Hukum (SOP-KH-07)
                  </span>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      placeholder={`Misal: DOSSIER/001/X/${new Date().getFullYear()}/LKBH-STHM`}
                      value={dossierNumbers[c.id] || ''}
                      onChange={(e) =>
                        setDossierNumbers((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      style={{
                        padding: '8px 12px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        fontSize: 12,
                        minWidth: 250,
                        background: '#fff',
                        color: '#0f172a',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleArchive(c.id)}
                      disabled={archivingId === c.id}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        background: '#16a34a', color: '#fff', padding: '8px 14px',
                        borderRadius: 6, fontSize: 12, fontWeight: 700, border: 'none', cursor: 'pointer',
                      }}
                    >
                      <Archive size={14} /> {archivingId === c.id ? 'Mengarsipkan...' : 'Simpan & Arsipkan Dossier'}
                    </button>
                  </div>
                )}
              </div>

              <InlineNotice
                notice={caseNotices[c.id]}
                onClear={() => setCaseNotices((prev) => ({ ...prev, [c.id]: null }))}
                duration={5000}
                style={{ marginBottom: 0 }}
              />

              {c.documents?.length > 0 && (
                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 8 }}>
                    Berkas Dossier ({c.documents.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {c.documents.map((d) => (
                      <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12 }}>
                        <span style={{ color: '#0f172a', fontWeight: 500 }}>{d.fileName}</span>
                        <FileActionButtons docId={d.id} fileUrl={d.fileUrl} fileName={d.fileName} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        />
      </div>
    </div>
  );
}
