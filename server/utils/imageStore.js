const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const DATA_URL = /^data:(image\/(?:png|jpe?g|webp));base64,([A-Za-z0-9+/=]+)$/i;

// The declared MIME type is attacker-controlled, so the file signature decides what is stored.
function sniffImageType(buffer) {
  if (buffer.length > 8 && buffer.slice(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length > 12 && buffer.slice(0, 4).toString('ascii') === 'RIFF' && buffer.slice(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

function readImageDataUrl(value) {
  const match = typeof value === 'string' ? value.match(DATA_URL) : null;
  if (!match) return { ok: false, status: 400, message: 'Upload a PNG, JPEG or WebP image.' };

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) return { ok: false, status: 400, message: 'The image is empty.' };
  if (buffer.length > MAX_IMAGE_BYTES) return { ok: false, status: 413, message: 'Image is larger than 4 MB.' };

  const extension = sniffImageType(buffer);
  if (!extension) return { ok: false, status: 400, message: 'Upload a real PNG, JPEG or WebP image.' };
  return { ok: true, buffer, extension };
}

function uniqueFilename(prefix, extension) {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${extension}`;
}

async function saveImage(dir, filename, buffer) {
  await fs.promises.mkdir(dir, { recursive: true });
  await fs.promises.writeFile(path.join(dir, filename), buffer, { flag: 'wx' });
}

function isStoredImage(publicPrefix, url) {
  return typeof url === 'string' && url.startsWith(publicPrefix);
}

// Only ever resolves to a file inside dir; anything else returns null.
function resolveStoredFile(dir, publicPrefix, url) {
  if (!isStoredImage(publicPrefix, url)) return null;
  const filename = path.basename(url);
  if (!/^[A-Za-z0-9._-]+$/.test(filename) || filename.startsWith('.')) return null;
  const absolute = path.resolve(dir, filename);
  return absolute.startsWith(path.resolve(dir) + path.sep) ? absolute : null;
}

async function unlinkStoredFile(dir, publicPrefix, url) {
  const target = resolveStoredFile(dir, publicPrefix, url);
  if (!target) return;
  await fs.promises.rm(target, { force: true });
}

module.exports = {
  MAX_IMAGE_BYTES,
  isStoredImage,
  readImageDataUrl,
  saveImage,
  sniffImageType,
  uniqueFilename,
  unlinkStoredFile,
};
