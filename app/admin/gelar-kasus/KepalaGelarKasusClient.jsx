'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarDays, Clock, MapPin, Mail, Send, Users, CheckSquare, Square, Eye } from 'lucide-react';
import { ROLE_LABELS } from '../../../lib/roles';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';
import SuratUndanganPreviewModal, {
  DRESSCODE_OPTIONS,
  ATTENDANCE_NOTE,
} from '../../../src/components/SuratUndanganPreviewModal';
import InlineNotice from '../../../src/components/InlineNotice';

function getIndonesianDay(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(d);
}

export default function KepalaGelarKasusClient({ cases, internalOfficials = [] }) {
  const router = useRouter();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [selectedCase, setSelectedCase] = useState(cases[0] || null);
  const [bagkNumber, setBagkNumber] = useState(
    cases[0]?.bagkNumber || `BAGK/${Math.floor(100 + Math.random() * 900)}/LKBH-STHM/${new Date().getFullYear()}`
  );
  const [scheduleDate, setScheduleDate] = useState(todayStr);
  const [dayName, setDayName] = useState(getIndonesianDay(todayStr));
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [location, setLocation] = useState('');
  const [agenda, setAgenda] = useState('');
  const [dresscode, setDresscode] = useState(
    cases[0]?.invitationDresscode || DRESSCODE_OPTIONS[2]
  );
  const [previewOpen, setPreviewOpen] = useState(false);

  // Default: otomatis pilih semua pejabat internal terdaftar (kecuali CUSTOMER & SUPER_ADMIN)
  const [selectedIds, setSelectedIds] = useState(() => internalOfficials.map((u) => u.id));

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [formNotice, setFormNotice] = useState({ type: '', text: '' });

  const showFormNotice = (type, text) => {
    setFormNotice({ type, text });
    if (text) setTimeout(() => setFormNotice({ type: '', text: '' }), 5000);
  };

  const handleSelectCase = (c) => {
    setSelectedCase(c);
    setBagkNumber(c.bagkNumber || `BAGK/${Math.floor(100 + Math.random() * 900)}/LKBH-STHM/${new Date().getFullYear()}`);
    setDresscode(c.invitationDresscode || DRESSCODE_OPTIONS[2]);
    setResult(null);
    setErrorMsg('');
  };

  const handleDateChange = (val) => {
    setScheduleDate(val);
    setDayName(getIndonesianDay(val));
  };

  const toggleRecipient = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allSelected = internalOfficials.length > 0 && selectedIds.length === internalOfficials.length;
  const toggleAllRecipients = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(internalOfficials.map((u) => u.id));
  };

  const handleSubmitSchedule = async (e) => {
    e.preventDefault();
    if (!selectedCase) return;
    const dayErr = validateSafeText(dayName, { label: 'Hari', minLength: 4 });
    const locErr = validateSafeText(location, { label: 'Lokasi Gelar Kasus', minLength: 5 });
    const agendaErr = validateSafeText(agenda, { label: 'Agenda Gelar Kasus', minLength: 10, required: false });
    if (dayErr || locErr || agendaErr) {
      const msg = dayErr || locErr || agendaErr;
      showValidationAlert(msg);
      setErrorMsg(msg);
      return;
    }
    if (!scheduleDate || !scheduleTime) {
      const msg = 'Tanggal dan jam gelar kasus wajib diisi.';
      showValidationAlert(msg);
      setErrorMsg(msg);
      return;
    }
    if (selectedIds.length === 0) {
      const msg = 'Pilih minimal satu pejabat internal penerima email undangan.';
      showValidationAlert(msg);
      setErrorMsg(msg);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setResult(null);
    try {
      const res = await fetch(`/api/cases/${selectedCase.id}/bagk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bagkNumber,
          dayName,
          scheduleDate,
          scheduleTime,
          location: location.trim(),
          agenda: agenda.trim(),
          dresscode,
          recipientIds: selectedIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menjadwalkan gelar kasus.');

      setResult(data);
      showFormNotice(
        'success',
        `Jadwal Gelar Kasus (${data.bagkNumber}) berhasil ditetapkan untuk ${data.recipients?.length || 0} pejabat internal!`
      );
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      const m = err.message || 'Terjadi kesalahan koneksi.';
      setErrorMsg(m);
      showFormNotice('error', m);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 1160, margin: '0 auto' }}>
      <div style={{ marginBottom: 22 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Kewenangan Kepala LKBH STHM — SOP-02 Penjadwalan Gelar Kasus
        </span>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '4px 0 6px' }}>
          Penjadwalan & Undangan Gelar Kasus
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          Atur jadwal rapat Gelar Kasus untuk perkara terpilih. Email undangan resmi otomatis dikirim ke seluruh pejabat internal LKBH yang terdaftar di sistem (kecuali Klien & Super Admin).
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 20, alignItems: 'start' }}>
        {/* Left: Case Selection */}
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
              Pilih Perkara untuk Gelar Kasus ({cases.length})
            </h3>
            {cases.filter((c) => !c.bagkNumber).length > 0 && (
              <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 9px', borderRadius: 999, background: '#dc2626', color: '#fff' }}>
                {cases.filter((c) => !c.bagkNumber).length} Perlu Aksi
              </span>
            )}
          </div>
          {cases.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 30, color: '#94a3b8' }}>
              <Clock size={26} style={{ margin: '0 auto 8px' }} />
              <div style={{ fontSize: 13 }}>Belum ada berkas tervalidasi yang siap dijadwalkan gelar kasus.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {cases.map((c) => (
                <div
                  key={c.id}
                  onClick={() => handleSelectCase(c)}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    cursor: 'pointer',
                    border: `1.5px solid ${selectedCase?.id === c.id ? '#b45309' : '#e2e8f0'}`,
                    background: selectedCase?.id === c.id ? '#fffbeb' : '#fff',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <strong>{c.code}</strong>
                    <span style={{ fontWeight: 700, color: c.bagkNumber ? '#15803d' : '#b45309' }}>
                      {c.bagkNumber ? 'Sudah Dijadwalkan' : 'Belum Dijadwalkan'}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>{c.title}</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                    Klien: {c.client?.name} • Kategori: {c.serviceType === 'KONSULTASI_HUKUM' ? 'Non-Litigasi' : 'Litigasi'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Form Penjadwalan Gelar Kasus + Daftar Pejabat Penerima */}
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 22 }}>
          {!selectedCase ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8', fontSize: 13 }}>
              Pilih salah satu perkara di sebelah kiri untuk mengatur jadwal Gelar Kasus.
            </div>
          ) : (
            <form onSubmit={handleSubmitSchedule} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 12, color: '#64748b', fontWeight: 700 }}>{selectedCase.code}</div>
                  <h2 style={{ margin: '2px 0 0', fontSize: 18, fontWeight: 700 }}>{selectedCase.title}</h2>
                </div>
                <Link
                  href={`/admin/kasus/${selectedCase.id}`}
                  style={{ padding: '7px 12px', borderRadius: 6, border: '1px solid #cbd5e1', textDecoration: 'none', color: '#0f172a', fontSize: 12, fontWeight: 600 }}
                >
                  Detail & Tugaskan Petugas →
                </Link>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
                  Nomor Surat Undangan (Dari Sekretaris) *
                  <input
                    value={selectedCase.invitationNumber || ''}
                    readOnly
                    placeholder="Belum diinput Sekretaris LKBH"
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      border: `1px solid ${selectedCase.invitationNumber ? '#86efac' : '#fca5a5'}`,
                      fontSize: 13,
                      background: selectedCase.invitationNumber ? '#f0fdf4' : '#fef2f2',
                      color: selectedCase.invitationNumber ? '#166534' : '#991b1b',
                      fontWeight: 700,
                    }}
                  />
                  {!selectedCase.invitationNumber && (
                    <span style={{ fontSize: 11, color: '#dc2626', fontWeight: 500 }}>
                      Sekretaris wajib mengisi Nomor Surat Undangan terlebih dahulu sebelum surat undangan dapat dikeluarkan.
                    </span>
                  )}
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
                  Nomor Agenda BAGK (Dapat Diedit) *
                  <input
                    value={bagkNumber}
                    onChange={(e) => setBagkNumber(e.target.value)}
                    required
                    placeholder="Contoh: BAGK/012/LKBH-STHM/2026"
                    style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, background: '#fff', color: '#0f172a', fontWeight: 600 }}
                  />
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><CalendarDays size={14} /> Hari *</span>
                  <input
                    value={dayName}
                    onChange={(e) => setDayName(filterSafeTextInput(e.target.value, setErrorMsg))}
                    required
                    placeholder="Misal: Kamis"
                    style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
                  Tanggal *
                  <input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    required
                    style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Clock size={14} /> Jam (WIB) *</span>
                  <input
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    required
                    style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                  />
                </label>
              </div>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={14} /> Lokasi Gelar Kasus *</span>
                <input
                  value={location}
                  onChange={(e) => setLocation(filterSafeTextInput(e.target.value, setErrorMsg))}
                  required
                  placeholder="Contoh: Ruang Rapat Utama LKBH STHM Lt. 2, Jakarta Timur"
                  style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
                Pakaian / Dresscode (Filter Pilihan) *
                <select
                  value={dresscode}
                  onChange={(e) => setDresscode(e.target.value)}
                  style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, background: '#fff' }}
                >
                  {DRESSCODE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </label>

              <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 12, color: '#92400e', fontWeight: 600 }}>
                Catatan Otomatis di Surat Undangan: &ldquo;{ATTENDANCE_NOTE}&rdquo;
              </div>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
                Agenda / Keterangan Gelar Kasus
                <textarea
                  rows={3}
                  value={agenda}
                  onChange={(e) => setAgenda(filterSafeTextInput(e.target.value, setErrorMsg))}
                  placeholder="Tuliskan agenda pembahasan, pokok perkara, atau berkas yang perlu disiapkan peserta rapat."
                  style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                />
              </label>

              {/* Daftar Penerima Email Pejabat Internal */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 14, background: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                    <Users size={15} /> Penerima Email Undangan Pejabat Internal ({selectedIds.length} / {internalOfficials.length})
                  </div>
                  <button
                    type="button"
                    onClick={toggleAllRecipients}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      padding: '4px 10px', borderRadius: 6, border: '1px solid #cbd5e1',
                      background: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer', color: '#334155',
                    }}
                  >
                    {allSelected ? <CheckSquare size={13} /> : <Square size={13} />}
                    {allSelected ? 'Hapus Semua Pilihan' : 'Pilih Semua Pejabat'}
                  </button>
                </div>

                <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {internalOfficials.map((official) => {
                    const checked = selectedIds.includes(official.id);
                    return (
                      <label
                        key={official.id}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                          padding: '8px 10px', borderRadius: 6, cursor: 'pointer',
                          background: checked ? '#fff' : '#f1f5f9',
                          border: `1px solid ${checked ? '#cbd5e1' : '#e2e8f0'}`,
                          fontSize: 12,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRecipient(official.id)}
                          />
                          <div>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{official.name}</div>
                            <div style={{ fontSize: 11, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Mail size={11} /> {official.email}
                            </div>
                          </div>
                        </div>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: '#e0e7ff', color: '#3730a3', whiteSpace: 'nowrap' }}>
                          {ROLE_LABELS[official.role] || official.role}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    padding: '12px 16px', borderRadius: 8, border: '1px solid #1e40af',
                    background: '#eff6ff', color: '#1e40af', fontSize: 13, fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Eye size={15} /> Preview & Cetak Surat Undangan
                </button>
                <button
                  type="submit"
                  disabled={loading || selectedIds.length === 0 || !selectedCase.invitationNumber}
                  style={{
                    flex: 1,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    padding: '12px 16px', borderRadius: 8, border: 'none',
                    background: !selectedCase.invitationNumber ? '#94a3b8' : '#16a34a',
                    color: '#fff', fontSize: 13, fontWeight: 700,
                    cursor: loading ? 'wait' : !selectedCase.invitationNumber ? 'not-allowed' : 'pointer',
                  }}
                >
                  <Send size={15} /> {loading ? 'Menyimpan & Mengirim Email Undangan...' : `Tetapkan Jadwal & Kirim Email Undangan (${selectedIds.length} Pejabat)`}
                </button>
              </div>
              <InlineNotice notice={formNotice.text ? formNotice : errorMsg ? { type: 'error', text: errorMsg } : null} style={{ marginTop: 2 }} />
              {result?.emailStatus && (
                <div style={{ fontSize: 12, color: result.emailStatus.sent ? '#15803d' : '#92400e', background: '#f8fafc', padding: '8px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  {result.emailStatus.sent
                    ? `Email undangan berhasil dikirim via SMTP ke ${result.emailStatus.count} alamat email pejabat terkait.`
                    : `Status Email SMTP: ${result.emailStatus.reason}`}
                </div>
              )}
            </form>
          )}
        </div>
      </div>

      <SuratUndanganPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        data={
          selectedCase
            ? {
                invitationNumber: selectedCase.invitationNumber,
                bagkNumber,
                caseCode: selectedCase.code,
                caseTitle: selectedCase.title,
                clientName: selectedCase.client?.name,
                dayDateStr: `${dayName || ''}, ${scheduleDate ? new Date(`${scheduleDate}T00:00:00`).toLocaleDateString('id-ID', { dateStyle: 'long' }) : '-'}`,
                timeStr: scheduleTime,
                location: location || '(Belum diisi)',
                dresscode,
                agenda: agenda || '-',
                officials: internalOfficials
                  .filter((o) => selectedIds.includes(o.id))
                  .map((o) => ({ id: o.id, name: o.name, roleLabel: ROLE_LABELS[o.role] || o.role })),
              }
            : null
        }
      />
    </div>
  );
}
