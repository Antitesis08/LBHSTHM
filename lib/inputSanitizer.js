// Aturan sanitasi & validasi input form anti-query injection
// Hanya mengizinkan huruf (alfabet), angka, titik (.), koma (,), serta spasi/baris baru
export const SAFE_TEXT_REGEX = /^[a-zA-Z0-9.,\s]*$/;
export const SAFE_PHONE_REGEX = /^[0-9]*$/;
export const SAFE_EMAIL_DISALLOWED_REGEX = /['";<>\\()\s]/;
export const SIMPLE_EMAIL_REGEX = /^[^\s@'";<>\\()]+@[^\s@'";<>\\()]+\.[^\s@'";<>\\()]+$/;

export const SAFE_TEXT_ERROR_MSG =
  'Karakter tidak diizinkan! Karakter pembentuk query dilarang, hanya huruf (alfabet), angka, titik (.), dan koma (,) yang diperbolehkan.';

let alertDismissTimer = null;

function removeRedAlert() {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('lbh-red-alert-overlay');
  if (existing) existing.remove();
  if (alertDismissTimer) {
    clearTimeout(alertDismissTimer);
    alertDismissTimer = null;
  }
}

export function showValidationAlert(message) {
  if (typeof document === 'undefined' || !message) return;

  const existingMsg = document.getElementById('lbh-red-alert-message');
  if (existingMsg) {
    existingMsg.textContent = message;
    if (alertDismissTimer) clearTimeout(alertDismissTimer);
    alertDismissTimer = setTimeout(removeRedAlert, 4500);
    return;
  }

  const overlay = document.createElement('div');
  overlay.id = 'lbh-red-alert-overlay';
  overlay.setAttribute('role', 'alertdialog');
  overlay.setAttribute('aria-modal', 'true');
  Object.assign(overlay.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '100000',
    background: 'rgba(127, 29, 29, 0.45)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
  });

  const card = document.createElement('div');
  Object.assign(card.style, {
    width: '100%',
    maxWidth: '420px',
    background: '#fef2f2',
    border: '2px solid #dc2626',
    borderRadius: '12px',
    overflow: 'hidden',
    boxShadow: '0 20px 45px rgba(185, 28, 28, 0.35)',
    fontFamily: 'inherit',
  });

  const header = document.createElement('div');
  Object.assign(header.style, {
    background: '#dc2626',
    color: '#ffffff',
    padding: '12px 16px',
    fontSize: '14px',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
  });
  header.textContent = '⚠ Peringatan Pengisian Form';

  const body = document.createElement('div');
  Object.assign(body.style, {
    padding: '18px 16px 14px',
    color: '#991b1b',
    fontSize: '13.5px',
    fontWeight: '600',
    lineHeight: '1.55',
  });
  const msgEl = document.createElement('div');
  msgEl.id = 'lbh-red-alert-message';
  msgEl.textContent = message;
  body.appendChild(msgEl);

  const footer = document.createElement('div');
  Object.assign(footer.style, {
    padding: '0 16px 14px',
    display: 'flex',
    justifyContent: 'flex-end',
  });

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = 'Mengerti';
  Object.assign(closeBtn.style, {
    background: '#dc2626',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 18px',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
  });

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      window.removeEventListener('keydown', onKeyDown);
      removeRedAlert();
    }
  };

  const handleClose = () => {
    window.removeEventListener('keydown', onKeyDown);
    removeRedAlert();
  };

  closeBtn.addEventListener('click', handleClose);
  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay) handleClose();
  });
  window.addEventListener('keydown', onKeyDown);

  footer.appendChild(closeBtn);
  card.appendChild(header);
  card.appendChild(body);
  card.appendChild(footer);
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  alertDismissTimer = setTimeout(handleClose, 4500);
}

export function filterSafeTextInput(rawValue, onBlocked) {
  const str = String(rawValue ?? '');
  if (SAFE_TEXT_REGEX.test(str)) return str;
  const cleaned = str.replace(/[^a-zA-Z0-9.,\s]/g, '');
  showValidationAlert(SAFE_TEXT_ERROR_MSG);
  onBlocked?.(SAFE_TEXT_ERROR_MSG);
  return cleaned;
}

export function filterSafePhoneInput(rawValue, onBlocked) {
  const str = String(rawValue ?? '');
  if (SAFE_PHONE_REGEX.test(str)) return str;
  const cleaned = str.replace(/[^0-9]/g, '');
  const msg = 'Nomor telepon hanya boleh berisi angka (0-9).';
  showValidationAlert(msg);
  onBlocked?.(msg);
  return cleaned;
}

export function filterSafeEmailInput(rawValue, onBlocked) {
  const str = String(rawValue ?? '');
  if (!SAFE_EMAIL_DISALLOWED_REGEX.test(str)) return str;
  const cleaned = str.replace(/['";<>\\()\s]/g, '');
  const msg = 'Karakter query tidak diperbolehkan pada alamat email.';
  showValidationAlert(msg);
  onBlocked?.(msg);
  return cleaned;
}

export function validateSafeText(value, { label = 'Isian', minLength = 0, required = true } = {}) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    if (!required) return null;
    return `${label} wajib diisi${minLength > 0 ? ` (minimal ${minLength} karakter)` : ''}.`;
  }
  if (!SAFE_TEXT_REGEX.test(trimmed)) {
    return `${label}: ${SAFE_TEXT_ERROR_MSG}`;
  }
  if (minLength > 0 && trimmed.length < minLength) {
    return `${label} masih kurang dari syarat minimal ${minLength} karakter (saat ini ${trimmed.length} karakter).`;
  }
  return null;
}

export function validateSafePhone(value, { label = 'Nomor Telepon', minLength = 8, required = false } = {}) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return required ? `${label} wajib diisi (minimal ${minLength} angka).` : null;
  }
  if (!SAFE_PHONE_REGEX.test(trimmed)) {
    return `${label} hanya boleh berisi angka (0-9).`;
  }
  if (trimmed.length < minLength) {
    return `${label} masih kurang dari syarat minimal ${minLength} angka (saat ini ${trimmed.length} angka).`;
  }
  return null;
}

export function validateSafeEmail(value, { label = 'Email' } = {}) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return `${label} wajib diisi.`;
  if (SAFE_EMAIL_DISALLOWED_REGEX.test(trimmed) || !SIMPLE_EMAIL_REGEX.test(trimmed)) {
    return `${label} tidak valid atau mengandung karakter terlarang.`;
  }
  return null;
}
