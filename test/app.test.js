import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startMockTelegram } from './mock-telegram.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-test-'));
const tg = await startMockTelegram(0, { failFirst: 2 });
let BASE, server, mods;
const ADMIN = '/manage-test-console-x';

before(async () => {
  Object.assign(process.env, {
    NODE_ENV: 'test', DB_FILE: path.join(tmp, 'db.sqlite'), STORAGE_DIR: path.join(tmp, 'files'), ADMIN_PATH: ADMIN,
    RATE_LIMIT_INQUIRIES: '12', RATE_LIMIT_LOGIN: '60', TELEGRAM_BOT_TOKEN: '123456:TEST-TOKEN', TELEGRAM_CHAT_ID: '42', TELEGRAM_API_BASE: `http://127.0.0.1:${tg.port}`,
  });
  const { createApp } = await import('../src/app.js');
  const app = createApp();
  await new Promise(r => { server = app.listen(0, '127.0.0.1', r); });
  BASE = `http://127.0.0.1:${server.address().port}`;
  const { config } = await import('../src/config.js');
  config.publicUrl = BASE;
  mods = { notify: await import('../src/notify.js'), db: await import('../src/db.js'), security: await import('../src/security.js') };
});
after(() => { server?.close(); tg.server.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

class Client {
  constructor() { this.jar = {}; }
  cookie() { return Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; '); }
  async req(p, { method = 'GET', body, headers = {}, json, form, origin = true, redirect = 'manual' } = {}) {
    const h = { cookie: this.cookie(), ...headers };
    if (origin && method !== 'GET' && !headers.origin) h.origin = BASE;
    let b = body;
    if (json) { h['content-type'] = 'application/json'; b = JSON.stringify(json); }
    if (form) { h['content-type'] = 'application/x-www-form-urlencoded'; b = new URLSearchParams(form).toString(); }
    const res = await fetch(BASE + p, { method, headers: h, body: b, redirect });
    for (const c of res.headers.getSetCookie()) { const [kv] = c.split(';'); const i = kv.indexOf('='); const k = kv.slice(0, i), v = kv.slice(i + 1); if (/Expires=Thu, 01 Jan 1970/i.test(c) || v === '') delete this.jar[k]; else this.jar[k] = v; }
    return res;
  }
  async page(p) { const r = await this.req(p); const t = await r.text(); this.csrf = t.match(/name="csrf-token" content="([^"]*)"/)?.[1] || t.match(/name="_csrf" value="([^"]*)"/)?.[1] || this.csrf; this.formTs = t.match(/name="ts" value="([^"]*)"/)?.[1] || this.formTs; return { r, t }; }
}
const png = fs.readFileSync(new URL('./fixtures/logo-transparent.png', import.meta.url));
async function upload(c, buf, name, type = 'image/png', { csrf = c.csrf } = {}) {
  const fd = new FormData(); fd.append('file', new Blob([buf], { type }), name);
  return c.req('/api/uploads', { method: 'POST', body: fd, headers: { 'x-csrf-token': csrf || '' } });
}
const contact = (email = 'test@example.com') => ({ firstName: 'Rami', lastName: 'Haddad', phone: '+961 3 123 456', email, company: 'Hotel <b>Test</b>', consent: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

test('public pages render with security headers', async () => {
  const c = new Client();
  for (const p of ['/', '/shop', '/c/neckwear', '/c/neckwear/bow-ties', '/p/classic-solid-necktie', '/customize', '/corporate', '/uniforms', '/quote', '/about', '/contact', '/faq', '/privacy', '/terms', '/sitemap.xml', '/robots.txt']) {
    const r = await c.req(p); assert.equal(r.status, 200, p);
  }
  const r = await new Client().req('/');
  assert.match(r.headers.get('content-security-policy'), /default-src 'self'/);
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.ok(r.headers.get('permissions-policy'));
  assert.equal(r.headers.get('x-powered-by'), null);
  assert.match(r.headers.get('set-cookie'), /HttpOnly/i);
  assert.equal((await c.req('/no-such-page')).status, 404);
});

test('catalogue filters, search and SQL/XSS-shaped input', async () => {
  const c = new Client();
  const t1 = await (await c.req('/c/neckwear?style=Slim')).text();
  assert.match(t1, /Slim Modern Necktie/); assert.doesNotMatch(t1, /Wide Traditional Necktie/);
  const t2 = await (await c.req('/shop?q=' + encodeURIComponent("' OR 1=1 --"))).text();
  assert.match(t2, /<strong>0<\/strong> products/);
  const t3 = await (await c.req('/shop?q=' + encodeURIComponent('<script>alert(1)</script>'))).text();
  assert.doesNotMatch(t3, /<script>alert\(1\)<\/script>/); assert.match(t3, /&lt;script&gt;/);
  const t4 = await (await c.req('/shop?custom=1')).text();
  assert.doesNotMatch(t4, /Leather Keychain/);
});

test('path traversal and private storage are not reachable', async () => {
  const c = new Client();
  for (const p of ['/media/products/..%2f..%2fdb.sqlite', '/media/products/../db.sqlite', '/storage/db.sqlite', '/../package.json', '/media/products/%2e%2e/artwork', '/.env']) {
    const r = await c.req(p); assert.ok([400, 404].includes(r.status), `${p} -> ${r.status}`);
  }
});

test('uploads require CSRF token and same origin', async () => {
  const c = new Client(); await c.page('/customize');
  assert.equal((await upload(c, png, 'a.png', 'image/png', { csrf: 'wrong' })).status, 403);
  const fd = new FormData(); fd.append('file', new Blob([png]), 'a.png');
  assert.equal((await c.req('/api/uploads', { method: 'POST', body: fd, headers: { 'x-csrf-token': c.csrf, origin: 'https://evil.example' } })).status, 403);
  assert.equal((await c.req('/api/uploads', { method: 'POST', body: fd, headers: { 'x-csrf-token': c.csrf }, origin: false })).status, 403);
});

test('upload validation rejects disguised, active and oversized files', async () => {
  const c = new Client(); await c.page('/customize');
  const cases = [
    [Buffer.concat([Buffer.from('MZ'), Buffer.alloc(200)]), 'logo.png', 'image/png', 415],
    [Buffer.from('<?php system($_GET["c"]); ?>'), 'logo.png', 'image/png', 415],
    [Buffer.from('<html><script>alert(1)</script></html>'), 'logo.svg', 'image/svg+xml', 415],
    [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), 'x.svg', 'image/svg+xml', 400],
    [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><rect width="100" height="100"/></svg>'), 'x.svg', 'image/svg+xml', 400],
    [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><image xlink:href="file:///etc/passwd" width="100" height="100"/></svg>'), 'x.svg', 'image/svg+xml', 400],
    [Buffer.from('<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]><svg xmlns="http://www.w3.org/2000/svg"><text>&x;</text></svg>'), 'x.svg', 'image/svg+xml', 400],
    [Buffer.from('%PDF-1.4\n1 0 obj << /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >> endobj\n%%EOF'), 'x.pdf', 'application/pdf', 400],
    [Buffer.concat([png.subarray(0, 40), Buffer.alloc(30)]), 'broken.png', 'image/png', 400],
    [Buffer.alloc(11 * 1024 * 1024, 1), 'big.png', 'image/png', 413],
  ];
  for (const [buf, name, type, status] of cases) {
    const r = await upload(c, buf, name, type);
    const okStatus = status === 413 ? [413] : [400, 415];
    assert.ok(okStatus.includes(r.status), `${name} expected rejection (${status}) got ${r.status}: ${await r.text()}`);
  }
});

test('valid uploads are re-encoded and private to their owner', async () => {
  const a = new Client(); await a.page('/customize');
  const r = await upload(a, Buffer.concat([png, Buffer.from('<?php echo 1; ?>appended')]), 'logo.png');
  assert.equal(r.status, 201);
  const j = await r.json();
  assert.match(j.token, /^[a-f0-9]{48}$/); assert.equal(j.transparent, true);
  const prev = await a.req(j.previewUrl);
  assert.equal(prev.status, 200); assert.equal(prev.headers.get('content-type'), 'image/png');
  assert.ok(!Buffer.from(await prev.arrayBuffer()).includes(Buffer.from('<?php')), 'appended payload stripped');
  const svg = await upload(a, Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><rect width="200" height="100" fill="#123a5c"/></svg>'), 'logo.svg', 'image/svg+xml');
  assert.equal(svg.status, 201);
  const b = new Client(); await b.page('/');
  assert.equal((await b.req(j.previewUrl)).status, 404);
  assert.equal((await b.req(`/api/uploads/${j.token}`, { method: 'DELETE', headers: { 'x-csrf-token': b.csrf } })).status, 404);
  assert.equal((await b.req('/api/uploads/../../etc/passwd/preview')).status, 404);
  const files = fs.readdirSync(path.join(tmp, 'files', 'artwork'), { recursive: true }).filter(f => /\.(png|svg)$/.test(f));
  assert.ok(files.length >= 2);
  for (const f of files) assert.equal(fs.statSync(path.join(tmp, 'files', 'artwork', f)).mode & 0o077, 0, `${f} must not be group/world readable`);
});

test('inquiry validation, bot checks, idempotency and ownership', async () => {
  const c = new Client(); await c.page('/customize');
  const up = await (await upload(c, png, 'logo.png')).json();
  const items = [
    { quantity: 40, customized: true, config: { type: 'shirt', colors: { main: '#123a5c', collar: '#ffffff' }, logo: { token: up.token, placement: 'leftchest', scale: 0.8, aspect: 2.5, href: up.previewUrl } } },
    { quantity: 40, customized: true, config: { type: 'necktie', pattern: 'stripes', logo: { token: up.token, placement: 'repeat', aspect: 2.5, href: up.previewUrl } } },
    { productId: 1, quantity: 5, colour: 'Navy' },
  ];
  const send = (body) => c.req('/api/inquiries', { method: 'POST', json: body, headers: { 'x-csrf-token': c.csrf } });
  let r = await send({ kind: 'customization', contact: { firstName: '', lastName: 'x', phone: '123', email: 'nope', consent: false }, items, idempotencyKey: 'k'.repeat(20), ts: c.formTs });
  assert.equal(r.status, 400, 'too fast first');
  await sleep(2700);
  r = await send({ kind: 'customization', contact: { firstName: '', lastName: 'x', phone: '123', email: 'nope', consent: false }, items, idempotencyKey: 'k'.repeat(20), ts: c.formTs });
  assert.equal(r.status, 422); const e = await r.json();
  for (const k of ['firstName', 'phone', 'email', 'consent']) assert.ok(e.errors[k], k);
  assert.equal((await send({ kind: 'quote', contact: contact(), items, idempotencyKey: 'h'.repeat(20), ts: c.formTs, website: 'http://spam' })).status, 400);
  assert.equal((await send({ kind: 'quote', contact: contact(), items, idempotencyKey: 'f'.repeat(20), ts: '1.deadbeef' })).status, 400);
  r = await send({ kind: 'quote', contact: contact(), items: [{ productId: 999999, quantity: 1 }, { productId: 1, quantity: -3 }], idempotencyKey: 'q'.repeat(20), ts: c.formTs });
  assert.equal(r.status, 422);
  assert.equal((await c.req('/api/inquiries', { method: 'POST', json: { contact: contact(), items }, headers: { 'x-csrf-token': 'bad' } })).status, 403);
  const key = 'valid-key-0000000001';
  r = await send({ kind: 'customization', contact: contact('rami@example.com'), items: items.map(i => i.config ? { ...i, config: { ...i.config, colors: { ...i.config.colors, main: 'red;}</style><script>x</script>' } } } : i), idempotencyKey: key, ts: c.formTs });
  assert.equal(r.status, 201, await r.clone().text());
  const ok = await r.json(); assert.match(ok.reference, /^CRV-\d{6}-[A-Z0-9]{5}$/);
  r = await send({ kind: 'customization', contact: contact('rami@example.com'), items, idempotencyKey: key, ts: c.formTs });
  assert.equal(r.status, 200); assert.equal((await r.json()).reference, ok.reference);
  const other = new Client(); await other.page('/quote'); await sleep(2600);
  r = await other.req('/api/inquiries', { method: 'POST', json: { kind: 'customization', contact: contact('x@example.com'), items: [items[0]], idempotencyKey: 'other-visitor-key-01', ts: other.formTs }, headers: { 'x-csrf-token': other.csrf } });
  assert.equal(r.status, 422);
  const db = mods.db.getDb();
  const inq = db.prepare('SELECT * FROM inquiries WHERE reference = ?').get(ok.reference);
  assert.equal(inq.phone, '+9613123456');
  const its = db.prepare('SELECT * FROM inquiry_items WHERE inquiry_id = ?').all(inq.id);
  assert.equal(its.length, 3);
  assert.ok(its[0].preview_file && fs.existsSync(path.join(tmp, 'files', its[0].preview_file)), 'server rendered preview');
  assert.ok(!its[0].config.includes('script'), 'invalid colour discarded by renderer validation');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM uploads WHERE inquiry_id = ?').get(inq.id).n, 1);
});

test('notifications retry after failure and never leak the token', async () => {
  const db = mods.db.getDb();
  await mods.notify.processQueue();
  let n = db.prepare('SELECT * FROM notifications ORDER BY id LIMIT 1').get();
  assert.equal(n.status, 'retry'); assert.ok(!String(n.last_error).includes('TEST-TOKEN'));
  db.prepare("UPDATE notifications SET next_attempt_at = datetime('now','-1 minute')").run();
  await mods.notify.processQueue();
  db.prepare("UPDATE notifications SET next_attempt_at = datetime('now','-1 minute') WHERE status != 'sent'").run();
  await mods.notify.processQueue();
  n = db.prepare('SELECT * FROM notifications ORDER BY id LIMIT 1').get();
  assert.equal(n.status, 'sent', n.last_error);
  const methods = tg.calls.map(c => c.method);
  assert.ok(methods.includes('sendMessage') && methods.includes('sendPhoto') && methods.includes('sendDocument'));
  assert.ok(tg.calls.every(c => c.tokenOk));
  const msg = tg.calls.find(c => c.method === 'sendMessage').text;
  assert.match(msg, /Hotel &lt;b&gt;Test&lt;\/b&gt;/, 'customer input is HTML-escaped in Telegram');
  assert.match(msg, /\+9613123456/);
  assert.equal(tg.calls.filter(c => c.method === 'sendDocument').length, 1, 'shared logo sent once');
});

async function adminLogin(c, email, password, secret) {
  await c.page(`${ADMIN}/login`);
  let r = await c.req(`${ADMIN}/login`, { method: 'POST', form: { _csrf: c.csrf, email, password } });
  return r;
}
let adminSecret, adminPw = 'Correct-Horse-Battery-9';

test('admin area requires login; CSRF enforced', async () => {
  const c = new Client();
  for (const p of ['/', '/inquiries', '/inquiries/1', '/files/upload/1', '/users', '/inquiries/export.csv']) {
    const r = await c.req(ADMIN + p); assert.equal(r.status, 302, p); assert.match(r.headers.get('location'), /\/login/);
  }
  await c.page(`${ADMIN}/login`);
  assert.equal((await c.req(`${ADMIN}/login`, { method: 'POST', form: { email: 'a@b.c', password: 'x' } })).status, 403);
  assert.equal((await c.req(`${ADMIN}/login`, { method: 'POST', form: { _csrf: c.csrf, email: 'a@b.c', password: 'x' }, headers: { origin: 'https://evil.example' } })).status, 403);
});

test('admin login: password, mandatory MFA enrolment, forced password change, lockout', async () => {
  const { hashPassword, totpAt, decrypt, verifyTotp } = mods.security;
  const db = mods.db.getDb();
  db.prepare("INSERT INTO admin_users (email, name, role, password_hash, must_change_password) VALUES ('owner@example.com','Owner','admin',?,1)").run(hashPassword('Temp-Password-1!'));
  const c = new Client();
  let r = await adminLogin(c, 'owner@example.com', 'wrong');
  assert.match(r.headers.get('location'), /login\?e=1/);
  r = await adminLogin(c, 'owner@example.com', 'Temp-Password-1!');
  assert.match(r.headers.get('location'), /mfa\/setup/);
  r = await c.req(`${ADMIN}/inquiries`); assert.match(r.headers.get('location'), /mfa\/setup/);
  const { t } = await c.page(`${ADMIN}/mfa/setup`);
  assert.match(t, /otpauth|QR code/);
  const u = db.prepare("SELECT * FROM admin_users WHERE email='owner@example.com'").get();
  adminSecret = decrypt(u.totp_secret);
  assert.ok(!u.totp_secret.includes(adminSecret), 'MFA secret encrypted at rest');
  r = await c.req(`${ADMIN}/mfa/setup`, { method: 'POST', form: { _csrf: c.csrf, code: '000000' } });
  assert.match(r.headers.get('location'), /e=1/);
  r = await c.req(`${ADMIN}/mfa/setup`, { method: 'POST', form: { _csrf: c.csrf, code: totpAt(adminSecret, Math.floor(Date.now() / 30000)) } });
  const codesPage = await r.text(); assert.match(codesPage, /recovery codes/i);
  const p = await c.page(`${ADMIN}/password`);
  r = await c.req(`${ADMIN}/password`, { method: 'POST', form: { _csrf: c.csrf, current: 'Temp-Password-1!', password: 'password', password2: 'password' } });
  assert.equal(r.status, 422);
  r = await c.req(`${ADMIN}/password`, { method: 'POST', form: { _csrf: c.csrf, current: 'Temp-Password-1!', password: adminPw, password2: adminPw } });
  assert.equal(r.status, 302);
  r = await c.req(`${ADMIN}/inquiries`); assert.equal(r.status, 200);
  assert.match(await r.text(), /CRV-/);
  assert.match(db.prepare("SELECT password_hash FROM admin_users WHERE email='owner@example.com'").get().password_hash, /^scrypt\$/);
  const c2 = new Client(); await adminLogin(c2, 'owner@example.com', adminPw); await c2.page(`${ADMIN}/mfa`);
  const lastStep = db.prepare("SELECT totp_last_step s FROM admin_users WHERE email='owner@example.com'").get().s;
  assert.equal(verifyTotp(adminSecret, totpAt(adminSecret, lastStep), lastStep), null);
  db.prepare("INSERT INTO admin_users (email, name, role, password_hash, must_change_password) VALUES ('victim@example.com','V','staff',?,0)").run(hashPassword('Another-Good-Pass-7'));
  const bad = new Client();
  for (let i = 0; i < 5; i++) await adminLogin(bad, 'victim@example.com', 'guess' + i);
  const v = db.prepare("SELECT locked_until FROM admin_users WHERE email='victim@example.com'").get();
  assert.ok(v.locked_until, 'account locked');
  r = await adminLogin(bad, 'victim@example.com', 'Another-Good-Pass-7');
  assert.match(r.headers.get('location'), /login\?e=1/, 'correct password refused while locked');
  assert.ok(db.prepare("SELECT COUNT(*) n FROM security_events WHERE type='account_locked'").get().n >= 1);
});

async function fullLogin(email, pw, secret) {
  const { totpAt } = mods.security;
  const db = mods.db.getDb();
  const c = new Client(); await adminLogin(c, email, pw); await c.page(`${ADMIN}/mfa`);
  db.prepare('UPDATE admin_users SET totp_last_step = 0 WHERE email = ?').run(email);
  const r = await c.req(`${ADMIN}/mfa`, { method: 'POST', form: { _csrf: c.csrf, code: totpAt(secret, Math.floor(Date.now() / 30000)) } });
  assert.equal(r.status, 302); await c.page(`${ADMIN}/`);
  return c;
}

test('role-based access control and private supplier costs', async () => {
  const { hashPassword, encrypt } = mods.security;
  const db = mods.db.getDb();
  const secret = mods.security.newTotpSecret();
  db.prepare("INSERT INTO admin_users (email, name, role, password_hash, must_change_password, totp_enabled, totp_secret) VALUES ('staff@example.com','Staff','staff',?,0,1,?)").run(hashPassword('Staff-Password-99'), encrypt(secret));
  db.prepare("INSERT INTO suppliers (name) VALUES ('Secret Mill Ltd')").run();
  const staff = await fullLogin('staff@example.com', 'Staff-Password-99', secret);
  assert.equal((await staff.req(`${ADMIN}/inquiries`)).status, 200);
  for (const p of ['/users', '/suppliers', '/products', '/security', '/inquiries/export.csv', '/notifications']) assert.equal((await staff.req(ADMIN + p)).status, 403, p);
  const q = await staff.req(`${ADMIN}/inquiries/1`); const t = await q.text();
  assert.doesNotMatch(t, /Secret Mill/); assert.match(t, /Download artwork/i);
});

test('admin features: status, quotation with costs, CSV export safety, session expiry', async () => {
  const db = mods.db.getDb();
  const c = await fullLogin('owner@example.com', adminPw, adminSecret);
  for (const p of ['/', '/inquiries', '/inquiries/1', '/inquiries?status=new&q=rami', '/quotations', '/orders', '/products', '/products/new', '/products/1', '/categories', '/suppliers', '/suppliers/1', '/notifications', '/users', '/security', '/account', '/password']) {
    const pr = await c.req(ADMIN + p); assert.equal(pr.status, 200, `admin page ${p}`);
  }
  let pr = await c.req(`${ADMIN}/products/1`, { method: 'POST', form: { _csrf: c.csrf, name: 'Classic Solid Necktie', sku: 'CRV-NW-0001', category_id: '1', status: 'active', description: 'Verified description', colours: 'Navy, Black', sizes: '', specs: 'Width: 8 cm', customizable: '1', studio_type: 'necktie', customization_methods: 'Woven logo', industries: 'hotels', moq: '50', featured: '1', is_sample: '0', render: '{"type":"necktie"}' } });
  assert.equal(pr.status, 302);
  const pdp = await (await new Client().req('/p/classic-solid-necktie')).text();
  assert.match(pdp, /Verified description/); assert.match(pdp, /8 cm/); assert.doesNotMatch(pdp, /Sample listing/);
  let r = await c.req(`${ADMIN}/inquiries/1/status`, { method: 'POST', form: { _csrf: c.csrf, status: 'under_review' } });
  assert.equal(r.status, 302);
  assert.equal(db.prepare('SELECT status FROM inquiries WHERE id = 1').get().status, 'under_review');
  r = await c.req(`${ADMIN}/inquiries/1/status`, { method: 'POST', form: { status: 'cancelled' } });
  assert.equal(r.status, 403, 'CSRF required for admin actions');
  const art = await c.req(`${ADMIN}/files/upload/${db.prepare('SELECT id FROM uploads WHERE inquiry_id = 1').get().id}`);
  assert.equal(art.status, 200); assert.match(art.headers.get('content-disposition'), /attachment/); assert.match(art.headers.get('content-security-policy'), /sandbox/);
  r = await c.req(`${ADMIN}/inquiries/1/quotation`, { method: 'POST', form: { _csrf: c.csrf } });
  const qid = r.headers.get('location').match(/quotations\/(\d+)/)[1];
  const items = db.prepare('SELECT id FROM quotation_items WHERE quotation_id = ?').all(qid);
  const form = { _csrf: c.csrf, status: 'sent', currency: 'USD', valid_until: '2027-01-31', terms: 'Terms', notes: '' };
  for (const it of items) Object.assign(form, { [`desc_${it.id}`]: 'Item', [`qty_${it.id}`]: '10', [`price_${it.id}`]: '12.50', [`cost_${it.id}`]: '7', [`sup_${it.id}`]: '1' });
  assert.equal((await c.req(`${ADMIN}/quotations/${qid}`, { method: 'POST', form })).status, 302);
  const print = await (await c.req(`${ADMIN}/quotations/${qid}/print`)).text();
  assert.match(print, /USD 125\.00/); assert.doesNotMatch(print, /7\.00|Secret Mill|margin/i, 'customer copy has no costs or supplier');
  assert.equal(db.prepare('SELECT status FROM inquiries WHERE id = 1').get().status, 'quotation_sent');
  db.prepare("UPDATE inquiries SET notes = '=HYPERLINK(\"http://evil\")' WHERE id = 1").run();
  const csv = await (await c.req(`${ADMIN}/inquiries/export.csv`)).text();
  assert.match(csv, /"'=HYPERLINK/);
  assert.ok(db.prepare("SELECT COUNT(*) n FROM audit_log WHERE action='inquiries_exported'").get().n === 1);
  db.prepare('UPDATE admin_sessions SET last_seen = ?').run(Date.now() - 31 * 60_000);
  r = await c.req(`${ADMIN}/inquiries`); assert.equal(r.status, 302); assert.match(r.headers.get('location'), /expired=1/);
});

test('rate limiting on inquiry submissions', async () => {
  const c = new Client(); await c.page('/quote');
  let last;
  for (let i = 0; i < 16; i++) last = await c.req('/api/inquiries', { method: 'POST', json: { kind: 'quote', contact: contact(), items: [] }, headers: { 'x-csrf-token': c.csrf } });
  assert.equal(last.status, 429);
});
