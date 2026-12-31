'use client';

import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, MapPin, Calendar, Users, Plus, Search, X, RotateCcw } from 'lucide-react';
import { showToast } from '../../../src/components/GlobalToast';

export default function StreetLawClient({ initialActivities = [], canCreate = false }) {
  const [mounted, setMounted] = useState(false);
  const [activities, setActivities] = useState(initialActivities);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    targetCommunity: '',
    location: '',
    eventDate: new Date().toISOString().slice(0, 10),
    participantCount: '',
    intakeCount: '',
    moduleTitle: '',
    summary: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!createOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) setCreateOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen, saving]);

  const filteredActivities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activities;
    return activities.filter((a) =>
      `${a.title || ''} ${a.targetCommunity || ''} ${a.location || ''} ${a.moduleTitle || ''} ${a.summary || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [activities, search]);

  const totalParticipants = activities.reduce((s, a) => s + Number(a.participantCount || 0), 0);
  const totalIntakes = activities.reduce((s, a) => s + Number(a.intakeCount || 0), 0);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/klinik-hukum/street-law', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mencatat kegiatan Street Law.');
      setActivities((prev) => [data.activity, ...prev]);
      setForm({
        title: '',
        targetCommunity: '',
        location: '',
        eventDate: new Date().toISOString().slice(0, 10),
        participantCount: '',
        intakeCount: '',
        moduleTitle: '',
        summary: '',
      });
      setCreateOpen(false);
      showToast('Laporan kegiatan Street Law & Penyuluhan Hukum berhasil disimpan.', 'success');
    } catch (err) {
      showToast(`Gagal: ${err.message}`, 'error');
    } finally {
      setSaving(false);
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
          <h1 className="cust-page-title">Street Law &amp; Penyuluhan Hukum</h1>
          <p className="cust-page-sub">
            Pengelolaan modul edukasi kesadaran hukum masyarakat, Keluarga Besar TNI / Satuan TNI, rekap daftar hadir peserta, dan intake konsultasi lapangan (SOP-KH-06).
          </p>
        </div>
        {canCreate && (
          <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={16} /> Catat Kegiatan Street Law
          </button>
        )}
      </div>

      {/* 3 KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        <div className="ui-card" style={{ padding: '15px 18px', borderLeft: '4px solid var(--brand-primary)' }}>
          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>Total Kegiatan</div>
          <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 800, color: 'var(--txt-primary)', marginTop: 4 }}>{activities.length}</div>
        </div>
        <div className="ui-card" style={{ padding: '15px 18px', borderLeft: '4px solid var(--status-success-solid)' }}>
          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-success)' }}>Total Peserta Hadir</div>
          <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 800, color: 'var(--txt-success)', marginTop: 4 }}>{totalParticipants}</div>
        </div>
        <div className="ui-card" style={{ padding: '15px 18px', borderLeft: '4px solid #B6914B' }}>
          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-warning)' }}>Total Intake Lapangan</div>
          <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 800, color: 'var(--txt-warning)', marginTop: 4 }}>{totalIntakes}</div>
        </div>
      </div>

      {/* Filter Bar */}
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
            placeholder="Cari judul kegiatan, komunitas, lokasi, atau modul..."
          />
        </div>
        {search.trim() && (
          <button type="button" className="ui-filter-toggle" onClick={() => setSearch('')}>
            <RotateCcw size={14} /> Reset
          </button>
        )}
      </div>

      {/* Activity Cards Grid */}
      {filteredActivities.length === 0 ? (
        <div className="ui-card" style={{ padding: '44px 24px', textAlign: 'center', color: 'var(--txt-muted)' }}>
          Belum ada laporan kegiatan Street Law yang tercatat.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 14 }}>
          {filteredActivities.map((a, idx) => (
            <div key={a.id} className="ui-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: '1px solid var(--status-warning-border)' }}>
                  #{idx + 1} · {a.targetCommunity}
                </span>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                  <Calendar size={13} color="#1F4E42" /> {new Date(a.eventDate).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                </span>
              </div>
              <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)', lineHeight: 1.4 }}>{a.title}</h3>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={13} color="#1F4E42" /> {a.location}
                </span>
                {a.moduleTitle && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <BookOpen size={13} color="#1F4E42" /> Modul: {a.moduleTitle}
                  </span>
                )}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--txt-success)' }}>
                  <Users size={13} /> {a.participantCount} Peserta · {a.intakeCount} Intake Konsultasi
                </span>
              </div>
              {a.summary && (
                <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', lineHeight: 1.55, paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
                  {a.summary}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create Activity Modal (Portaled) */}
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
              <strong style={{ fontSize: 'var(--fs-md)', color: 'var(--txt-on-dark)' }}>Catat Kegiatan Penyuluhan / Street Law</strong>
              <button type="button" onClick={() => !saving && setCreateOpen(false)} className="ui-case-drawer-close">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Judul Kegiatan
                  <input required placeholder="Judul kegiatan penyuluhan..." value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
                </label>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Komunitas / Satuan TNI
                  <input required placeholder="Kelurahan / Komunitas / Satuan..." value={form.targetCommunity} onChange={(e) => setForm({ ...form, targetCommunity: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
                </label>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Lokasi Pelaksanaan
                  <input required placeholder="Lokasi..." value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
                </label>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Tanggal Kegiatan
                  <input required type="date" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
                </label>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Jumlah Peserta Hadir
                  <input type="number" min="0" placeholder="0" value={form.participantCount} onChange={(e) => setForm({ ...form, participantCount: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
                </label>
                <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Jumlah Intake Lapangan
                  <input type="number" min="0" placeholder="0" value={form.intakeCount} onChange={(e) => setForm({ ...form, intakeCount: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
                </label>
              </div>
              <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                Judul Modul Street Law (Opsional)
                <input placeholder="Judul modul..." value={form.moduleTitle} onChange={(e) => setForm({ ...form, moduleTitle: e.target.value })} style={{ ...inputStyle, marginTop: 4 }} />
              </label>
              <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                Ringkasan Materi &amp; Temuan Lapangan
                <textarea rows={3} placeholder="Ringkasan materi penyuluhan, antusiasme peserta, dan temuan intake hukum..." value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} style={{ ...inputStyle, marginTop: 4, lineHeight: 1.5 }} />
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 4 }}>
                <button type="button" onClick={() => setCreateOpen(false)} disabled={saving} className="btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Menyimpan...' : 'Simpan Laporan Street Law'}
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
