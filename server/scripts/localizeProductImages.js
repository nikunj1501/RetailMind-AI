/*
 * One-off maintenance script: replaces remote product image URLs with files
 * stored in server/uploads/products. Safe to re-run — an already-local image is
 * skipped, and a URL already downloaded is reused rather than fetched twice.
 *
 *   node server/scripts/localizeProductImages.js
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { sniffImageType } = require('../utils/imageStore');

require('dotenv').config();

const IMAGE_DIR = path.join(__dirname, '..', 'uploads', 'products');
const URL_PREFIX = '/uploads/products/';
const MAX_DOWNLOAD_BYTES = 10 * 1024 * 1024;

const localPathFor = (url, extension) =>
  `${URL_PREFIX}${crypto.createHash('sha1').update(url).digest('hex').slice(0, 16)}.${extension}`;

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000), redirect: 'follow' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length === 0) throw new Error('empty response body');
  if (buffer.length > MAX_DOWNLOAD_BYTES) throw new Error(`${buffer.length} bytes exceeds the 10 MB cap`);

  const extension = sniffImageType(buffer);
  if (!extension) throw new Error('response is not a PNG, JPEG or WebP image');

  return { buffer, extension };
}

async function main() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/retailmind_ai';
  await mongoose.connect(uri);
  fs.mkdirSync(IMAGE_DIR, { recursive: true });

  const products = await Product.find({});
  const cache = new Map();
  const failures = [];
  let rewritten = 0;
  let fetched = 0;

  for (const product of products) {
    const remote = [product.imageUrl, ...(product.images || [])].filter((u) => /^https?:/i.test(u || ''));
    if (remote.length === 0) continue;

    let changed = false;
    const localize = async (url) => {
      if (cache.has(url)) return cache.get(url);
      try {
        const { buffer, extension } = await download(url);
        const target = localPathFor(url, extension);
        const absolute = path.join(IMAGE_DIR, path.basename(target));
        if (!fs.existsSync(absolute)) {
          await fs.promises.writeFile(absolute, buffer, { flag: 'wx' }).catch((err) => {
            if (err.code !== 'EEXIST') throw err;
          });
          fetched += 1;
        }
        cache.set(url, target);
        return target;
      } catch (error) {
        failures.push(`${product.sku || product._id}  ${url}\n      ${error.message}`);
        cache.set(url, url);
        return url;
      }
    };

    const nextImageUrl = /^https?:/i.test(product.imageUrl || '') ? await localize(product.imageUrl) : product.imageUrl;
    const nextImages = [];
    for (const image of product.images || []) {
      nextImages.push(/^https?:/i.test(image || '') ? await localize(image) : image);
    }

    if (nextImageUrl !== product.imageUrl) { product.imageUrl = nextImageUrl; changed = true; }
    if (JSON.stringify(nextImages) !== JSON.stringify(product.images || [])) {
      product.images = nextImages;
      changed = true;
    }
    if (!changed) continue;

    await product.save();
    rewritten += 1;
    console.log(`${String(product.sku || product._id).padEnd(14)} ${nextImageUrl}`);
  }

  console.log(`\nproducts: ${products.length}, rewritten: ${rewritten}, downloaded: ${fetched}, cached: ${cache.size} unique URL(s)`);
  if (failures.length > 0) {
    console.log(`\n${failures.length} URL(s) could not be localised and were left untouched:`);
    failures.forEach((line) => console.log('  ' + line));
  }

  await mongoose.disconnect();
  if (failures.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
