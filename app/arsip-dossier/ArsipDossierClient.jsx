'use client';

import { useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Scale,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import ZipDownloadButton from '../../src/components/ZipDownloadButton';
import DossierFilesFilterPanel from '../../src/components/DossierFilesFilterPanel';

function formatTanggal(iso) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return '-';
  }
}

export default function ArsipDossierClient({ dossiers = [] }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dossiers.filter((d) => {
      if (categoryFilter !== 'ALL' && d.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        String(d.dossierNumber || '').toLowerCase().includes(q) ||
        String(d.code || '').toLowerCase().includes(q) ||
        String(d.anonymizedCode || '').toLowerCase().includes(q) ||
        String(d.title || '').toLowerCase().includes(q) ||
        String(d.lawField || '').toLowerCase().includes(q)
      );
    });
  }, [dossiers, search, categoryFilter]);

  const selected = dossiers.find((d) => d.id === selectedId) || null;
  const litigasiCount = dossiers.filter((d) => d.category === 'LITIGASI').length;
  const nonLitigasiCount = dossiers.filter((d) => d.category !== 'LITIGASI').length;

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', padding: '12px 0 64px' }}>
      <div style={{ marginBottom: 22 }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            fontWeight: 700,
            color: '#15803d',
            background: '#dcfce7',
            padding: '5px 12px',
            borderRadius: 6,
          }}
        >
          <Archive size={15} /> Buku Induk Arsip Dossier LKBH STHM
        </span>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: '8px 0 6px' }}>
          Arsip Dossier Perkara Selesai
        </h1>
        <p style={{ margin: 0, fontSize: 15.5, color: '#475569', lineHeight: 1.6 }}>
          Seluruh dossier perkara yang telah selesai diverifikasi dan tersimpan sebagai arsip resmi dapat dilihat detailnya serta diunduh di sini.
        </p>
      </div>

      {/* Ringkasan */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 14,
          marginBottom: 22,
        }}
      >
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '16px 20px' }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#64748b' }}>Total Dossier Tersimpan</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{dossiers.length}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '16px 20px' }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#15803d' }}>Dossier Litigasi</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#166534', marginTop: 4 }}>{litigasiCount}</div>
        </div>
        <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 12, padding: '16px 20px' }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0369a1' }}>Dossier Non-Litigasi</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#0c4a6e', marginTop: 4 }}>{nonLitigasiCount}</div>
        </div>
      </div>

      {!selected ? (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 22 }}>
          {/* Pencarian & Filter */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
              <Search
                size={18}
                color="#64748b"
                style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari No. Dossier, kode perkara, kode anonim, atau judul..."
                style={{
                  width: '100%',
                  padding: '12px 14px 12px 42px',
                  borderRadius: 9,
                  border: '1.5px solid #cbd5e1',
                  fontSize: 15,
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter Kategori Dossier"
              style={{
                padding: '12px 16px',
                borderRadius: 9,
                border: '1.5px solid #cbd5e1',
                background: '#fff',
                fontSize: 15,
                fontWeight: 700,
                color: '#0f172a',
                cursor: 'pointer',
              }}
            >
              <option value="ALL">Semua Kategori ({dossiers.length})</option>
              <option value="LITIGASI">Litigasi ({litigasiCount})</option>
              <option value="NON_LITIGASI">Non-Litigasi ({nonLitigasiCount})</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <div
              style={{
                padding: 40,
                textAlign: 'center',
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px dashed #cbd5e1',
                fontSize: 15.5,
                color: '#64748b',
              }}
            >
              {dossiers.length === 0
                ? 'Belum ada dossier perkara selesai yang tersimpan.'
                : 'Tidak ada dossier yang sesuai dengan pencarian.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {filtered.map((d) => (
                <div
                  key={d.id}
                  style={{
                    border: '1.5px solid #e2e8f0',
                    borderRadius: 12,
                    padding: '18px 20px',
                    background: '#f8fafc',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 16,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 260, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 13.5,
                          fontWeight: 800,
                          padding: '4px 11px',
                          borderRadius: 999,
                          background: '#dcfce7',
                          color: '#166534',
                        }}
                      >
                        <CheckCircle2 size={14} /> {d.dossierNumber}
                      </span>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          padding: '4px 10px',
                          borderRadius: 999,
                          background: d.category === 'LITIGASI' ? '#dbeafe' : '#e0f2fe',
                          color: d.category === 'LITIGASI' ? '#1e40af' : '#0369a1',
                        }}
                      >
                        {d.categoryLabel}
                      </span>
                      <span style={{ fontSize: 13.5, fontWeight: 700, color: '#475569' }}>
                        {d.code}
                      </span>
                    </div>

                    <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', lineHeight: 1.35 }}>
                      {d.title}
                    </div>

                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 14, color: '#475569' }}>
                      <span>Kode Anonim: <strong>{d.anonymizedCode}</strong></span>
                      <span>Bidang Hukum: <strong>{d.lawField}</strong></span>
                      <span>Tanggal Arsip: <strong>{formatTanggal(d.archivedAt)}</strong></span>
                      <span>Berkas: <strong>{d.documents.length} file</strong></span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(d.id)}
                      style={{
                        padding: '10px 16px',
                        borderRadius: 8,
                        border: '1.5px solid #cbd5e1',
                        background: '#fff',
                        color: '#0f172a',
                        fontSize: 14.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Lihat Isi Dossier
                    </button>
                    <ZipDownloadButton
                      href={`/api/cases/${d.id}/dossier/download`}
                      defaultFileName={`Dossier_${(d.dossierNumber && d.dossierNumber !== '-' ? d.dossierNumber : d.code || d.id).replace(/[^a-zA-Z0-9._-]/g, '_')}.zip`}
                      label="Unduh Dossier (ZIP)"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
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
              <ArrowLeft size={18} /> Kembali ke Daftar Arsip Dossier
            </button>

            <ZipDownloadButton
              href={`/api/cases/${selected.id}/dossier/download`}
              defaultFileName={`Dossier_${(selected.dossierNumber && selected.dossierNumber !== '-' ? selected.dossierNumber : selected.code || selected.id).replace(/[^a-zA-Z0-9._-]/g, '_')}.zip`}
              label="Unduh Seluruh Paket Dossier (ZIP)"
            />
          </div>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 14.5,
                    fontWeight: 800,
                    padding: '5px 14px',
                    borderRadius: 999,
                    background: '#dcfce7',
                    color: '#166534',
                  }}
                >
                  <CheckCircle2 size={16} /> No. Dossier: {selected.dossierNumber}
                </span>
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    padding: '5px 12px',
                    borderRadius: 999,
                    background: '#eff6ff',
                    color: '#1d4ed8',
                  }}
                >
                  {selected.categoryLabel}
                </span>
                <span style={{ fontSize: 14.5, fontWeight: 700, color: '#475569' }}>
                  Kode Perkara: {selected.code}
                </span>
              </div>

              <h2 style={{ margin: '6px 0 10px', fontSize: 23, fontWeight: 800, color: '#0f172a' }}>
                {selected.title}
              </h2>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 10,
                  padding: 14,
                  borderRadius: 10,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  fontSize: 14.5,
                  color: '#334155',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={17} color="#0f766e" />
                  <span>Kode Anonim: <strong>{selected.anonymizedCode}</strong></span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Scale size={17} color="#1d4ed8" />
                  <span>Bidang Hukum: <strong>{selected.lawField}</strong></span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <UserCheck size={17} color="#15803d" />
                  <span>Petugas: <strong>{selected.consultantName}</strong></span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Calendar size={17} color="#475569" />
                  <span>Diarsipkan: <strong>{formatTanggal(selected.archivedAt)}</strong></span>
                </div>
              </div>
            </div>

            {(selected.policyBriefTitle || selected.researchSummary || selected.policyBriefDraft) && (
              <div style={{ padding: 18, borderRadius: 10, background: '#f0fdfa', border: '1px solid #99f6e4', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#0f766e', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={18} /> Ringkasan Riset &amp; Policy Brief LPPM
                </div>
                {selected.policyBriefTitle && (
                  <div style={{ fontSize: 15, color: '#0f172a' }}>
                    <strong>Judul Kajian:</strong> {selected.policyBriefTitle}
                  </div>
                )}
                {selected.researchSummary && (
                  <div style={{ fontSize: 14.5, color: '#334155', lineHeight: 1.6 }}>
                    <strong>Ringkasan Anonim:</strong> {selected.researchSummary}
                  </div>
                )}
                {selected.policyBriefDraft && (
                  <div style={{ fontSize: 14.5, color: '#334155', lineHeight: 1.6 }}>
                    <strong>Draf Policy Brief / Catatan Anonimisasi:</strong> {selected.policyBriefDraft}
                  </div>
                )}
              </div>
            )}

            {selected.closingNotes && (
              <div style={{ padding: 16, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                  Ringkasan Penyelesaian Perkara
                </div>
                <div style={{ fontSize: 14.5, color: '#0f172a', lineHeight: 1.6 }}>
                  {selected.closingNotes}
                </div>
              </div>
            )}

            <div>
              <h3 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                Berkas di Dalam Dossier
              </h3>
              <DossierFilesFilterPanel caseId={selected.id} documents={selected.documents} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
