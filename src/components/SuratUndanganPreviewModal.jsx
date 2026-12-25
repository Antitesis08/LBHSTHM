'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';

export const DRESSCODE_OPTIONS = [
  'PDL',
  'PDH',
  'Pakaian yang berlaku pada hari tersebut',
];

export const ATTENDANCE_NOTE =
  'Dimohon hadir 15 menit sebelum rapat dimulai.';

function buildPrintableHtml(data) {
  const officialsHtml = (data.officials || [])
    .map((o, i) => `<li>${i + 1}. ${o.name}</li>`)
    .join('');

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Surat Undangan Gelar Kasus — ${data.caseCode || ''}</title>
<style>
  body { font-family: 'Times New Roman', serif; color: #111; margin: 32px 44px; line-height: 1.55; font-size: 13pt; }
  .kop { text-align: center; border-bottom: 3px double #111; padding-bottom: 10px; margin-bottom: 18px; }
  .kop h2 { margin: 0; font-size: 14pt; letter-spacing: 0.4px; }
  .kop h1 { margin: 2px 0; font-size: 15pt; }
  .kop p { margin: 2px 0 0; font-size: 10.5pt; font-style: italic; }
  .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
  .meta-table td { padding: 2px 4px; vertical-align: top; }
  .detail-table { width: 100%; border-collapse: collapse; margin: 12px 0 14px 20px; }
  .detail-table td { padding: 3px 6px; vertical-align: top; }
  .notice { border: 1px solid #333; background: #f8fafc; padding: 10px 14px; margin: 14px 0; font-weight: bold; }
  .sig { width: 260px; margin-left: auto; margin-top: 28px; text-align: center; }
  ul.officials { list-style: none; padding-left: 16px; margin: 6px 0; }
  @media print { body { margin: 18mm 20mm; } }
</style>
</head>
<body>
  <div class="kop">
    <h2>SEKOLAH TINGGI HUKUM MILITER (STHM) DITKUMAD</h2>
    <h1>LEMBAGA KONSULTASI DAN BANTUAN HUKUM (LKBH STHM)</h1>
    <p>Jl. Matraman Raya No. 126, Jakarta Timur — "Viyata Wira Casana"</p>
  </div>

  <table class="meta-table">
    <tr><td style="width:120px">Nomor</td><td>: <strong>${data.invitationNumber || '(Belum ditetapkan Sekretaris)'}</strong></td></tr>
    <tr><td>Klasifikasi</td><td>: Biasa / Internal LKBH STHM</td></tr>
    <tr><td>Lampiran</td><td>: Berkas Perkara ${data.caseCode || '-'}</td></tr>
    <tr><td>Perihal</td><td>: <strong>Undangan Rapat Gelar Kasus (${data.bagkNumber || 'BAGK'})</strong></td></tr>
  </table>

  <p>Kepada Yth.<br/>Para Pejabat Internal LKBH STHM<br/>di Tempat</p>

  <p>Dengan hormat,<br/>
  Sehubungan dengan permohonan bantuan hukum perkara <strong>${data.caseCode || '-'} — ${data.caseTitle || '-'}</strong> atas nama Pemohon/Klien <strong>${data.clientName || '-'}</strong>, bersama ini kami mengundang Bapak/Ibu untuk menghadiri Rapat Gelar Kasus pada:</p>

  <table class="detail-table">
    <tr><td style="width:160px">Hari / Tanggal</td><td>: ${data.dayDateStr || '-'}</td></tr>
    <tr><td>Waktu</td><td>: ${data.timeStr || '-'} WIB</td></tr>
    <tr><td>Tempat / Lokasi</td><td>: ${data.location || '-'}</td></tr>
    <tr><td>Pakaian (Dresscode)</td><td>: <strong>${data.dresscode || 'Pakaian yang berlaku pada hari tersebut'}</strong></td></tr>
    <tr><td>Agenda</td><td>: ${data.agenda || 'Pembahasan kelayakan berkas, uji conflict of interest, dan rekomendasi tindak lanjut.'}</td></tr>
  </table>

  ${officialsHtml ? `<p style="margin-bottom:4px"><strong>Pejabat Terundang:</strong></p><ul class="officials">${officialsHtml}</ul>` : ''}

  <div class="notice">Catatan: ${ATTENDANCE_NOTE}</div>

  <p>Demikian undangan ini disampaikan. Atas perhatian dan kehadiran Bapak/Ibu, kami ucapkan terima kasih.</p>

  <div class="sig">
    <div>Jakarta, ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</div>
    <div style="font-weight:bold; margin-bottom:64px">Kepala LKBH STHM,</div>
    <div style="font-weight:bold">(${data.senderName || 'Kepala LKBH STHM'})</div>
  </div>
</body>
</html>`;
}

export default function SuratUndanganPreviewModal({
  open,
  onClose,
  data,
  canPrintPhysical = true,
  defaultMode = 'daring',
}) {
  const [mode, setMode] = useState(defaultMode);

  useEffect(() => {
    if (open) setMode(defaultMode);
  }, [open, defaultMode]);

  if (!open || !data) return null;

  const activeMode = canPrintPhysical ? mode : 'daring';

  const handlePrint = () => {
    if (!canPrintPhysical) return;
    const win = window.open('', '_blank', 'width=900,height=750');
    if (!win) {
      window.print();
      return;
    }
    win.document.open();
    win.document.write(buildPrintableHtml(data));
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 250);
  };

  const modalContent = (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.58)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        zIndex: 9999,
        overflowY: 'auto',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 12,
          maxWidth: 780,
          width: '100%',
          maxHeight: 'calc(100vh - 48px)',
          margin: 'auto',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 40px rgba(0,0,0,0.28)',
        }}
      >
        <div
          style={{
            padding: '12px 18px',
            background: '#1e293b',
            color: '#fff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <strong style={{ fontSize: 14 }}>Pratinjau Surat Undangan Rapat Gelar Kasus</strong>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {canPrintPhysical && (
              <>
                <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.1)', borderRadius: 6, padding: 2, gap: 2 }}>
                  <button
                    type="button"
                    onClick={() => setMode('daring')}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 5,
                      border: 'none',
                      background: activeMode === 'daring' ? '#1F4E42' : 'transparent',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Versi Daring
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('cetak')}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 5,
                      border: 'none',
                      background: activeMode === 'cetak' ? '#b45309' : 'transparent',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Versi Cetak (TTD Basah)
                  </button>
                </div>
                {activeMode === 'cetak' && (
                  <button
                    type="button"
                    onClick={handlePrint}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 12px',
                      borderRadius: 6,
                      border: 'none',
                      background: '#15803D',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Printer size={14} /> Cetak (Print) Surat Undangan
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: 'none',
                color: '#fff',
                borderRadius: 6,
                padding: 6,
                cursor: 'pointer',
                display: 'inline-flex',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div style={{ padding: 24, overflowY: 'auto', fontFamily: "'Times New Roman', serif", color: '#0f172a', fontSize: 14, lineHeight: 1.6 }}>
          <div style={{ textAlign: 'center', borderBottom: '3px double #0f172a', paddingBottom: 10, marginBottom: 16 }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>SEKOLAH TINGGI HUKUM MILITER (STHM) DITKUMAD</div>
            <div style={{ fontSize: 16, fontWeight: 800 }}>LEMBAGA KONSULTASI DAN BANTUAN HUKUM (LKBH STHM)</div>
            <div style={{ fontSize: 12, fontStyle: 'italic' }}>Jl. Matraman Raya No. 126, Jakarta Timur — &ldquo;Viyata Wira Casana&rdquo;</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', rowGap: 4, marginBottom: 14 }}>
            <div>Nomor</div>
            <div>: <strong>{data.invitationNumber || '(Belum ditetapkan Sekretaris)'}</strong></div>
            <div>Klasifikasi</div>
            <div>: Biasa / Internal LKBH STHM</div>
            <div>Lampiran</div>
            <div>: Berkas Perkara {data.caseCode || '-'}</div>
            <div>Perihal</div>
            <div>: <strong>Undangan Rapat Gelar Kasus ({data.bagkNumber || 'BAGK'})</strong></div>
          </div>

          <p style={{ margin: '0 0 10px' }}>
            Kepada Yth.<br />
            Para Pejabat Internal LKBH STHM<br />
            di Tempat
          </p>

          <p style={{ margin: '0 0 10px' }}>
            Dengan hormat, sehubungan dengan permohonan bantuan hukum perkara <strong>{data.caseCode} — {data.caseTitle}</strong> atas nama Pemohon/Klien <strong>{data.clientName}</strong>, bersama ini kami mengundang Bapak/Ibu untuk menghadiri Rapat Gelar Kasus pada:
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', rowGap: 5, margin: '10px 0 14px 16px' }}>
            <div>Hari / Tanggal</div>
            <div>: {data.dayDateStr || '-'}</div>
            <div>Waktu</div>
            <div>: {data.timeStr || '-'} WIB</div>
            <div>Tempat / Lokasi</div>
            <div>: {data.location || '-'}</div>
            <div>Pakaian (Dresscode)</div>
            <div>: <strong>{data.dresscode || 'Pakaian yang berlaku pada hari tersebut'}</strong></div>
            <div>Agenda</div>
            <div>: {data.agenda || 'Pembahasan kelayakan berkas, uji conflict of interest, dan rekomendasi tindak lanjut.'}</div>
          </div>

          {Array.isArray(data.officials) && data.officials.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <strong>Pejabat Terundang ({data.officials.length}):</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>
                {data.officials.map((o, idx) => (
                  <li key={o.id || idx}>
                    {o.name}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div style={{ border: '1px solid #334155', background: '#f8fafc', padding: '10px 14px', margin: '14px 0', fontWeight: 700, borderRadius: 6 }}>
            Catatan: {ATTENDANCE_NOTE}
          </div>

          <p style={{ margin: '0 0 24px' }}>
            Demikian undangan ini disampaikan. Atas perhatian dan kehadiran Bapak/Ibu, kami ucapkan terima kasih.
          </p>

          {activeMode === 'cetak' ? (
            <div style={{ width: 240, marginLeft: 'auto', textAlign: 'center' }}>
              <div>Jakarta, {new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</div>
              <div style={{ fontWeight: 700, marginBottom: 56 }}>Kepala LKBH STHM,</div>
              <div style={{ fontWeight: 700 }}>({data.senderName || 'Kepala LKBH STHM'})</div>
            </div>
          ) : (
            <div style={{ width: 240, marginLeft: 'auto', textAlign: 'center', lineHeight: 1.5 }}>
              <div>Jakarta, {new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</div>
              <div>Tertanda,</div>
              <div style={{ fontWeight: 700 }}>Kepala LKBH STHM</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
