import nodemailer from 'nodemailer';

/**
 * Formats an HTML & plain-text Gelar Kasus invitation email for internal LKBH STHM officials.
 */
export function buildGelarKasusEmail({
  invitationNumber,
  bagkNumber,
  caseCode,
  caseTitle,
  clientName,
  dayName,
  dateStr,
  timeStr,
  location,
  dresscode,
  agenda,
  officials = [],
  attendanceNote = 'Dimohon hadir 15 menit sebelum rapat dimulai.',
}) {
  const subject = `Undangan Rapat Gelar Kasus [${caseCode}] — ${bagkNumber}`;
  const todayLong = new Date().toLocaleDateString('id-ID', { dateStyle: 'long' });

  const officialNames = (officials || [])
    .map((o) => (typeof o === 'string' ? o : o?.name))
    .filter(Boolean);

  const officialsText = officialNames.length
    ? ['', 'Pejabat Terundang:', ...officialNames.map((name, idx) => `${idx + 1}. ${name}`)]
    : [];

  const text = [
    'UNDANGAN RAPAT GELAR KASUS — LKBH STHM',
    `No. Surat Undangan : ${invitationNumber || '-'}`,
    `Nomor Agenda BAGK  : ${bagkNumber}`,
    '',
    'Yth. Bapak/Ibu Pejabat Internal LKBH STHM,',
    'Dengan hormat, bersama ini kami mengundang Bapak/Ibu untuk menghadiri Rapat Gelar Kasus dengan rincian sebagai berikut:',
    '',
    `Kode Perkara : ${caseCode}`,
    `Judul Perkara: ${caseTitle}`,
    `Pemohon      : ${clientName || '-'}`,
    `Hari/Tanggal : ${dayName}, ${dateStr}`,
    `Waktu        : ${timeStr} WIB`,
    `Lokasi       : ${location}`,
    `Dresscode    : ${dresscode || 'Pakaian yang berlaku pada hari tersebut'}`,
    `Agenda       : ${agenda || '-'}`,
    ...officialsText,
    '',
    `Catatan: ${attendanceNote}`,
    '',
    'Atas perhatian dan kehadirannya kami ucapkan terima kasih.',
    '',
    `Jakarta, ${todayLong}`,
    'Tertanda,',
    'Kepala LKBH STHM',
  ].join('\n');

  const officialsHtml = officialNames.length
    ? `<div style="margin: 14px 0;">
        <div style="font-weight: 700; margin-bottom: 6px;">Pejabat Terundang (${officialNames.length}):</div>
        <ol style="margin: 0; padding-left: 20px;">
          ${officialNames.map((name) => `<li style="margin-bottom: 2px;">${name}</li>`).join('')}
        </ol>
      </div>`
    : '';

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; color: #0f172a; max-width: 640px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
      <div style="background: #1e293b; color: #ffffff; padding: 18px 24px;">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #fbbf24; font-weight: 700;">Lembaga Konsultasi dan Bantuan Hukum STHM</div>
        <h2 style="margin: 6px 0 0; font-size: 18px;">Undangan Rapat Gelar Kasus</h2>
        <div style="font-size: 12px; color: #cbd5e1; margin-top: 4px;">No. Surat: ${invitationNumber || '-'} | Agenda BAGK: ${bagkNumber}</div>
      </div>
      <div style="padding: 22px 24px; font-size: 14px; line-height: 1.6;">
        <p style="margin-top: 0;">Yth. Bapak/Ibu Pejabat Internal LKBH STHM,</p>
        <p>Dengan hormat, kami mengundang Bapak/Ibu untuk menghadiri <strong>Rapat Gelar Kasus</strong> dengan rincian jadwal berikut:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; background: #f8fafc; border: 1px solid #e2e8f0;">
          <tr><td style="padding: 8px 12px; font-weight: 700; width: 34%; border-bottom: 1px solid #e2e8f0;">No. Surat Undangan</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${invitationNumber || '-'}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">Kode & Judul Perkara</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><strong>${caseCode}</strong> — ${caseTitle}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">Pemohon (Klien)</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${clientName || '-'}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">Hari / Tanggal</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${dayName}, ${dateStr}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">Waktu</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${timeStr} WIB</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">Lokasi</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${location}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">Pakaian (Dresscode)</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${dresscode || 'Pakaian yang berlaku pada hari tersebut'}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 700;">Agenda / Keterangan</td><td style="padding: 8px 12px;">${agenda || '-'}</td></tr>
        </table>
        ${officialsHtml}
        <div style="margin: 14px 0; padding: 10px 14px; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 6px; color: #92400e; font-weight: 700;">
          Catatan: ${attendanceNote}
        </div>
        <p style="margin-bottom: 18px;">Demikian undangan ini kami sampaikan. Atas perhatian dan kehadirannya kami ucapkan terima kasih.</p>
        <div style="width: 240px; margin-left: auto; text-align: center; line-height: 1.5;">
          <div>Jakarta, ${todayLong}</div>
          <div>Tertanda,</div>
          <div style="font-weight: 700;">Kepala LKBH STHM</div>
        </div>
      </div>
    </div>
  `;

  return { subject, text, html };
}

/**
 * Sends email via SMTP using nodemailer when SMTP_HOST/SMTP_USER/SMTP_PASS are configured.
 * Falls back gracefully when SMTP is not yet configured in .env.
 */
export async function sendInvitationEmails({ recipients, subject, text, html }) {
  const emails = recipients.map((r) => r.email).filter(Boolean);
  if (emails.length === 0) {
    return { sent: false, count: 0, reason: 'Tidak ada alamat email penerima yang dipilih.' };
  }

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user || 'noreply@lkbh-sthm.ac.id';

  if (!host || !user || !pass) {
    return {
      sent: false,
      count: emails.length,
      reason: 'SMTP_HOST / SMTP_USER / SMTP_PASS belum diisi di .env (jadwal & notifikasi in-app tetap terkirim).',
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from,
      to: emails.join(', '),
      subject,
      text,
      html,
    });

    return { sent: true, count: emails.length, reason: null };
  } catch (err) {
    console.error('SMTP send failed:', err);
    return {
      sent: false,
      count: emails.length,
      reason: `Gagal mengirim via SMTP (${err.message}). Jadwal & notifikasi in-app tetap tersimpan.`,
    };
  }
}
