'use client';

import { useState } from 'react';
import {
  Calendar,
  MapPin,
  FileEdit,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  Clock,
  Save,
  X,
  ChevronDown,
  ChevronRight,
  Search
} from 'lucide-react';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';

export default function ObservasiClient({ initialHearings, user }) {
  const [hearings, setHearings] = useState(initialHearings);
  const [search, setSearch] = useState('');
  const [openGroups, setOpenGroups] = useState({});
  const [openHearings, setOpenHearings] = useState({});
  const [activeHearing, setActiveHearing] = useState(null);
  const [notesInput, setNotesInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const notify = (text, type = 'info') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
  };

  const openNoteModal = (h) => {
    setActiveHearing(h);
    setNotesInput(h.notes || '');
  };

  const handleSaveNotes = async () => {
    if (!activeHearing) return;
    const notesErr = validateSafeText(notesInput, {
      label: 'Catatan observasi sidang',
      minLength: 15,
    });
    if (notesErr) {
      showValidationAlert(notesErr);
      notify(notesErr, 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/hearings/${activeHearing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: notesInput })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan catatan observasi.');

      setHearings((prev) =>
        prev.map((h) => (h.id === activeHearing.id ? { ...h, notes: notesInput } : h))
      );
      setActiveHearing(null);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      notify('Catatan observasi klinik hukum sidang berhasil disimpan!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '24px 20px 80px' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#1e40af', background: '#eff6ff', padding: '4px 10px', borderRadius: 6 }}>
          Asistensi Paralegal Tersertifikasi · Lampiran C & D
        </span>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: '6px 0 2px', fontFamily: 'Space Grotesk' }}>
          Jurnal Observasi Persidangan Paralegal
        </h1>
        <p style={{ margin: 0, color: '#657068', fontSize: 13 }}>
          Pencatatan jalannya sidang pengadilan, dinamika acara, pembuktian, dan telaah yuridis oleh paralegal tersertifikasi sebagai dukungan asistensi hukum LKBH STHM.
        </p>
      </div>

      {feedback.text && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 8,
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            backgroundColor: feedback.type === 'error' ? '#fef2f2' : '#f0fdf4',
            color: feedback.type === 'error' ? '#991b1b' : '#166534',
            border: `1px solid ${feedback.type === 'error' ? '#fecaca' : '#bbf7d0'}`
          }}
        >
          {feedback.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span style={{ fontSize: 13 }}>{feedback.text}</span>
        </div>
      )}

      {/* Search & Grouped Hearing List */}
      {hearings.length > 0 && (
        <div style={{ position: 'relative', maxWidth: 380, marginBottom: 14 }}>
          <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode perkara, judul sidang, lokasi..."
            style={{ width: '100%', padding: '8px 10px 8px 32px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, background: '#fff', boxSizing: 'border-box' }}
          />
        </div>
      )}

      {hearings.length === 0 ? (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 36, textAlign: 'center' }}>
          <Calendar size={36} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>Belum Ada Agenda Sidang Terjadwal</h3>
          <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
            Petugas publik pembimbing perkara akan menginputkan jadwal sidang pada portal penanganan perkara.
          </p>
        </div>
      ) : (
        (() => {
          const q = search.trim().toLowerCase();
          const filtered = hearings.filter((h) => {
            if (!q) return true;
            return (
              (h.title || '').toLowerCase().includes(q) ||
              (h.case?.code || '').toLowerCase().includes(q) ||
              (h.case?.title || '').toLowerCase().includes(q) ||
              (h.location || '').toLowerCase().includes(q)
            );
          });
          const groupMap = new Map();
          filtered.forEach((h) => {
            const key = h.case?.code || 'LAINNYA';
            if (!groupMap.has(key)) groupMap.set(key, { key, code: key, title: h.case?.title || 'Perkara', items: [] });
            groupMap.get(key).items.push(h);
          });
          const groups = Array.from(groupMap.values());
          const autoExpand = q.length > 0;

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {groups.map((grp) => {
                const isGrpOpen = autoExpand || Boolean(openGroups[grp.key]);
                return (
                  <div key={grp.key} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
                    <button
                      type="button"
                      onClick={() => setOpenGroups((p) => ({ ...p, [grp.key]: !p[grp.key] }))}
                      style={{
                        width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10,
                        padding: '11px 16px', background: isGrpOpen ? '#f8fafc' : '#fff', border: 'none', cursor: 'pointer', textAlign: 'left',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        {isGrpOpen ? <ChevronDown size={15} color="#334155" /> : <ChevronRight size={15} color="#64748b" />}
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--olive, #3b4a2e)', background: '#f5f7f2', padding: '2px 8px', borderRadius: 4 }}>
                          {grp.code}
                        </span>
                        <strong style={{ fontSize: 13, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {grp.title}
                        </strong>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: '#f1f5f9', color: '#334155', flexShrink: 0 }}>
                        {grp.items.length} Agenda
                      </span>
                    </button>

                    {isGrpOpen && (
                      <div style={{ padding: '10px 14px 12px 24px', borderTop: '1px solid #e2e8f0', background: '#fafafa', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {grp.items.map((h) => {
                          const isOpen = Boolean(openHearings[h.id]);
                          return (
                            <div key={h.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
                              <button
                                type="button"
                                onClick={() => setOpenHearings((p) => ({ ...p, [h.id]: !p[h.id] }))}
                                style={{
                                  width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10,
                                  padding: '9px 12px', background: isOpen ? '#f8fafc' : '#fff', border: 'none', cursor: 'pointer', textAlign: 'left',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                                  {isOpen ? <ChevronDown size={14} color="#334155" /> : <ChevronRight size={14} color="#64748b" />}
                                  <span style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {h.title}
                                  </span>
                                </div>
                                <span style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap', flexShrink: 0 }}>
                                  {new Date(h.date).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                                </span>
                              </button>

                              {isOpen && (
                                <div style={{ padding: 14, borderTop: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 10 }}>
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 12, color: '#475569' }}>
                                    {h.location && <span><strong>Lokasi:</strong> {h.location}</span>}
                                    {h.stage && <span><strong>Tahap:</strong> {h.stage}</span>}
                                  </div>
                                  {h.notes && (
                                    <div style={{ background: '#fff', borderLeft: '3px solid #1e40af', padding: '10px 12px', borderRadius: 4, fontSize: 12, color: '#334155', whiteSpace: 'pre-line' }}>
                                      {h.notes}
                                    </div>
                                  )}
                                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                    <button
                                      type="button"
                                      onClick={() => openNoteModal(h)}
                                      style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 6,
                                        background: h.notes ? '#f0fdf4' : 'var(--olive, #3b4a2e)',
                                        color: h.notes ? '#166534' : '#fff',
                                        border: h.notes ? '1px solid #bbf7d0' : 'none',
                                        padding: '7px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                                      }}
                                    >
                                      <FileEdit size={13} /> {h.notes ? 'Perbarui Observasi' : 'Tulis Observasi'}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()
      )}

      {/* Modal Tulis Observasi */}
      {activeHearing && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            zIndex: 1000
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: 24,
              maxWidth: 600,
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--olive, #3b4a2e)' }}>
                  {activeHearing.case?.code} · {activeHearing.title}
                </span>
                <h3 style={{ margin: '2px 0 0', fontSize: 18, fontWeight: 700 }}>
                  Lembar Observasi Praktik Sidang (SOP Edukasi)
                </h3>
              </div>
              <button
                onClick={() => setActiveHearing(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#657068' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 6, color: '#374151' }}>
                Catatan Pengamatan, Sikap Para Pihak, dan Pembelajaran Yuridis
              </label>
              <textarea
                rows={8}
                value={notesInput}
                onChange={(e) => setNotesInput(filterSafeTextInput(e.target.value, (m) => notify(m, 'error')))}
                placeholder="Tuliskan susunan majelis hakim, pokok keterangan saksi, sikap petugas pendamping LKBH STHM, serta kesimpulan sidang."
                style={{
                  width: '100%',
                  padding: 12,
                  borderRadius: 8,
                  border: '1px solid #d1d5db',
                  fontSize: 13,
                  lineHeight: 1.5
                }}
              />
              <span style={{ fontSize: 11, color: notesInput.trim().length < 15 ? '#dc2626' : '#16a34a', display: 'block', marginTop: 4 }}>
                Minimal 15 karakter ({notesInput.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setActiveHearing(null)}
                style={{ padding: '8px 14px', borderRadius: 6, border: '1px solid #d1d5db', background: '#fff', fontSize: 13, cursor: 'pointer' }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={saving}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 16px',
                  borderRadius: 6,
                  border: 'none',
                  background: 'var(--olive, #3b4a2e)',
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: saving ? 'not-allowed' : 'pointer'
                }}
              >
                <Save size={15} />
                {saving ? 'Menyimpan...' : 'Simpan Catatan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
