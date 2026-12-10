import express from 'express';
import fs from 'node:fs';
import multer from 'multer';
import { config } from '../config.js';
import { getDb, securityEvent } from '../db.js';
import { sha256, randomToken, safeEqual } from '../security.js';
import { processArtwork, resolveStored, UploadError } from '../uploads.js';
import { validateInquiry, createInquiry, checkFormToken } from '../inquiries.js';
import { publicCsrf, limits } from '../middleware.js';

export const apiRouter = express.Router();
apiRouter.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
apiRouter.use(publicCsrf);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.uploads.maxBytes, files: 1, fields: 4, fieldSize: 1024, parts: 6 } });

apiRouter.post('/uploads', limits.uploads, upload.single('file'), async (req, res, next) => {
  try {
    const db = getDb();
    const today = db.prepare("SELECT COUNT(*) n FROM uploads WHERE visitor_hash = ? AND created_at >= datetime('now','-1 day')").get(req.visitorHash).n;
    if (today >= config.uploads.maxPerVisitorPerDay) throw new UploadError('Upload limit reached for today. Please contact us if you need to send more files.', 429);
    if (!req.file) throw new UploadError('No file received.');
    let r;
    try { r = await processArtwork(req.file.buffer, req.file.originalname); }
    catch (e) {
      securityEvent('upload_rejected', 'notice', { ip: req.ipHash, details: { reason: e.message.slice(0, 160), bytes: req.file.size } });
      throw e;
    }
    const token = randomToken(24);
    db.prepare(`INSERT INTO uploads (token_hash, visitor_hash, original_name, kind, mime, bytes, width, height, has_alpha, stored_file, preview_file, sha256)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(sha256(token), req.visitorHash, r.originalName || null, r.kind, r.mime, r.bytes, r.width, r.height, r.hasAlpha, r.storedFile, r.previewFile, r.sha256);
    res.status(201).json({
      token, kind: r.kind, width: r.width, height: r.height, transparent: Boolean(r.hasAlpha),
      previewUrl: r.previewFile ? `/api/uploads/${token}/preview` : null,
      advice: r.kind === 'pdf' ? 'PDF received. It will be used for production; the preview uses a placeholder.' : (!r.hasAlpha ? 'Tip: this image has no transparent background. A transparent PNG gives a cleaner result on fabric.' : null),
    });
  } catch (e) { next(e); }
});

function ownUpload(req) {
  if (!/^[a-f0-9]{48}$/.test(req.params.token)) return null;
  const up = getDb().prepare('SELECT * FROM uploads WHERE token_hash = ?').get(sha256(req.params.token));
  if (!up || !safeEqual(up.visitor_hash, req.visitorHash)) return null;
  return up;
}

apiRouter.get('/uploads/:token/preview', (req, res) => {
  const up = ownUpload(req);
  if (!up || !up.preview_file) return res.status(404).json({ error: 'Not found' });
  res.set({ 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" });
  fs.createReadStream(resolveStored(up.preview_file)).pipe(res);
});

apiRouter.delete('/uploads/:token', (req, res) => {
  const up = ownUpload(req);
  if (!up) return res.status(404).json({ error: 'Not found' });
  if (up.inquiry_id) return res.status(409).json({ error: 'This file is part of a submitted inquiry.' });
  getDb().prepare('DELETE FROM uploads WHERE id = ?').run(up.id);
  for (const f of [up.stored_file, up.preview_file]) if (f) fs.rmSync(resolveStored(f), { force: true });
  res.json({ ok: true });
});

async function verifyTurnstile(token, ip) {
  if (!config.turnstile.secret) return true;
  try {
    const body = new URLSearchParams({ secret: config.turnstile.secret, response: String(token || ''), remoteip: ip || '' });
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    return (await r.json()).success === true;
  } catch { return false; }
}

apiRouter.post('/inquiries', limits.inquiries, async (req, res, next) => {
  try {
    const body = req.body || {};
    if (body.website) { securityEvent('spam_honeypot', 'notice', { ip: req.ipHash }); return res.status(400).json({ error: 'Submission rejected.' }); }
    const t = checkFormToken(body.ts);
    if (t !== 'ok') {
      securityEvent('spam_timing', 'notice', { ip: req.ipHash, details: { t } });
      return res.status(400).json({ error: t === 'expired' ? 'This page has expired. Please refresh and submit again.' : 'Please take a moment to review your details and submit again.' });
    }
    if (typeof body.idempotencyKey === 'string' && /^[A-Za-z0-9-]{16,64}$/.test(body.idempotencyKey)) {
      const prior = getDb().prepare('SELECT reference, ip_hash FROM inquiries WHERE idempotency_key = ?').get(body.idempotencyKey);
      if (prior && prior.ip_hash === req.ipHash) return res.status(200).json({ ok: true, reference: prior.reference, duplicate: true });
      if (prior) return res.status(409).json({ error: 'This submission key was already used. Please refresh the page.' });
    }
    if (!(await verifyTurnstile(body.turnstileToken, req.ip))) return res.status(400).json({ error: 'Human verification failed. Please try again.' });
    const v = validateInquiry(body, { visitorHash: req.visitorHash });
    const r = await createInquiry(v, { ipHash: req.ipHash });
    res.status(r.duplicate ? 200 : 201).json({ ok: true, reference: r.reference, duplicate: r.duplicate });
  } catch (e) { next(e); }
});

apiRouter.use((req, res) => res.status(404).json({ error: 'Not found' }));
