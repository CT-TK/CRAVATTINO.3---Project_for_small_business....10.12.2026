import fs from 'node:fs';
import crypto from 'node:crypto';
import { getDb } from './db.js';
import { hmac, sha256, safeEqual } from './security.js';
import { normalizeConfig, renderProduct, describeConfig, PRODUCTS } from '../public/js/render.js';
import { rasterizePreview, storePreview, resolveStored } from './uploads.js';
import { enqueue } from './notify.js';

export class ValidationError extends Error { constructor(errors) { super('Validation failed'); this.errors = errors; this.status = 422; this.expose = true; } }

const KINDS = ['customization', 'quote', 'corporate', 'general', 'product'];
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}' .-]{0,59}$/u;
const EMAIL = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,180}\.[A-Za-z]{2,24}$/;
const clean = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max) : '';

export function formToken() { const ts = Date.now().toString(); return `${ts}.${hmac('form:' + ts).slice(0, 32)}`; }
export function checkFormToken(tok) {
  const [ts, sig] = String(tok || '').split('.');
  if (!ts || !sig || !safeEqual(sig, hmac('form:' + ts).slice(0, 32))) return 'invalid';
  const age = Date.now() - Number(ts);
  if (age < 2500) return 'too_fast';
  if (age > 7 * 24 * 3600 * 1000) return 'expired';
  return 'ok';
}

export function normalizePhone(raw) {
  const s = clean(raw, 40).replace(/[\s().-]/g, '');
  const p = s.startsWith('00') ? '+' + s.slice(2) : s;
  return /^\+[1-9]\d{6,14}$/.test(p) ? p : null;
}

export function validateInquiry(body, { visitorHash }) {
  const errors = {};
  const db = getDb();
  const kind = KINDS.includes(body?.kind) ? body.kind : 'general';
  const c = body?.contact || {};
  const contact = {
    firstName: clean(c.firstName, 60), lastName: clean(c.lastName, 60), email: clean(c.email, 254).toLowerCase(),
    phone: normalizePhone(c.phone), company: clean(c.company, 120), country: clean(c.country, 80),
    destination: clean(c.destination, 160), notes: clean(c.notes, 3000),
    customerType: ['individual', 'business'].includes(c.customerType) ? c.customerType : (clean(c.company, 120) ? 'business' : 'individual'),
  };
  if (!NAME.test(contact.firstName)) errors.firstName = 'Please enter your first name.';
  if (!NAME.test(contact.lastName)) errors.lastName = 'Please enter your surname.';
  if (!contact.phone) errors.phone = 'Please enter a phone number including the country code, e.g. +961 3 123 456.';
  if (!EMAIL.test(contact.email)) errors.email = 'Please enter a valid email address.';
  if (c.consent !== true) errors.consent = 'Please confirm that Cravattino may contact you about this inquiry.';

  const rawItems = Array.isArray(body?.items) ? body.items : [];
  if (kind !== 'general' && rawItems.length === 0) errors.items = 'Please add at least one product.';
  if (rawItems.length > 30) errors.items = 'Please submit at most 30 products per inquiry.';
  const items = [];
  const usedTokens = new Set();
  rawItems.slice(0, 30).forEach((it, i) => {
    const qty = Number(it?.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 100000) { errors[`items.${i}.quantity`] = 'Quantity must be a whole number between 1 and 100,000.'; return; }
    let product = null;
    if (it?.productId != null) {
      product = db.prepare("SELECT id, name, studio_type, customizable, sizes, colours FROM products WHERE id = ? AND status = 'active'").get(Number(it.productId));
      if (!product) { errors[`items.${i}`] = 'One of the selected products is no longer available.'; return; }
    }
    const item = { productId: product?.id ?? null, productName: product?.name || null, quantity: qty, size: clean(it?.size, 40) || null, colour: clean(it?.colour, 60) || null, notes: clean(it?.notes, 1000) || null, customized: false, config: null, upload: null };
    if (it?.customized && it.config && typeof it.config === 'object') {
      const cfg = normalizeConfig(it.config);
      if (!PRODUCTS[cfg.type]) { errors[`items.${i}`] = 'This product cannot be customized.'; return; }
      if (product && product.studio_type && product.studio_type !== cfg.type) { errors[`items.${i}`] = 'Customization does not match the selected product.'; return; }
      if (cfg.logo) {
        const token = cfg.logo.token;
        if (!token) cfg.logo = null;
        else {
          const up = db.prepare('SELECT * FROM uploads WHERE token_hash = ?').get(sha256(token));
          if (!up || !safeEqual(up.visitor_hash, visitorHash) || (up.inquiry_id != null)) { errors[`items.${i}.logo`] = 'The uploaded logo could not be found. Please upload it again.'; return; }
          item.upload = up; usedTokens.add(token);
        }
      }
      cfg.view = 'front';
      item.customized = true; item.config = cfg;
      item.productName ||= PRODUCTS[cfg.type].label;
    } else if (it?.artworkToken) {
      const up = db.prepare('SELECT * FROM uploads WHERE token_hash = ?').get(sha256(String(it.artworkToken)));
      if (!up || !safeEqual(up.visitor_hash, visitorHash) || up.inquiry_id != null) { errors[`items.${i}.logo`] = 'The uploaded artwork could not be found. Please upload it again.'; return; }
      item.upload = up;
    }
    if (!item.productName) { errors[`items.${i}`] = 'Please choose a product.'; return; }
    items.push(item);
  });

  let artwork = null;
  if (body?.artworkToken) {
    const up = /^[a-f0-9]{48}$/.test(String(body.artworkToken)) ? db.prepare('SELECT * FROM uploads WHERE token_hash = ?').get(sha256(String(body.artworkToken))) : null;
    if (!up || !safeEqual(up.visitor_hash, visitorHash) || up.inquiry_id != null) errors.artwork = 'The attached file could not be found. Please attach it again.';
    else artwork = up;
  }
  const key = typeof body?.idempotencyKey === 'string' && /^[A-Za-z0-9-]{16,64}$/.test(body.idempotencyKey) ? body.idempotencyKey : null;
  if (!key) errors.idempotencyKey = 'Missing submission key. Please refresh the page.';
  if (Object.keys(errors).length) throw new ValidationError(errors);
  return { kind, contact, items, artwork, idempotencyKey: key };
}

function newReference() {
  const d = new Date();
  const date = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rnd = Array.from(crypto.randomBytes(5), (b) => alphabet[b % alphabet.length]).join('');
  return `CRV-${date}-${rnd}`;
}

async function buildPreview(item) {
  const cfg = structuredClone(item.config);
  if (cfg.logo && item.upload?.preview_file) {
    const b64 = fs.readFileSync(resolveStored(item.upload.preview_file)).toString('base64');
    cfg.logo.href = `data:image/png;base64,${b64}`;
    cfg.logo.aspect = item.upload.width / item.upload.height;
  } else if (cfg.logo) cfg.logo.href = null;
  const svg = renderProduct(cfg, { uid: 'srv', background: '#f3f1ec' });
  return storePreview(await rasterizePreview(svg));
}

export async function createInquiry(v, { ipHash }) {
  const db = getDb();
  const existing = db.prepare('SELECT reference FROM inquiries WHERE idempotency_key = ?').get(v.idempotencyKey);
  if (existing) return { reference: existing.reference, duplicate: true };
  const contentHash = sha256(JSON.stringify([v.contact.email, v.kind, v.items.map(i => [i.productId, i.productName, i.quantity, i.size, i.colour, i.config, i.upload?.id]), v.artwork?.id]));
  const recent = db.prepare("SELECT reference FROM inquiries WHERE content_hash = ? AND created_at >= datetime('now','-10 minutes')").get(contentHash);
  if (recent) return { reference: recent.reference, duplicate: true };

  for (const it of v.items) if (it.customized) it.previewFile = await buildPreview(it);

  const tx = db.transaction(() => {
    const c = v.contact;
    db.prepare(`INSERT INTO customers (email, first_name, last_name, phone, company, country) VALUES (?,?,?,?,?,?)
      ON CONFLICT(email) DO UPDATE SET first_name=excluded.first_name, last_name=excluded.last_name, phone=excluded.phone,
      company=coalesce(nullif(excluded.company,''), customers.company), country=coalesce(nullif(excluded.country,''), customers.country), updated_at=datetime('now')`)
      .run(c.email, c.firstName, c.lastName, c.phone, c.company, c.country);
    const customerId = db.prepare('SELECT id FROM customers WHERE email = ?').get(c.email).id;
    let reference, id;
    for (let attempt = 0; attempt < 5; attempt++) {
      reference = newReference();
      try {
        id = db.prepare(`INSERT INTO inquiries (reference, kind, customer_id, first_name, last_name, phone, email, company, country, destination, notes, customer_type, idempotency_key, content_hash, ip_hash)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(reference, v.kind, customerId, c.firstName, c.lastName, c.phone, c.email, c.company || null, c.country || null, c.destination || null, c.notes || null, c.customerType, v.idempotencyKey, contentHash, ipHash).lastInsertRowid;
        break;
      } catch (e) { if (!/UNIQUE/.test(e.message) || /idempotency_key/.test(e.message)) throw e; }
    }
    const insItem = db.prepare(`INSERT INTO inquiry_items (inquiry_id, product_id, product_name, studio_type, quantity, size, colour, customized, config, summary, notes, upload_id, preview_file)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    const attached = new Set();
    for (const it of v.items) {
      const cfg = it.config ? { ...it.config, logo: it.config.logo ? { ...it.config.logo, href: null, token: null } : null } : null;
      insItem.run(id, it.productId, it.productName, cfg?.type || null, it.quantity, it.size, it.colour, it.customized ? 1 : 0,
        cfg ? JSON.stringify(cfg) : null, JSON.stringify(cfg ? describeConfig(cfg) : []), it.notes, it.upload?.id ?? null, it.previewFile || null);
      if (it.upload && !attached.has(it.upload.id)) {
        const r = db.prepare('UPDATE uploads SET inquiry_id = ? WHERE id = ? AND inquiry_id IS NULL').run(id, it.upload.id);
        if (!r.changes) throw Object.assign(new Error('This artwork was already submitted with another inquiry. Please upload it again.'), { status: 409, expose: true });
        attached.add(it.upload.id);
      }
    }
    if (v.artwork && !attached.has(v.artwork.id)) {
      const r = db.prepare('UPDATE uploads SET inquiry_id = ? WHERE id = ? AND inquiry_id IS NULL').run(id, v.artwork.id);
      if (!r.changes) throw Object.assign(new Error('Artwork already used'), { status: 409, expose: true });
    }
    enqueue(id, 'inquiry');
    return { reference, id };
  });
  try {
    const r = tx();
    return { reference: r.reference, id: r.id, duplicate: false };
  } catch (e) {
    for (const it of v.items) if (it.previewFile) fs.rmSync(resolveStored(it.previewFile), { force: true });
    if (/idempotency_key/.test(e.message)) {
      const again = db.prepare('SELECT reference FROM inquiries WHERE idempotency_key = ?').get(v.idempotencyKey);
      if (again) return { reference: again.reference, duplicate: true };
    }
    throw e;
  }
}

export const INQUIRY_STATUSES = {
  new: 'New', under_review: 'Under Review', awaiting_supplier: 'Awaiting Supplier Confirmation', quotation_prepared: 'Quotation Prepared',
  quotation_sent: 'Quotation Sent', awaiting_customer: 'Awaiting Customer Approval', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled',
};
