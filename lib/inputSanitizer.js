// Aturan sanitasi & validasi input form anti-query injection
// Hanya mengizinkan huruf (alfabet), angka, titik (.), koma (,), serta spasi/baris baru
export const SAFE_TEXT_REGEX = /^[a-zA-Z0-9.,\s]*$/;
export const SAFE_PHONE_REGEX = /^[0-9]*$/;
export const SAFE_EMAIL_DISALLOWED_REGEX = /['";<>\\()\s]/;
export const SIMPLE_EMAIL_REGEX = /^[^\s@'";<>\\()]+@[^\s@'";<>\\()]+\.[^\s@'";<>\\()]+$/;

export const SAFE_TEXT_ERROR_MSG =
  'Karakter tidak diizinkan! Karakter pembentuk query dilarang, hanya huruf (alfabet), angka, titik (.), dan koma (,) yang diperbolehkan.';

export function showValidationAlert(message) {
  if (typeof window === 'undefined' || !message) return;
  window.dispatchEvent(
    new CustomEvent('lbh:toast', {
      detail: { text: String(message), type: 'error' },
    })
  );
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
