'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CalendarDays, Clock, MapPin, Mail, Send, Users, CheckSquare, Square, Eye } from 'lucide-react';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';
import SuratUndanganPreviewModal, {
  DRESSCODE_OPTIONS,
} from '../../../src/components/SuratUndanganPreviewModal';
import ClientCaseSelector from '../../../src/components/ClientCaseSelector';
import InlineNotice from '../../../src/components/InlineNotice';

function getIndonesianDay(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(d);
}

export default function KepalaGelarKasusClient({ cases, internalOfficials = [] }) {
  const router = useRouter();
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const [selectedCase, setSelectedCase] = useState(null);
  const [bagkNumber, setBagkNumber] = useState(
    `BAGK/${Math.floor(100 + Math.random() * 900)}/LKBH-STHM/${new Date().getFullYear()}`
  );
  const [scheduleDate, setScheduleDate] = useState(todayStr);
  const [dayName, setDayName] = useState(getIndonesianDay(todayStr));
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [location, setLocation] = useState('');
  const [agenda, setAgenda] = useState('');
  const [dresscode, setDresscode] = useState(DRESSCODE_OPTIONS[2]);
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
    if (scheduleDate < todayStr) {
      const msg = 'Tanggal gelar kasus hanya dapat dipilih mulai hari ini dan ke depan (tidak boleh tanggal sebelumnya).';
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
    <div style={{ maxWidth: 980, margin: '0 auto', paddingBottom: 48 }}>
      <div style={{ marginBottom: 24 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
          SOP-02 · Penjadwalan gelar kasus (Kepala LKBH STHM)
        </span>
        <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, color: 'var(--ink)', margin: '6px 0 8px', letterSpacing: '-0.02em' }}>
          Penjadwalan &amp; Undangan Gelar Kasus
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)', lineHeight: 1.6 }}>
          {!selectedCase
            ? 'Langkah 1: Pilih nama klien dan perkara yang akan dijadwalkan Gelar Kasus.'
            : 'Langkah 2: Atur jadwal rapat Gelar Kasus dan pilih pejabat internal LKBH yang diundang.'}
        </p>
      </div>

      {!selectedCase ? (
        <ClientCaseSelector
          cases={cases}
          selectedCaseId={null}
          onSelectCase={handleSelectCase}
          isPendingFn={(c) => !c.bagkNumber}
          title="Pilih Klien & Perkara untuk Gelar Kasus"
          emptyText="Belum ada berkas tervalidasi yang siap dijadwalkan gelar kasus."
          accentColor="#b45309"
          accentBg="#fffbeb"
          large={true}
          renderCaseBadge={(c) => (
            <span
              style={{
                fontSize: 13,
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 999,
                background: c.bagkNumber ? '#dcfce7' : '#fef3c7',
                color: c.bagkNumber ? '#15803d' : '#b45309',
              }}
            >
              {c.bagkNumber ? 'Sudah Dijadwalkan' : 'Belum Dijadwalkan'}
            </span>
          )}
          renderCaseMeta={(c) => (c.invitationNumber ? `No. Undangan: ${c.invitationNumber}` : 'No. Undangan belum diisi Sekretaris')}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <button
              type="button"
              onClick={() => setSelectedCase(null)}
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
              <ArrowLeft size={18} /> Kembali ke Daftar Klien
            </button>
          </div>

          <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 26 }}>
            <form onSubmit={handleSubmitSchedule} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 14, color: '#475569', fontWeight: 700 }}>{selectedCase.code}</div>
                  <h2 style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: '#0f172a' }}>{selectedCase.title}</h2>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, fontWeight: 700 }}>
                  Nomor Surat Undangan
                  <input
                    value={selectedCase.invitationNumber || ''}
                    readOnly
                    placeholder="Belum diinput Sekretaris LKBH"
                    style={{
                      padding: '12px 14px',
                      borderRadius: 8,
                      border: `1.5px solid ${selectedCase.invitationNumber ? '#86efac' : '#fca5a5'}`,
                      fontSize: 15,
                      background: selectedCase.invitationNumber ? '#f0fdf4' : '#fef2f2',
                      color: selectedCase.invitationNumber ? '#166534' : '#991b1b',
                      fontWeight: 700,
                    }}
                  />
                  {!selectedCase.invitationNumber && (
                    <span style={{ fontSize: 13.5, color: '#dc2626', fontWeight: 600 }}>
                      Sekretaris wajib mengisi Nomor Surat Undangan terlebih dahulu sebelum surat undangan dapat dikeluarkan.
                    </span>
                  )}
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, fontWeight: 700 }}>
                  Nomor Agenda BAGK
                  <span style={{ fontSize: 13, fontWeight: 500, color: '#475569' }}>
                    Contoh: <strong>BAGK/012/LKBH-STHM/2026</strong>
                  </span>
                  <input
                    value={bagkNumber}
                    onChange={(e) => setBagkNumber(e.target.value)}
                    required
                    placeholder="Nomor Agenda BAGK"
                    style={{ padding: '12px 14px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 15, background: '#fff', color: '#0f172a', fontWeight: 600 }}
                  />
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, fontWeight: 700 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><CalendarDays size={16} /> Hari</span>
                  <input
                    value={dayName}
                    onChange={(e) => setDayName(filterSafeTextInput(e.target.value, setErrorMsg))}
                    required
                    placeholder="Misal: Kamis"
                    style={{ padding: '12px 14px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 15 }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, fontWeight: 700 }}>
                  Tanggal
                  <input
                    type="date"
                    min={todayStr}
                    value={scheduleDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    required
                    style={{ padding: '12px 14px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 15 }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, fontWeight: 700 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Clock size={16} /> Jam (WIB)</span>
                  <input
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    required
                    style={{ padding: '12px 14px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 15 }}
                  />
                </label>
              </div>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, fontWeight: 700 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><MapPin size={16} /> Lokasi Gelar Kasus</span>
                <input
                  value={location}
                  onChange={(e) => setLocation(filterSafeTextInput(e.target.value, setErrorMsg))}
                  required
                  placeholder="Contoh: Ruang Rapat Utama LKBH STHM Lt. 2, Jakarta Timur"
                  style={{ padding: '12px 14px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 15 }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, fontWeight: 700 }}>
                Pakaian / Dresscode
                <select
                  value={dresscode}
                  onChange={(e) => setDresscode(e.target.value)}
                  style={{ padding: '12px 14px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 15, background: '#fff' }}
                >
                  {DRESSCODE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, fontWeight: 700 }}>
                Agenda / Keterangan Gelar Kasus
                <textarea
                  rows={3}
                  value={agenda}
                  onChange={(e) => setAgenda(filterSafeTextInput(e.target.value, setErrorMsg))}
                  placeholder="Tuliskan agenda pembahasan, pokok perkara, atau berkas yang perlu disiapkan peserta rapat."
                  style={{ padding: '12px 14px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 15 }}
                />
              </label>

              {/* Daftar Penerima Email Pejabat Internal */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 16, background: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
                    <Users size={18} /> Penerima Email Undangan Pejabat Internal ({selectedIds.length} / {internalOfficials.length})
                  </div>
                  <button
                    type="button"
                    onClick={toggleAllRecipients}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '6px 12px', borderRadius: 6, border: '1px solid #cbd5e1',
                      background: '#fff', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', color: '#334155',
                    }}
                  >
                    {allSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                    {allSelected ? 'Hapus Semua Pilihan' : 'Pilih Semua Pejabat'}
                  </button>
                </div>

                <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {internalOfficials.map((official) => {
                    const checked = selectedIds.includes(official.id);
                    return (
                      <label
                        key={official.id}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                          padding: '10px 12px', borderRadius: 8, cursor: 'pointer',
                          background: checked ? '#fff' : '#f1f5f9',
                          border: `1.5px solid ${checked ? '#cbd5e1' : '#e2e8f0'}`,
                          fontSize: 14,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRecipient(official.id)}
                            style={{ width: 18, height: 18 }}
                          />
                          <div>
                            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14.5 }}>{official.name}</div>
                            <div style={{ fontSize: 13, color: '#475569', display: 'flex', alignItems: 'center', gap: 5 }}>
                              <Mail size={13} /> {official.email}
                            </div>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    padding: '14px 20px', borderRadius: 10, border: '1.5px solid #1e40af',
                    background: '#eff6ff', color: '#1e40af', fontSize: 15, fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Eye size={18} /> Preview &amp; Cetak Surat Undangan
                </button>
                <button
                  type="submit"
                  disabled={loading || selectedIds.length === 0 || !selectedCase.invitationNumber}
                  style={{
                    flex: 1,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    padding: '14px 20px', borderRadius: 10, border: 'none',
                    background: !selectedCase.invitationNumber ? '#94a3b8' : '#16a34a',
                    color: '#fff', fontSize: 15.5, fontWeight: 700,
                    cursor: loading ? 'wait' : !selectedCase.invitationNumber ? 'not-allowed' : 'pointer',
                  }}
                >
                  <Send size={18} /> {loading ? 'Menyimpan & Mengirim Email Undangan...' : `Tetapkan Jadwal & Kirim Email Undangan (${selectedIds.length} Pejabat)`}
                </button>
              </div>
              <InlineNotice notice={formNotice.text ? formNotice : errorMsg ? { type: 'error', text: errorMsg } : null} style={{ marginTop: 2 }} />
            </form>
          </div>
        </div>
      )}

      <SuratUndanganPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        canPrintPhysical={true}
        defaultMode="daring"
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
                  .map((o) => ({ id: o.id, name: o.name })),
              }
            : null
        }
      />
    </div>
  );
}
