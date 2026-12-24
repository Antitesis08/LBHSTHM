'use client';

import { useState } from 'react';
import { BookOpen, MapPin, Calendar, Users, Plus } from 'lucide-react';
import InlineNotice from '../../../src/components/InlineNotice';

export default function StreetLawClient({ initialActivities, canCreate }) {
  const [activities, setActivities] = useState(initialActivities || []);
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
  const [msg, setMsg] = useState('');

  const showMsg = (text) => {
    setMsg(text);
    if (text) setTimeout(() => setMsg(''), 5000);
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMsg('');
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
      showMsg('Laporan kegiatan Street Law & Penyuluhan Hukum berhasil disimpan.');
    } catch (err) {
      showMsg(`Gagal: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '16px 0 64px' }}>
      <div style={{ marginBottom: 24 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
          SOP-KH-06 · Community Legal Education (Street Law)
        </span>
        <h1 style={{ fontSize: 26, fontWeight: 600, margin: '6px 0 4px', fontFamily: 'Space Grotesk, sans-serif', color: 'var(--ink)', letterSpacing: '-0.02em' }}>
          Street Law, Penyuluhan Hukum &amp; Intake Lapangan
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
          Pengelolaan modul Street Law, edukasi kesadaran hukum masyarakat / Keluarga Besar TNI / Satuan TNI, rekap daftar hadir peserta, dan intake konsultasi hukum di lapangan.
        </p>
      </div>

      {canCreate && (
        <form onSubmit={handleSubmit} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, marginBottom: 22 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={16} /> Catat Kegiatan Penyuluhan / Street Law
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginBottom: 10 }}>
            <input required placeholder="Judul Kegiatan Penyuluhan" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <input required placeholder="Komunitas / Kelurahan / Satuan TNI" value={form.targetCommunity} onChange={(e) => setForm({ ...form, targetCommunity: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <input required placeholder="Lokasi Pelaksanaan" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <input required type="date" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <input type="number" min="0" placeholder="Jumlah Peserta Hadir" value={form.participantCount} onChange={(e) => setForm({ ...form, participantCount: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <input type="number" min="0" placeholder="Jumlah Intake Konsultasi Lapangan" value={form.intakeCount} onChange={(e) => setForm({ ...form, intakeCount: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
            <input placeholder="Judul Modul Street Law" value={form.moduleTitle} onChange={(e) => setForm({ ...form, moduleTitle: e.target.value })} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13 }} />
          </div>
          <textarea rows={3} placeholder="Ringkasan materi penyuluhan, antusiasme peserta, dan temuan intake hukum di lapangan..." value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} style={{ width: '100%', padding: 10, borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box', marginBottom: 10 }} />
          <button type="submit" disabled={saving} className="button primary">
            {saving ? 'Menyimpan...' : 'Simpan Laporan Street Law'}
          </button>
          <InlineNotice notice={msg} />
        </form>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
        {activities.length === 0 ? (
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 32, textAlign: 'center', color: '#64748b', fontSize: 13, gridColumn: '1 / -1' }}>
            Belum ada laporan kegiatan Street Law yang tercatat.
          </div>
        ) : (
          activities.map((a) => (
            <div key={a.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: '#fffbeb', color: '#b45309' }}>
                  {a.targetCommunity}
                </span>
                <span style={{ fontSize: 11.5, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Calendar size={12} /> {new Date(a.eventDate).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                </span>
              </div>
              <h4 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>{a.title}</h4>
              <div style={{ fontSize: 12, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MapPin size={13} /> {a.location}</span>
                {a.moduleTitle && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><BookOpen size={13} /> Modul: {a.moduleTitle}</span>}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Users size={13} /> {a.participantCount} Peserta · {a.intakeCount} Intake Konsultasi</span>
              </div>
              {a.summary && <p style={{ margin: 0, fontSize: 12.5, color: '#64748b', lineHeight: 1.5 }}>{a.summary}</p>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
