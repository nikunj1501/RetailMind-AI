/**
 * Frontend Phone formatting and normalization utility for Indian phone numbers (+91)
 */

export function formatIndianPhone(phone) {
  if (!phone || typeof phone !== 'string') return '';
  const trimmed = phone.trim();
  if (!trimmed) return '';

  const rawDigits = trimmed.replace(/\D/g, '');
  if (!rawDigits) return trimmed;

  let mobileDigits = rawDigits;
  if (/^\s*\+\s*91/i.test(trimmed) && rawDigits.startsWith('91') && rawDigits.length > 10) {
    mobileDigits = rawDigits.slice(2, 12);
  } else if (rawDigits.length === 12 && rawDigits.startsWith('91')) {
    mobileDigits = rawDigits.slice(2, 12);
  } else if (rawDigits.length === 11 && rawDigits.startsWith('0')) {
    mobileDigits = rawDigits.slice(1, 11);
  } else if (rawDigits.length > 10) {
    mobileDigits = rawDigits.slice(-10);
  } else {
    mobileDigits = rawDigits.slice(0, 10);
  }

  if (mobileDigits.length === 10) {
    return `+91 ${mobileDigits.slice(0, 5)} ${mobileDigits.slice(5)}`;
  }
  if (mobileDigits.length > 5) {
    return `+91 ${mobileDigits.slice(0, 5)} ${mobileDigits.slice(5)}`;
  }
  return `+91 ${mobileDigits}`;
}

/**
 * Interactive input formatter for phone fields as user types
 */
export function formatPhoneInput(val) {
  if (!val || typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed || trimmed === '+' || trimmed === '+9' || trimmed === '+91' || trimmed === '+91 ') {
    return trimmed.startsWith('+') ? trimmed : '';
  }

  const rawDigits = trimmed.replace(/\D/g, '');
  if (!rawDigits) return '';

  let mobileDigits = rawDigits;
  if ((trimmed.startsWith('+91') || trimmed.startsWith('+ 91')) && rawDigits.startsWith('91')) {
    mobileDigits = rawDigits.slice(2, 12);
  } else if (rawDigits.startsWith('91') && rawDigits.length > 10) {
    mobileDigits = rawDigits.slice(2, 12);
  } else if (rawDigits.startsWith('0') && rawDigits.length > 10) {
    mobileDigits = rawDigits.slice(1, 11);
  } else {
    mobileDigits = rawDigits.slice(0, 10);
  }

  if (mobileDigits.length === 0) return '+91 ';
  if (mobileDigits.length <= 5) {
    return `+91 ${mobileDigits}`;
  }
  return `+91 ${mobileDigits.slice(0, 5)} ${mobileDigits.slice(5)}`;
}

export function cleanPhoneDigits(phone) {
  if (!phone || typeof phone !== 'string') return '';
  const rawDigits = phone.replace(/\D/g, '');
  if (rawDigits.length === 12 && rawDigits.startsWith('91')) {
    return rawDigits.slice(2);
  }
  if (rawDigits.length === 11 && rawDigits.startsWith('0')) {
    return rawDigits.slice(1);
  }
  if (rawDigits.length > 10) {
    return rawDigits.slice(-10);
  }
  return rawDigits;
}
