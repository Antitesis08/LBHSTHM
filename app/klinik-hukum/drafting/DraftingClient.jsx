'use client';

import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Plus, Search, RotateCcw, Eye, X, ClipboardCheck } from 'lucide-react';
import { showToast } from '../../../src/components/GlobalToast';
import DrawerQuickNav from '../../../src/components/DrawerQuickNav';

const DRAFT_TYPES = [
  { value: 'RESUME_KASUS', label: 'Resume Kasus Awal (SOP-KH-03)' },
  { value: 'LEGAL_OPINION', label: 'Draf Legal Opinion (SOP-KH-04)' },
  { value: 'SOMASI', label: 'Draf Somasi (SOP-KH-04)' },
  { value: 'KONTRAK', label: 'Draf Kontrak / Perjanjian (SOP-KH-04)' },
  { value: 'MEDIASI', label: 'Materi Mediasi / Negosiasi (SOP-KH-04)' },
  { value: 'DOKUMEN_SIDANG', label: 'Draf Dokumen Sidang / Gugatan / Eksepsi / Pledoi (SOP-KH-05)' },
];

const STATUS_BADGE = {
  MENUNGGU_EVALUASI: { label: 'Menunggu Evaluasi', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' },
  REVISI: { label: 'Perlu Revisi', bg: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: 'var(--status-danger-border)' },
  DISETUJUI: { label: 'Disetujui Pembimbing', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' },
};

export default function DraftingClient({ initialDrafts = [], cases = [], canEvaluate = false }) {
  const [mounted, setMounted] = useState(false);
  const [drafts, setDrafts] = useState(initialDrafts);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ caseId: '', draftType: 'LEGAL_OPINION', title: '', content: '' });
  const [saving, setSaving] = useState(false);

  // Detail Drawer
  const [selectedId, setSelectedId] = useState(null);
  const [markedRowId, setMarkedRowId] = useState(null);

  // Evaluate Modal
  const [evalTarget, setEvalTarget] = useState(null);
  const [evalStatus, setEvalStatus] = useState('DISETUJUI');
  const [evalNotes, setEvalNotes] = useState('');
  const [savingEval, setSavingEval] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!createOpen && !evalTarget && !selectedId) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (evalTarget && !savingEval) setEvalTarget(null);
        else if (createOpen && !saving) setCreateOpen(false);
        else if (selectedId) setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen, evalTarget, selectedId, saving, savingEval]);

  const filteredDrafts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drafts.filter((d) => {
      if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && d.draftType !== typeFilter) return false;
      if (!q) return true;
      const hay = `${d.title || ''} ${d.authorName || ''} ${d.case?.code || ''} ${d.content || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [drafts, search, statusFilter, typeFilter]);

  const selectedDraft = useMemo(
    () => (selectedId ? drafts.find((d) => d.id === selectedId) || null : null),
    [drafts, selectedId]
  );

  const selectedIndex = useMemo(
    () => (selectedId ? filteredDrafts.findIndex((d) => d.id === selectedId) : -1),
    [filteredDrafts, selectedId]
  );

  const hasActiveFilters = Boolean(search.trim()) || statusFilter !== 'ALL' || typeFilter !== 'ALL';

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/klinik-hukum/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan draf.');
      setDrafts((prev) => [data.draft, ...prev]);
      setForm({ caseId: '', draftType: 'LEGAL_OPINION', title: '', content: '' });
      setCreateOpen(false);
      showToast('Draf berhasil dikirim untuk evaluasi Petugas Pembimbing.', 'success');
    } catch (err) {
      showToast(`Gagal: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleEvaluate(e) {
    e.preventDefault();
    if (!evalTarget) return;
    setSavingEval(true);
    try {
      const res = await fetch('/api/klinik-hukum/drafts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: evalTarget.id, status: evalStatus, evaluationNotes: evalNotes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan evaluasi.');
      setDrafts((prev) => prev.map((d) => (d.id === evalTarget.id ? data.draft : d)));
      setEvalTarget(null);
      setEvalNotes('');
      showToast('Lembar evaluasi draf berhasil disimpan.', 'success');
    } catch (err) {
      showToast(`Gagal: ${err.message}`, 'error');
    } finally {
      setSavingEval(false);
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 9,
    border: '1.5px solid var(--border-strong)',
    fontSize: 'var(--fs-sm)',
    background: 'var(--bg-card)',
    color: 'var(--txt-primary)',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  };

  return (
    <div className="cust-page" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Penyusunan Draf Hukum &amp; Evaluasi</h1>
          <p className="cust-page-sub">
            Ruang penyusunan Resume Kasus Awal, Draf Legal Opinion, Somasi, Kontrak, Materi Mediasi, hingga Dokumen Persidangan di bawah supervisi Petugas Pembimbing.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} /> Susun Draf Baru
        </button>
      </div>

      {/* Standard Filter Bar */}
      <div className="ui-filter-bar">
        <div className="ui-filter-search">
          <Search
            size={16}
            color="#64746C"
            style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul draf, penyusun, atau kode perkara..."
          />
        </div>
        <select
          className="ui-filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">Semua Status ({drafts.length})</option>
          <option value="MENUNGGU_EVALUASI">Menunggu Evaluasi</option>
          <option value="REVISI">Perlu Revisi</option>
          <option value="DISETUJUI">Disetujui Pembimbing</option>
        </select>
        <select
          className="ui-filter-select"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="ALL">Semua Jenis Draf</option>
          {DRAFT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        {hasActiveFilters && (
          <button
            type="button"
            className="ui-filter-toggle"
            onClick={() => {
              setSearch('');
              setStatusFilter('ALL');
              setTypeFilter('ALL');
            }}
          >
            <RotateCcw size={14} /> Reset
          </button>
        )}
      </div>

      {/* Numbered Table */}
      <div className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
        {filteredDrafts.length === 0 ? (
          <div style={{ padding: '44px 24px', textAlign: 'center', color: 'var(--txt-muted)' }}>
            <FileText size={28} style={{ margin: '0 auto 8px', opacity: 0.45, display: 'block' }} />
            Belum ada draf hukum yang sesuai filter.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="ui-table" style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th style={{ width: 52, textAlign: 'center' }}>No</th>
                  <th>Judul &amp; Jenis Draf</th>
                  <th style={{ width: 170 }}>Penyusun &amp; Tanggal</th>
                  <th style={{ width: 175 }}>Status</th>
                  <th style={{ width: 140, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredDrafts.map((d, idx) => {
                  const st = STATUS_BADGE[d.status] || STATUS_BADGE.MENUNGGU_EVALUASI;
                  const typeLabel = DRAFT_TYPES.find((t) => t.value === d.draftType)?.label || d.draftType;
                  const needsEval = canEvaluate && d.status === 'MENUNGGU_EVALUASI';
                  const isRowSelected = selectedId ? selectedId === d.id : markedRowId === d.id;
                  return (
                    <tr key={d.id} className={`is-clickable${isRowSelected ? ' is-selected' : ''}`} onClick={() => setMarkedRowId((prev) => (prev === d.id ? null : d.id))}>
                      <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--txt-muted)' }}>{idx + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                          <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: 'var(--bg-tint-green)', color: 'var(--txt-brand)', border: '1px solid var(--border-brand)' }}>
                            {typeLabel}
                          </span>
                          {d.case && (
                            <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: 'var(--bg-subtle)', color: 'var(--txt-warning)' }}>
                              {d.case.code}
                            </span>
                          )}
                          {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                        </div>
                        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}>{d.title}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>{d.authorName}</div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                          {new Date(d.createdAt).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                        </div>
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            padding: '4px 10px',
                            borderRadius: 999,
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 700,
                            background: st.bg,
                            color: st.color,
                            border: `1px solid ${st.border}`,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {st.label}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(d.id)}
                          className="ui-table-detail-btn"
                        >
                          <Eye size={14} /> Detail
                          {needsEval && <span className="ui-btn-action-dot" aria-label="Perlu Evaluasi" />}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-Over Detail Drawer */}
      {mounted && selectedDraft && createPortal(
        <div
          className="ui-case-drawer-backdrop"
          onClick={() => setSelectedId(null)}
        >
          <DrawerQuickNav
            items={filteredDrafts}
            currentIndex={selectedIndex}
            onSelectIndex={(idx) => {
              if (filteredDrafts[idx]) setSelectedId(filteredDrafts[idx].id);
            }}
            getItemLabel={(item) => item.title || 'Draf'}
            disabled={Boolean(evalTarget)}
          />
          <div className="ui-case-drawer" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="ui-case-drawer-head">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 9px', borderRadius: 6, background: 'rgba(242,238,227,0.16)', color: 'var(--txt-on-dark)' }}>
                      {DRAFT_TYPES.find((t) => t.value === selectedDraft.draftType)?.label || selectedDraft.draftType}
                    </span>
                    {selectedDraft.case && (
                      <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 9px', borderRadius: 6, background: 'rgba(216,194,138,0.24)', color: 'var(--txt-on-dark)' }}>
                        {selectedDraft.case.code}
                      </span>
                    )}
                  </div>
                  <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>{selectedDraft.title}</h2>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark)', opacity: 0.85, marginTop: 4 }}>
                    Disusun oleh <strong>{selectedDraft.authorName}</strong> · {new Date(selectedDraft.createdAt).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                  </div>
                </div>
                <button type="button" onClick={() => setSelectedId(null)} className="ui-case-drawer-close" aria-label="Tutup">
                  <X size={17} />
                </button>
              </div>
            </div>

            <div className="ui-case-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="ui-card" style={{ padding: 16 }}>
                <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
                  Isi Draf &amp; Analisis Hukum
                </div>
                <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                  {selectedDraft.content}
                </div>
              </div>

              {selectedDraft.evaluationNotes && (
                <div style={{ padding: 14, borderRadius: 11, background: 'var(--bg-tint-green)', border: '1.5px solid var(--border-brand)', color: 'var(--txt-brand)' }}>
                  <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>
                    Lembar Evaluasi ({selectedDraft.evaluatorName || 'Petugas Pembimbing'})
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                    {selectedDraft.evaluationNotes}
                  </div>
                </div>
              )}

              {canEvaluate && (
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      setEvalTarget(selectedDraft);
                      setEvalStatus(selectedDraft.status === 'REVISI' ? 'REVISI' : 'DISETUJUI');
                      setEvalNotes(selectedDraft.evaluationNotes || '');
                    }}
                  >
                    <ClipboardCheck size={15} /> Isi Lembar Evaluasi Petugas
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Create Draft Modal (Portaled) */}
      {mounted && createOpen && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 42, 36, 0.58)',
            backdropFilter: 'blur(3px)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 10050,
          }}
          onClick={() => !saving && setCreateOpen(false)}
        >
          <div
            style={{
              background: 'var(--bg-card)',
              borderRadius: 16,
              width: '100%',
              maxWidth: 640,
              overflow: 'hidden',
              border: '1.5px solid var(--border-brand)',
              boxShadow: '0 24px 50px rgba(15, 42, 36, 0.28)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ background: 'var(--brand-primary)', color: 'var(--txt-on-dark)', padding: '15px 20px', borderBottom: '2px solid var(--brand-gold)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 'var(--fs-md)', color: 'var(--txt-on-dark)' }}>Susun / Ajukan Draf Hukum Baru</strong>
              <button type="button" onClick={() => !saving && setCreateOpen(false)} className="ui-case-drawer-close">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Jenis Draf
                  <select value={form.draftType} onChange={(e) => setForm({ ...form, draftType: e.target.value })} style={{ ...inputStyle, marginTop: 4 }}>
                    {DRAFT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </label>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Kaitkan Perkara (Opsional)
                  <select value={form.caseId} onChange={(e) => setForm({ ...form, caseId: e.target.value })} style={{ ...inputStyle, marginTop: 4 }}>
                    <option value="">-- Tidak dikaitkan --</option>
                    {cases.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
                  </select>
                </label>
              </div>
              <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                Judul Draf
                <input required placeholder="Masukkan judul draf hukum..." value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
              </label>
              <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                Uraian / Isi Draf
                <textarea
                  required
                  rows={6}
                  placeholder="Uraikan analisis fakta, dasar hukum, isu hukum, identifikasi conflict of interest, atau isi draf dokumen hukum..."
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  style={{ ...inputStyle, marginTop: 4, lineHeight: 1.55 }}
                />
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 4 }}>
                <button type="button" onClick={() => setCreateOpen(false)} disabled={saving} className="btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Mengirim...' : 'Kirim Draf untuk Evaluasi'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Evaluate Modal (Portaled) */}
      {mounted && evalTarget && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 42, 36, 0.58)',
            backdropFilter: 'blur(3px)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 10100,
          }}
          onClick={() => !savingEval && setEvalTarget(null)}
        >
          <div
            style={{
              background: 'var(--bg-card)',
              borderRadius: 16,
              width: '100%',
              maxWidth: 520,
              overflow: 'hidden',
              border: '1.5px solid var(--border-brand)',
              boxShadow: '0 24px 50px rgba(15, 42, 36, 0.28)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ background: 'var(--brand-primary)', color: 'var(--txt-on-dark)', padding: '15px 20px', borderBottom: '2px solid var(--brand-gold)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 'var(--fs-md)', color: 'var(--txt-on-dark)' }}>Lembar Evaluasi — {evalTarget.title}</strong>
              <button type="button" onClick={() => !savingEval && setEvalTarget(null)} className="ui-case-drawer-close">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleEvaluate} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                Keputusan Evaluasi
                <select value={evalStatus} onChange={(e) => setEvalStatus(e.target.value)} style={{ ...inputStyle, marginTop: 4 }}>
                  <option value="DISETUJUI">Disetujui Pembimbing</option>
                  <option value="REVISI">Perlu Revisi</option>
                </select>
              </label>
              <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                Catatan Koreksi &amp; Masukan
                <textarea rows={4} required value={evalNotes} onChange={(e) => setEvalNotes(e.target.value)} placeholder="Tuliskan catatan koreksi substansi hukum, format, atau rekomendasi..." style={{ ...inputStyle, marginTop: 4, lineHeight: 1.55 }} />
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setEvalTarget(null)} disabled={savingEval} className="btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={savingEval} className="btn-primary">
                  {savingEval ? 'Menyimpan...' : 'Simpan Evaluasi'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
