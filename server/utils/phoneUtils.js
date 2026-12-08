/**
 * Phone formatting and normalization utility for Indian phone numbers (+91)
 */

function formatIndianPhone(phone) {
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

function cleanPhoneDigits(phone) {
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

function getPhoneVariants(phone) {
  if (!phone) return [];
  const cleanPhone = String(phone).trim();
  const digits = cleanPhone.replace(/\D/g, '');
  const last10 = digits.slice(-10);
  const patterns = [cleanPhone];
  if (digits) patterns.push(digits);
  if (last10 && last10 !== digits) patterns.push(last10);
  if (last10 && last10.length === 10) {
    patterns.push(`+91 ${last10.slice(0, 5)} ${last10.slice(5)}`);
    patterns.push(`+91${last10}`);
    patterns.push(`91${last10}`);
    patterns.push(`+91 ${last10}`);
  }
  return [...new Set(patterns.filter(Boolean))];
}

module.exports = {
  formatIndianPhone,
  cleanPhoneDigits,
  getPhoneVariants,
};
