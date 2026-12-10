import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import sharp from 'sharp';
import { config } from './config.js';

sharp.cache(false);
sharp.concurrency(2);

export class UploadError extends Error { constructor(msg, status = 400) { super(msg); this.status = status; this.expose = true; } }

export function sniff(buf) {
  if (buf.length < 8) return null;
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf';
  const head = buf.subarray(0, 2048).toString('utf8').replace(/^﻿/, '').trimStart();
  if (/^(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(head)) return 'svg';
  return null;
}

const SVG_FORBIDDEN = [
  /<script/i, /<foreignObject/i, /<!ENTITY/i, /<!DOCTYPE/i, /<iframe/i, /<embed/i, /<object/i, /<use[\s>]/i,
  /<animate/i, /<set[\s>]/i, /<handler/i, /<listener/i, /\son[a-z]+\s*=/i, /javascript:/i, /vbscript:/i,
  /@import/i, /url\(\s*['"]?\s*(?!#)/i, /(xlink:)?href\s*=\s*["']\s*(?!#|data:image\/(png|jpeg|webp);base64,)/i, /<\?xml-stylesheet/i,
];
export function screenSvg(text) {
  if (text.length > 2 * 1024 * 1024) throw new UploadError('SVG files must be under 2 MB.');
  for (const re of SVG_FORBIDDEN) if (re.test(text)) throw new UploadError('This SVG contains scripts, external references or other active content and cannot be accepted. Please export a plain SVG or a PNG.');
}
export function screenPdf(buf) {
  const s = buf.toString('latin1');
  if (!/%%EOF\s*$/.test(s.slice(-1024))) throw new UploadError('This PDF appears to be incomplete or damaged.');
  if (/\/(JavaScript|JS|Launch|EmbeddedFile|RichMedia|XFA|OpenAction\s*<<[^>]*\/S\s*\/JavaScript)\b/.test(s)) throw new UploadError('This PDF contains scripts or embedded files and cannot be accepted. Please export a flattened PDF, PNG or SVG.');
}

function dirFor(sub) {
  const now = new Date();
  const d = path.join(config.storageDir, sub, String(now.getUTCFullYear()), String(now.getUTCMonth() + 1).padStart(2, '0'));
  fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  return d;
}
function writePrivate(dir, ext, data) {
  const name = crypto.randomBytes(18).toString('hex') + '.' + ext;
  const full = path.join(dir, name);
  fs.writeFileSync(full, data, { mode: 0o600, flag: 'wx' });
  return path.relative(config.storageDir, full);
}
export function resolveStored(rel) {
  const full = path.resolve(config.storageDir, rel);
  if (!full.startsWith(config.storageDir + path.sep)) throw new Error('Path traversal blocked');
  return full;
}

async function malwareScan(fullPath) {
  const bin = process.env.CLAMSCAN_BIN;
  if (!bin) return { scanned: false };
  return new Promise((resolve, reject) => {
    execFile(bin, ['--no-summary', '--stdout', fullPath], { timeout: 60_000 }, (err, stdout) => {
      if (!err) return resolve({ scanned: true, clean: true });
      if (err.code === 1) return reject(new UploadError('This file was rejected by the malware scanner.'));
      if (config.isProd) return reject(new UploadError('Uploads are temporarily unavailable. Please try again later.', 503));
      resolve({ scanned: false, error: String(stdout || err.message) });
    });
  });
}

export async function processArtwork(buf, originalName = '') {
  if (!buf || !buf.length) throw new UploadError('No file received.');
  if (buf.length > config.uploads.maxBytes) throw new UploadError('File is too large.', 413);
  const type = sniff(buf);
  if (!type) throw new UploadError('Unsupported file. Please upload PNG (preferred, transparent background), JPG, WebP, SVG or PDF.', 415);
  const digest = crypto.createHash('sha256').update(buf).digest('hex');
  const dir = dirFor('artwork');
  const limit = { limitInputPixels: config.uploads.maxPixels, failOn: 'error' };

  if (type === 'pdf') {
    screenPdf(buf);
    const storedFile = writePrivate(dir, 'pdf', buf);
    try { await malwareScan(resolveStored(storedFile)); } catch (e) { fs.rmSync(resolveStored(storedFile), { force: true }); throw e; }
    return { kind: 'pdf', mime: 'application/pdf', bytes: buf.length, width: null, height: null, hasAlpha: 0, storedFile, previewFile: null, sha256: digest };
  }

  let source = buf, storedExt = type, storedBuf;
  if (type === 'svg') {
    const text = buf.toString('utf8');
    screenSvg(text);
    storedBuf = Buffer.from(text, 'utf8');
    storedExt = 'svg';
    source = buf;
  }
  let meta;
  try { meta = await sharp(source, { ...limit, density: type === 'svg' ? 144 : undefined }).metadata(); }
  catch { throw new UploadError('The image could not be read. Please check the file and try again.'); }
  if (!meta.width || !meta.height) throw new UploadError('The image has no readable dimensions.');
  if (type !== 'svg' && (meta.width > config.uploads.maxSide || meta.height > config.uploads.maxSide)) throw new UploadError(`Images must be at most ${config.uploads.maxSide} pixels on each side.`);
  if (meta.width < 32 || meta.height < 32) throw new UploadError('This image is too small to reproduce well. Please upload at least 300 pixels wide.');

  const pipeline = () => sharp(source, { ...limit, density: type === 'svg' ? 300 : undefined }).rotate();
  if (type !== 'svg') {
    storedBuf = type === 'png' ? await pipeline().png({ compressionLevel: 9 }).toBuffer()
      : type === 'webp' ? await pipeline().webp({ lossless: true }).toBuffer()
        : await pipeline().jpeg({ quality: 95, mozjpeg: true }).toBuffer();
  }
  const preview = await pipeline()
    .resize({ width: config.uploads.previewSide, height: config.uploads.previewSide, fit: 'inside', withoutEnlargement: type !== 'svg' })
    .png({ compressionLevel: 9 }).toBuffer({ resolveWithObject: true });

  const storedFile = writePrivate(dir, storedExt, storedBuf);
  const previewFile = writePrivate(dir, 'png', preview.data);
  try { await malwareScan(resolveStored(storedFile)); }
  catch (e) { for (const f of [storedFile, previewFile]) fs.rmSync(resolveStored(f), { force: true }); throw e; }

  return {
    kind: type === 'svg' ? 'svg' : 'image', mime: { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml' }[type],
    bytes: buf.length, width: preview.info.width, height: preview.info.height,
    hasAlpha: meta.hasAlpha ? 1 : 0, storedFile, previewFile, sha256: digest, originalName: String(originalName).slice(0, 120),
  };
}

export async function processProductImage(buf) {
  const type = sniff(buf);
  if (!['png', 'jpeg', 'webp'].includes(type)) throw new UploadError('Product images must be PNG, JPG or WebP.');
  const limit = { limitInputPixels: config.uploads.maxPixels, failOn: 'error' };
  const dir = path.join(config.storageDir, 'products');
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const base = crypto.randomBytes(16).toString('hex');
  const large = await sharp(buf, limit).rotate().resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 86 }).toBuffer({ resolveWithObject: true });
  const small = await sharp(buf, limit).rotate().resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  fs.writeFileSync(path.join(dir, `${base}.webp`), large.data, { mode: 0o644 });
  fs.writeFileSync(path.join(dir, `${base}-640.webp`), small, { mode: 0o644 });
  return { file: `${base}.webp`, width: large.info.width, height: large.info.height };
}

export async function rasterizePreview(svg, size = 900) {
  return sharp(Buffer.from(svg), { density: 144, limitInputPixels: config.uploads.maxPixels }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
}
export function storePreview(png) { return writePrivate(dirFor('previews'), 'png', png); }
