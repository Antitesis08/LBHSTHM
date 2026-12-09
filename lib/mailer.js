import nodemailer from 'nodemailer';

/**
 * Formats an HTML & plain-text Gelar Kasus invitation email for internal LKBH STHM officials.
 */
export function buildGelarKasusEmail({
  bagkNumber,
  caseCode,
  caseTitle,
  clientName,
  dayName,
  dateStr,
  timeStr,
  location,
  agenda,
  senderName,
}) {
  const subject = `Undangan Rapat Gelar Kasus [${caseCode}] — ${bagkNumber}`;

  const text = [
    'UNDANGAN RAPAT GELAR KASUS — LKBH STHM',
    `Nomor: ${bagkNumber}`,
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
    `Agenda       : ${agenda || '-'}`,
    '',
    'Atas perhatian dan kehadirannya kami ucapkan terima kasih.',
    `Hormat kami,`,
    `${senderName} (Kepala LKBH STHM)`,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; color: #0f172a; max-width: 640px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
      <div style="background: #1e293b; color: #ffffff; padding: 18px 24px;">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #fbbf24; font-weight: 700;">Lembaga Konsultasi dan Bantuan Hukum STHM</div>
        <h2 style="margin: 6px 0 0; font-size: 18px;">Undangan Rapat Gelar Kasus</h2>
        <div style="font-size: 12px; color: #cbd5e1; margin-top: 4px;">Nomor: ${bagkNumber}</div>
      </div>
      <div style="padding: 22px 24px; font-size: 14px; line-height: 1.6;">
        <p style="margin-top: 0;">Yth. Bapak/Ibu Pejabat Internal LKBH STHM,</p>
        <p>Dengan hormat, kami mengundang Bapak/Ibu untuk menghadiri <strong>Rapat Gelar Kasus</strong> dengan rincian jadwal berikut:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; background: #f8fafc; border: 1px solid #e2e8f0;">
          <tr><td style="padding: 8px 12px; font-weight: 700; width: 34%; border-bottom: 1px solid #e2e8f0;">Kode & Judul Perkara</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><strong>${caseCode}</strong> — ${caseTitle}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">Pemohon (Klien)</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${clientName || '-'}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">Hari / Tanggal</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${dayName}, ${dateStr}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">Waktu</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${timeStr} WIB</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #e2e8f0;">Lokasi</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${location}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 700;">Agenda / Keterangan</td><td style="padding: 8px 12px;">${agenda || '-'}</td></tr>
        </table>
        <p style="margin-bottom: 0;">Demikian undangan ini kami sampaikan. Atas perhatian dan kehadirannya kami ucapkan terima kasih.</p>
        <p style="margin-top: 16px; font-weight: 700;">Hormat kami,<br/>${senderName}<br/><span style="font-weight: 400; color: #64748b; font-size: 12px;">Kepala LKBH STHM</span></p>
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
