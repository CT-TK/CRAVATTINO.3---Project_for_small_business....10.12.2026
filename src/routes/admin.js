import express from 'express';
import fs from 'node:fs';
import multer from 'multer';
import QRCode from 'qrcode';
import { config } from '../config.js';
import { getDb, audit, securityEvent, parseJson } from '../db.js';
import { html, raw } from '../html.js';
import { hashPassword, verifyPassword, dummyVerify, passwordProblems, newTotpSecret, verifyTotp, otpauthUri, newRecoveryCodes, encrypt, decrypt, sha256, randomToken } from '../security.js';
import { loadSession, adminCsrf, requireAuth, requireStage, requirePerm, createSession, destroySession, rotateSession, destroyAllSessions, can, ROLES, stageHome } from '../auth.js';
import { limits } from '../middleware.js';
import { adminLayout, authPage, A, csrfField, fmtDate, statusBadge, table, pager } from '../views/admin.js';
import { INQUIRY_STATUSES } from '../inquiries.js';
import { resolveStored, processProductImage, UploadError } from '../uploads.js';
import { retryNotification, securityAlert, telegramConfigured } from '../notify.js';
import { hydrate, slugify } from '../catalog.js';
import { normalizeConfig, PRODUCTS } from '../../public/js/render.js';
import { invalidateNav } from '../views/layout.js';

export const adminRouter = express.Router();
adminRouter.use((req, res, next) => { res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }); next(); });
adminRouter.use(limits.admin, loadSession, adminCsrf);

const db = () => getDb();
const send = (res, page, status = 200) => res.status(status).type('html').send(String(page));
const page = (req, opts) => adminLayout({ user: req.admin, csrf: req.adminSession?.csrf, flash: req.flash, ...opts });
const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const list = (v) => str(v, 2000).split(',').map(s => s.trim()).filter(Boolean).slice(0, 60);
const int = (v, d = null) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };
const money = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n < 1e9 ? Math.round(n * 100) / 100 : null; };
const redirectFlash = (res, to, msg, type = 'ok') => res.redirect(`${A(to)}${to.includes('?') ? '&' : '?'}m=${encodeURIComponent(msg)}&t=${type}`);
adminRouter.use((req, _res, next) => { if (req.query.m) req.flash = { msg: String(req.query.m).slice(0, 200), type: req.query.t === 'err' ? 'err' : 'ok' }; next(); });

adminRouter.get('/login', (req, res) => {
  if (req.admin) return res.redirect(A(stageHome(req.adminSession.stage)));
  send(res, authPage({ title: 'Sign in', body: html`${req.query.expired ? html`<p class="a-flash">Your session expired. Please sign in again.</p>` : ''}${req.query.e ? html`<p class="a-flash err" role="alert">Incorrect email or password, or the account is temporarily locked.</p>` : ''}
<form method="post" action="${A('/login')}" class="a-form">${csrfField(req.csrfToken)}
<label>Email<input name="email" type="email" autocomplete="username" required maxlength="254" autofocus></label>
<label>Password<input name="password" type="password" autocomplete="current-password" required maxlength="200"></label>
<button class="a-btn">Continue</button></form>` }));
});

adminRouter.post('/login', limits.login, (req, res) => {
  const email = str(req.body.email, 254).toLowerCase(), password = typeof req.body.password === 'string' ? req.body.password.slice(0, 200) : '';
  const u = db().prepare('SELECT * FROM admin_users WHERE email = ?').get(email);
  const fail = (reason) => {
    securityEvent('login_failed', 'notice', { userId: u?.id, ip: req.ipHash, details: { reason } });
    return res.redirect(A('/login?e=1'));
  };
  if (!u) { dummyVerify(); return fail('unknown_email'); }
  if (u.disabled) { dummyVerify(); return fail('disabled'); }
  if (u.locked_until && new Date(u.locked_until + 'Z') > new Date()) { dummyVerify(); return fail('locked'); }
  if (!verifyPassword(password, u.password_hash)) {
    const n = u.failed_attempts + 1;
    if (n >= config.admin.maxFailedLogins) {
      db().prepare(`UPDATE admin_users SET failed_attempts = 0, locked_until = datetime('now', ?) WHERE id = ?`).run(`+${config.admin.lockMinutes} minutes`, u.id);
      securityEvent('account_locked', 'high', { userId: u.id, ip: req.ipHash });
      securityAlert(`Admin account ${u.email} locked after ${n} failed sign-in attempts.`);
    } else db().prepare('UPDATE admin_users SET failed_attempts = ? WHERE id = ?').run(n, u.id);
    return fail('bad_password');
  }
  db().prepare('UPDATE admin_users SET failed_attempts = 0, locked_until = NULL WHERE id = ?').run(u.id);
  destroySession(req, res);
  createSession(res, u.id, u.totp_enabled ? 'mfa' : 'mfa_setup', req);
  securityEvent('login_password_ok', 'info', { userId: u.id, ip: req.ipHash });
  res.redirect(A(u.totp_enabled ? '/mfa' : '/mfa/setup'));
});

adminRouter.get('/mfa', requireStage('mfa'), (req, res) => send(res, authPage({ title: 'Two-step verification', body: html`${req.query.e ? html`<p class="a-flash err" role="alert">That code was not accepted.</p>` : ''}
<form method="post" action="${A('/mfa')}" class="a-form">${csrfField(req.adminSession.csrf)}
<label>6-digit code from your authenticator app<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}|[A-Fa-f0-9-]{14}" required maxlength="14" autofocus></label>
<p class="muted">Lost your device? Enter one of your recovery codes instead.</p><button class="a-btn">Verify</button></form>
<form method="post" action="${A('/logout')}">${csrfField(req.adminSession.csrf)}<button class="a-link">Cancel</button></form>` })));

adminRouter.post('/mfa', limits.login, requireStage('mfa'), (req, res) => {
  const u = req.admin, code = str(req.body.code, 20).replace(/\s/g, '');
  let ok = false;
  if (/^\d{6}$/.test(code)) {
    const step = verifyTotp(decrypt(u.totp_secret), code, u.totp_last_step);
    if (step) { db().prepare('UPDATE admin_users SET totp_last_step = ? WHERE id = ?').run(step, u.id); ok = true; }
  } else {
    const codes = parseJson(u.recovery_codes, []);
    const h = sha256(code.toUpperCase());
    if (codes.includes(h)) {
      db().prepare('UPDATE admin_users SET recovery_codes = ? WHERE id = ?').run(JSON.stringify(codes.filter(c => c !== h)), u.id);
      securityEvent('recovery_code_used', 'high', { userId: u.id, ip: req.ipHash });
      securityAlert(`Recovery code used to sign in to ${u.email}. ${codes.length - 1} codes remain.`);
      ok = true;
    }
  }
  if (!ok) {
    const n = u.failed_attempts + 1;
    if (n >= config.admin.maxFailedLogins) {
      db().prepare(`UPDATE admin_users SET failed_attempts = 0, locked_until = datetime('now', ?) WHERE id = ?`).run(`+${config.admin.lockMinutes} minutes`, u.id);
      destroySession(req, res);
      securityEvent('account_locked', 'high', { userId: u.id, ip: req.ipHash, details: { stage: 'mfa' } });
      securityAlert(`Admin account ${u.email} locked after repeated failed verification codes.`);
      return res.redirect(A('/login?e=1'));
    }
    db().prepare('UPDATE admin_users SET failed_attempts = ? WHERE id = ?').run(n, u.id);
    securityEvent('mfa_failed', 'notice', { userId: u.id, ip: req.ipHash });
    return res.redirect(A('/mfa?e=1'));
  }
  finishLogin(req, res, u);
});

function finishLogin(req, res, u) {
  db().prepare("UPDATE admin_users SET failed_attempts = 0, last_login_at = datetime('now') WHERE id = ?").run(u.id);
  const stage = u.must_change_password ? 'change_password' : 'full';
  rotateSession(req, res, stage);
  securityEvent('login_success', 'info', { userId: u.id, ip: req.ipHash });
  audit(u.id, 'login', 'admin_user', u.id, null, req.ipHash);
  res.redirect(A(stageHome(stage)));
}

adminRouter.get('/mfa/setup', requireStage('mfa_setup'), async (req, res) => {
  const u = req.admin;
  let secret;
  if (u.totp_secret && !u.totp_enabled) secret = decrypt(u.totp_secret);
  else { secret = newTotpSecret(); db().prepare('UPDATE admin_users SET totp_secret = ?, totp_enabled = 0 WHERE id = ?').run(encrypt(secret), u.id); }
  const qr = await QRCode.toDataURL(otpauthUri(secret, u.email), { margin: 1, width: 220 });
  send(res, authPage({ title: 'Set up two-step verification', body: html`<p>Multi-factor authentication is required for every Cravattino admin account. Scan this code with an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, Authy…), then enter the 6-digit code.</p>
${req.query.e ? html`<p class="a-flash err" role="alert">That code was not accepted. Check your phone's time is set automatically and try again.</p>` : ''}
<img class="qr" src="${qr}" alt="QR code for authenticator setup" width="220" height="220"><p class="muted">Can't scan? Enter this key manually: <code class="secret">${secret.match(/.{1,4}/g).join(' ')}</code></p>
<form method="post" action="${A('/mfa/setup')}" class="a-form">${csrfField(req.adminSession.csrf)}<label>6-digit code<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required maxlength="6" autofocus></label><button class="a-btn">Enable two-step verification</button></form>` }));
});
adminRouter.post('/mfa/setup', limits.login, requireStage('mfa_setup'), (req, res) => {
  const u = req.admin;
  const step = u.totp_secret ? verifyTotp(decrypt(u.totp_secret), str(req.body.code, 6), 0) : null;
  if (!step) { securityEvent('mfa_setup_failed', 'notice', { userId: u.id, ip: req.ipHash }); return res.redirect(A('/mfa/setup?e=1')); }
  const codes = newRecoveryCodes();
  db().prepare('UPDATE admin_users SET totp_enabled = 1, totp_last_step = ?, recovery_codes = ? WHERE id = ?').run(step, JSON.stringify(codes.map(c => sha256(c))), u.id);
  audit(u.id, 'mfa_enabled', 'admin_user', u.id, null, req.ipHash);
  const stage = u.must_change_password ? 'change_password' : 'full';
  rotateSession(req, res, stage);
  send(res, authPage({ title: 'Save your recovery codes', body: html`<p>Two-step verification is on. Store these one-time recovery codes somewhere safe (a password manager or printed in a secure place). Each code works once if you lose your phone. <strong>They will not be shown again.</strong></p>
<ul class="codes">${codes.map(c => html`<li><code>${c}</code></li>`)}</ul><a class="a-btn" href="${A(stageHome(stage))}">I have saved them — continue</a>` }));
});

function passwordForm(req, errors = []) {
  const forced = req.adminSession.stage === 'change_password';
  const body = html`${forced ? html`<p>Please choose a new password before continuing.</p>` : ''}${errors.length ? html`<ul class="a-flash err" role="alert">${errors.map(e => html`<li>${e}</li>`)}</ul>` : ''}
<form method="post" action="${A('/password')}" class="a-form">${csrfField(req.adminSession.csrf)}
<label>Current password<input name="current" type="password" autocomplete="current-password" required maxlength="200"></label>
<label>New password<input name="password" type="password" autocomplete="new-password" required minlength="12" maxlength="200"></label>
<label>Repeat new password<input name="password2" type="password" autocomplete="new-password" required minlength="12" maxlength="200"></label>
<p class="muted">At least 12 characters, mixing three of: lowercase, uppercase, numbers, symbols. A passphrase of several words works well.</p>
<button class="a-btn">Change password</button></form>`;
  return forced ? authPage({ title: 'Choose a new password', body }) : page(req, { title: 'Change password', active: 'account', body: html`<h1>Change password</h1>${body}` });
}
const pwStageOk = (req, res, next) => { if (!req.admin) return res.redirect(A('/login')); if (!['full', 'change_password'].includes(req.adminSession.stage)) return res.redirect(A(stageHome(req.adminSession.stage))); next(); };
adminRouter.get('/password', pwStageOk, (req, res) => send(res, passwordForm(req)));
adminRouter.post('/password', limits.login, pwStageOk, (req, res) => {
  const u = req.admin;
  const pw = typeof req.body.password === 'string' ? req.body.password : '';
  const errors = [];
  if (!verifyPassword(String(req.body.current || ''), u.password_hash)) errors.push('Current password is incorrect.');
  if (pw !== req.body.password2) errors.push('The new passwords do not match.');
  if (verifyPassword(pw, u.password_hash)) errors.push('Choose a password different from the current one.');
  errors.push(...passwordProblems(pw, u));
  if (errors.length) return send(res, passwordForm(req, errors), 422);
  db().prepare("UPDATE admin_users SET password_hash = ?, must_change_password = 0, password_changed_at = datetime('now') WHERE id = ?").run(hashPassword(pw), u.id);
  destroyAllSessions(u.id);
  createSession(res, u.id, 'full', req);
  audit(u.id, 'password_changed', 'admin_user', u.id, null, req.ipHash);
  securityEvent('password_changed', 'info', { userId: u.id, ip: req.ipHash });
  redirectFlash(res, '/', 'Password changed. Other sessions were signed out.');
});

adminRouter.post('/logout', (req, res) => { if (req.admin) audit(req.admin.id, 'logout', 'admin_user', req.admin.id, null, req.ipHash); destroySession(req, res); res.redirect(A('/login')); });

adminRouter.use(requireAuth);

adminRouter.get('/', requirePerm('dashboard'), (req, res) => {
  const d = db();
  const counts = Object.fromEntries(d.prepare('SELECT status, COUNT(*) n FROM inquiries GROUP BY status').all().map(r => [r.status, r.n]));
  const notif = Object.fromEntries(d.prepare('SELECT status, COUNT(*) n FROM notifications GROUP BY status').all().map(r => [r.status, r.n]));
  const recent = d.prepare('SELECT * FROM inquiries ORDER BY id DESC LIMIT 8').all();
  const samples = d.prepare("SELECT COUNT(*) n FROM products WHERE is_sample = 1 AND status = 'active'").get().n;
  const sec = can(req.admin, 'security.view') ? d.prepare("SELECT * FROM security_events WHERE severity IN ('high','warning') ORDER BY id DESC LIMIT 6").all() : [];
  const remaining = parseJson(req.admin.recovery_codes, []).length;
  send(res, page(req, { title: 'Dashboard', active: 'dashboard', body: html`<h1>Dashboard</h1>
${!telegramConfigured() ? html`<p class="a-flash err">Telegram notifications are not configured. Inquiries are saved and queued; set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID to deliver them.</p>` : ''}
${notif.failed ? html`<p class="a-flash err">${notif.failed} notification(s) failed. <a href="${A('/notifications')}">Review</a></p>` : ''}
${remaining < 4 ? html`<p class="a-flash err">Only ${remaining} recovery codes left. <a href="${A('/account')}">Generate new codes</a>.</p>` : ''}
<div class="kpis">${[['new', 'New'], ['under_review', 'Under review'], ['awaiting_supplier', 'Awaiting supplier'], ['quotation_sent', 'Quotation sent'], ['confirmed', 'Confirmed']].map(([k, l]) => html`<a class="kpi" href="${A(`/inquiries?status=${k}`)}"><span>${counts[k] || 0}</span>${l}</a>`)}
<a class="kpi" href="${A('/notifications')}"><span>${(notif.pending || 0) + (notif.retry || 0)}</span>Notifications queued</a></div>
${samples ? html`<p class="a-flash">${samples} catalogue listings are still marked as <strong>samples</strong>. Replace them with verified product data in <a href="${A('/products?sample=1')}">Products</a>.</p>` : ''}
<h2>Latest inquiries</h2>${inquiryTable(recent)}
${sec.length ? html`<h2>Recent security warnings</h2>${table(['Time', 'Event', 'Severity'], sec.map(e => html`<tr><td>${fmtDate(e.created_at)}</td><td>${e.type}</td><td>${e.severity}</td></tr>`))}` : ''}` }));
});

function inquiryTable(rows) {
  return table(['Reference', 'Received', 'Customer', 'Company', 'Type', 'Status'], rows.map(r => html`<tr><td><a href="${A(`/inquiries/${r.id}`)}">${r.reference}</a></td><td>${fmtDate(r.created_at)}</td><td>${r.first_name} ${r.last_name}</td><td>${r.company || '—'}</td><td>${r.kind}</td><td>${statusBadge(r.status)}</td></tr>`));
}
function inquiryQuery(q) {
  const where = [], args = [];
  if (Object.hasOwn(INQUIRY_STATUSES, q.status)) { where.push('status = ?'); args.push(q.status); }
  const s = str(q.q, 80).toLowerCase();
  if (s) { where.push("(lower(reference) LIKE ? OR lower(first_name || ' ' || last_name) LIKE ? OR lower(email) LIKE ? OR lower(coalesce(company,'')) LIKE ? OR phone LIKE ?)"); const l = `%${s.replace(/[%_]/g, '')}%`; args.push(l, l, l, l, l); }
  return { where: where.length ? 'WHERE ' + where.join(' AND ') : '', args };
}
adminRouter.get('/inquiries', requirePerm('inquiries.view'), (req, res) => {
  const { where, args } = inquiryQuery(req.query);
  const pg = Math.max(int(req.query.page, 1), 1), per = 30;
  const total = db().prepare(`SELECT COUNT(*) n FROM inquiries ${where}`).get(...args).n;
  const rows = db().prepare(`SELECT * FROM inquiries ${where} ORDER BY id DESC LIMIT ? OFFSET ?`).all(...args, per, (pg - 1) * per);
  const qs = (p) => A(`/inquiries?status=${encodeURIComponent(req.query.status || '')}&q=${encodeURIComponent(req.query.q || '')}&page=${p}`);
  send(res, page(req, { title: 'Inquiries', active: 'inquiries', body: html`<div class="a-head"><h1>Inquiries</h1>${can(req.admin, 'inquiries.export') ? html`<a class="a-btn a-btn-ghost" href="${A(`/inquiries/export.csv?status=${encodeURIComponent(req.query.status || '')}&q=${encodeURIComponent(req.query.q || '')}`)}">Export CSV</a>` : ''}</div>
<form class="a-filters" method="get"><input name="q" value="${req.query.q || ''}" placeholder="Reference, name, email, company, phone" maxlength="80"><select name="status"><option value="">All statuses</option>${Object.entries(INQUIRY_STATUSES).map(([k, l]) => html`<option value="${k}" ${req.query.status === k ? raw('selected') : ''}>${l}</option>`)}</select><button class="a-btn">Filter</button></form>
<p class="muted">${total} inquiries</p>${inquiryTable(rows)}${pager(pg, Math.ceil(total / per), qs)}` }));
});

const csvCell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
adminRouter.get('/inquiries/export.csv', requirePerm('inquiries.export'), (req, res) => {
  const { where, args } = inquiryQuery(req.query);
  const rows = db().prepare(`SELECT i.*, (SELECT group_concat(product_name || ' x' || quantity, '; ') FROM inquiry_items WHERE inquiry_id = i.id) AS items FROM inquiries i ${where} ORDER BY id DESC LIMIT 20000`).all(...args);
  const cols = ['reference', 'created_at', 'kind', 'status', 'first_name', 'last_name', 'phone', 'email', 'company', 'country', 'destination', 'items', 'notes'];
  audit(req.admin.id, 'inquiries_exported', 'inquiry', null, { count: rows.length, filter: { status: req.query.status || null, q: req.query.q || null } }, req.ipHash);
  securityEvent('data_export', 'notice', { userId: req.admin.id, ip: req.ipHash, details: { rows: rows.length } });
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="cravattino-inquiries-${new Date().toISOString().slice(0, 10)}.csv"` });
  res.send('﻿' + [cols.join(','), ...rows.map(r => cols.map(c => csvCell(r[c])).join(','))].join('\r\n'));
});

adminRouter.get('/inquiries/:id', requirePerm('inquiries.view'), (req, res, next) => {
  const d = db(); const inq = d.prepare('SELECT * FROM inquiries WHERE id = ?').get(int(req.params.id)); if (!inq) return next();
  const items = d.prepare('SELECT ii.*, u.original_name, u.kind AS upload_kind, u.has_alpha, u.id AS uid FROM inquiry_items ii LEFT JOIN uploads u ON u.id = ii.upload_id WHERE ii.inquiry_id = ? ORDER BY ii.id').all(inq.id);
  const extra = d.prepare('SELECT * FROM uploads WHERE inquiry_id = ? AND id NOT IN (SELECT upload_id FROM inquiry_items WHERE inquiry_id = ? AND upload_id IS NOT NULL)').all(inq.id, inq.id);
  const notes = d.prepare('SELECT n.*, a.name FROM inquiry_notes n LEFT JOIN admin_users a ON a.id = n.user_id WHERE inquiry_id = ? ORDER BY n.id DESC').all(inq.id);
  const notifs = d.prepare('SELECT * FROM notifications WHERE inquiry_id = ? ORDER BY id').all(inq.id);
  const quotes = d.prepare('SELECT * FROM quotations WHERE inquiry_id = ? ORDER BY id DESC').all(inq.id);
  audit(req.admin.id, 'inquiry_viewed', 'inquiry', inq.id, null, req.ipHash);
  const art = can(req.admin, 'artwork.view');
  send(res, page(req, { title: inq.reference, active: 'inquiries', body: html`<div class="a-head"><h1>${inq.reference}</h1>${statusBadge(inq.status)}</div>
<div class="a-cols"><section class="a-card"><h2>Customer</h2><dl class="a-dl"><dt>Name</dt><dd>${inq.first_name} ${inq.last_name}</dd><dt>Phone</dt><dd><a href="tel:${inq.phone}">${inq.phone}</a></dd><dt>Email</dt><dd><a href="mailto:${inq.email}">${inq.email}</a></dd><dt>Company</dt><dd>${inq.company || '—'}</dd><dt>Country</dt><dd>${inq.country || '—'}</dd><dt>Delivery</dt><dd>${inq.destination || '—'}</dd><dt>Type</dt><dd>${inq.kind} · ${inq.customer_type || ''}</dd><dt>Received</dt><dd>${fmtDate(inq.created_at)}</dd></dl>
${inq.notes ? html`<h3>Customer notes</h3><p class="pre">${inq.notes}</p>` : ''}</section>
<section class="a-card"><h2>Status</h2>${can(req.admin, 'inquiries.update') ? html`<form method="post" action="${A(`/inquiries/${inq.id}/status`)}" class="a-form-inline">${csrfField(req.adminSession.csrf)}<select name="status">${Object.entries(INQUIRY_STATUSES).map(([k, l]) => html`<option value="${k}" ${inq.status === k ? raw('selected') : ''}>${l}</option>`)}</select><button class="a-btn">Update</button></form>
<form method="post" action="${A(`/inquiries/${inq.id}/notes`)}" class="a-form">${csrfField(req.adminSession.csrf)}<label>Internal note<textarea name="note" rows="3" maxlength="2000" required></textarea></label><button class="a-btn a-btn-ghost">Add note</button></form>` : ''}
${notes.map(n => html`<div class="a-note"><p class="pre">${n.note}</p><p class="muted">${n.name || 'System'} · ${fmtDate(n.created_at)}</p></div>`)}
<h3>Telegram notification</h3>${notifs.map(n => html`<p>${n.status === 'sent' ? '✅ Delivered' : n.status === 'failed' ? '❌ Failed' : '⏳ Queued'} · attempts ${n.attempts}${n.last_error ? html` · <span class="muted">${n.last_error}</span>` : ''}${n.status !== 'sent' && can(req.admin, 'notifications.manage') ? html` <form method="post" action="${A(`/notifications/${n.id}/retry`)}" class="inline">${csrfField(req.adminSession.csrf)}<button class="a-link">Retry now</button></form>` : ''}</p>`)}
<h3>Quotations</h3>${quotes.map(q => html`<p><a href="${A(`/quotations/${q.id}`)}">${q.number}</a> · ${q.status}</p>`)}${can(req.admin, 'quotations.manage') ? html`<form method="post" action="${A(`/inquiries/${inq.id}/quotation`)}">${csrfField(req.adminSession.csrf)}<button class="a-btn a-btn-ghost">Create quotation from this inquiry</button></form>` : ''}
</section></div>
<h2>Requested products (${items.length})</h2>
<div class="a-items">${items.map((it, i) => html`<article class="a-card a-item">${it.preview_file ? html`<img src="${A(`/files/preview/${it.id}`)}" alt="Preview of item ${i + 1}" width="260" height="260" loading="lazy">` : ''}
<div><h3>${i + 1}. ${it.product_name} × ${it.quantity}</h3>${it.product_id ? html`<p class="muted">Catalogue product #${it.product_id}</p>` : ''}<dl class="a-dl">${it.size ? html`<dt>Size</dt><dd>${it.size}</dd>` : ''}${it.colour ? html`<dt>Colour</dt><dd>${it.colour}</dd>` : ''}${parseJson(it.summary, []).map(([k, v]) => html`<dt>${k}</dt><dd>${/^#[0-9A-F]{6}$/i.test(v) ? html`<span class="sw" data-color="${v}"></span>` : ''}${v}</dd>`)}</dl>
${it.notes ? html`<p class="pre">${it.notes}</p>` : ''}${it.uid && art ? html`<p><a class="a-btn a-btn-ghost" href="${A(`/files/upload/${it.uid}`)}">Download artwork (${it.upload_kind}${it.has_alpha ? ', transparent' : ''})</a> <a class="a-link" href="${A(`/files/upload/${it.uid}/preview`)}" target="_blank" rel="noopener">View</a></p>` : ''}</div></article>`)}</div>
${extra.length ? html`<h2>Attachments</h2>${extra.map(u => html`<p>${u.original_name || 'File'} (${u.kind}) ${art ? html`<a class="a-btn a-btn-ghost" href="${A(`/files/upload/${u.id}`)}">Download</a>` : ''}</p>`)}` : ''}
${can(req.admin, 'inquiries.delete') ? html`<details class="a-danger"><summary>Delete inquiry (data-protection request)</summary><form method="post" action="${A(`/inquiries/${inq.id}/delete`)}">${csrfField(req.adminSession.csrf)}<label>Type the reference to confirm<input name="confirm" required></label><button class="a-btn a-btn-danger">Permanently delete inquiry, artwork and previews</button></form></details>` : ''}` }));
});

adminRouter.post('/inquiries/:id/status', requirePerm('inquiries.update'), (req, res) => {
  const s = req.body.status; if (!Object.hasOwn(INQUIRY_STATUSES, s)) return res.status(400).send('Invalid status');
  const old = db().prepare('SELECT status FROM inquiries WHERE id = ?').get(int(req.params.id)); if (!old) return res.sendStatus(404);
  db().prepare("UPDATE inquiries SET status = ?, updated_at = datetime('now') WHERE id = ?").run(s, int(req.params.id));
  audit(req.admin.id, 'inquiry_status', 'inquiry', req.params.id, { from: old.status, to: s }, req.ipHash);
  redirectFlash(res, `/inquiries/${int(req.params.id)}`, 'Status updated.');
});
adminRouter.post('/inquiries/:id/notes', requirePerm('inquiries.update'), (req, res) => {
  const note = str(req.body.note, 2000); if (!note) return res.redirect(A(`/inquiries/${int(req.params.id)}`));
  db().prepare('INSERT INTO inquiry_notes (inquiry_id, user_id, note) VALUES (?,?,?)').run(int(req.params.id), req.admin.id, note);
  audit(req.admin.id, 'inquiry_note', 'inquiry', req.params.id, null, req.ipHash);
  redirectFlash(res, `/inquiries/${int(req.params.id)}`, 'Note added.');
});
export function deleteInquiryData(id) {
  const d = db();
  const files = [...d.prepare('SELECT stored_file f FROM uploads WHERE inquiry_id = ?').all(id), ...d.prepare('SELECT preview_file f FROM uploads WHERE inquiry_id = ?').all(id), ...d.prepare('SELECT preview_file f FROM inquiry_items WHERE inquiry_id = ?').all(id)].map(r => r.f).filter(Boolean);
  d.transaction(() => { d.prepare('DELETE FROM uploads WHERE inquiry_id = ?').run(id); d.prepare('DELETE FROM inquiries WHERE id = ?').run(id); })();
  for (const f of files) fs.rmSync(resolveStored(f), { force: true });
}
adminRouter.post('/inquiries/:id/delete', requirePerm('inquiries.delete'), (req, res) => {
  const inq = db().prepare('SELECT * FROM inquiries WHERE id = ?').get(int(req.params.id)); if (!inq) return res.sendStatus(404);
  if (str(req.body.confirm, 40) !== inq.reference) return redirectFlash(res, `/inquiries/${inq.id}`, 'Reference did not match — nothing deleted.', 'err');
  deleteInquiryData(inq.id);
  audit(req.admin.id, 'inquiry_deleted', 'inquiry', inq.id, { reference: inq.reference }, req.ipHash);
  redirectFlash(res, '/inquiries', `${inq.reference} deleted.`);
});

adminRouter.get('/files/preview/:itemId', requirePerm('inquiries.view'), (req, res, next) => {
  const it = db().prepare('SELECT preview_file FROM inquiry_items WHERE id = ?').get(int(req.params.itemId));
  if (!it?.preview_file) return next();
  res.set({ 'Content-Type': 'image/png', 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "default-src 'none'" });
  fs.createReadStream(resolveStored(it.preview_file)).pipe(res);
});
adminRouter.get('/files/upload/:id/preview', requirePerm('artwork.view'), (req, res, next) => {
  const up = db().prepare('SELECT * FROM uploads WHERE id = ? AND inquiry_id IS NOT NULL').get(int(req.params.id));
  if (!up?.preview_file) return next();
  res.set({ 'Content-Type': 'image/png', 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "default-src 'none'" });
  fs.createReadStream(resolveStored(up.preview_file)).pipe(res);
});
adminRouter.get('/files/upload/:id', requirePerm('artwork.view'), (req, res, next) => {
  const up = db().prepare('SELECT u.*, i.reference FROM uploads u JOIN inquiries i ON i.id = u.inquiry_id WHERE u.id = ?').get(int(req.params.id));
  if (!up) return next();
  audit(req.admin.id, 'artwork_downloaded', 'upload', up.id, { reference: up.reference }, req.ipHash);
  const ext = up.stored_file.split('.').pop();
  res.set({ 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${up.reference}-artwork-${up.id}.${ext}"`, 'Content-Security-Policy': "sandbox; default-src 'none'", 'Cache-Control': 'private, no-store' });
  fs.createReadStream(resolveStored(up.stored_file)).pipe(res);
});

const nextNumber = (prefix, table) => {
  const y = new Date().getUTCFullYear();
  const n = db().prepare(`SELECT COUNT(*) n FROM ${table} WHERE number LIKE ?`).get(`${prefix}-${y}-%`).n + 1;
  return `${prefix}-${y}-${String(n).padStart(4, '0')}`;
};
adminRouter.post('/inquiries/:id/quotation', requirePerm('quotations.manage'), (req, res) => {
  const d = db(); const inq = d.prepare('SELECT * FROM inquiries WHERE id = ?').get(int(req.params.id)); if (!inq) return res.sendStatus(404);
  const items = d.prepare('SELECT * FROM inquiry_items WHERE inquiry_id = ?').all(inq.id);
  const qid = d.transaction(() => {
    const id = d.prepare("INSERT INTO quotations (number, inquiry_id, valid_until, created_by) VALUES (?,?,date('now','+30 days'),?)").run(nextNumber('QUO', 'quotations'), inq.id, req.admin.id).lastInsertRowid;
    const ins = d.prepare('INSERT INTO quotation_items (quotation_id, inquiry_item_id, description, quantity, unit_price, sort) VALUES (?,?,?,?,0,?)');
    items.forEach((it, i) => ins.run(id, it.id, `${it.product_name}${it.customized ? ' (customized)' : ''}${it.size ? ' — ' + it.size : ''}${it.colour ? ' — ' + it.colour : ''}`, it.quantity, i));
    d.prepare("UPDATE inquiries SET status = CASE WHEN status IN ('new','under_review','awaiting_supplier') THEN 'quotation_prepared' ELSE status END, updated_at = datetime('now') WHERE id = ?").run(inq.id);
    return id;
  })();
  audit(req.admin.id, 'quotation_created', 'quotation', qid, { inquiry: inq.reference }, req.ipHash);
  redirectFlash(res, `/quotations/${qid}`, 'Quotation created. Add unit prices below.');
});
adminRouter.get('/quotations', requirePerm('quotations.view'), (req, res) => {
  const rows = db().prepare('SELECT q.*, i.reference, i.first_name, i.last_name, i.company, (SELECT SUM(quantity*unit_price) FROM quotation_items WHERE quotation_id = q.id) total FROM quotations q JOIN inquiries i ON i.id = q.inquiry_id ORDER BY q.id DESC LIMIT 200').all();
  send(res, page(req, { title: 'Quotations', active: 'quotations', body: html`<h1>Quotations</h1>${table(['Number', 'Inquiry', 'Customer', 'Status', 'Total', 'Valid until'], rows.map(q => html`<tr><td><a href="${A(`/quotations/${q.id}`)}">${q.number}</a></td><td>${q.reference}</td><td>${q.first_name} ${q.last_name}${q.company ? ` · ${q.company}` : ''}</td><td>${q.status}</td><td>${q.currency} ${(q.total || 0).toFixed(2)}</td><td>${q.valid_until || '—'}</td></tr>`))}` }));
});
const Q_STATUSES = ['draft', 'sent', 'accepted', 'rejected', 'expired'];
adminRouter.get('/quotations/:id', requirePerm('quotations.view'), (req, res, next) => {
  const d = db(); const q = d.prepare('SELECT q.*, i.reference, i.first_name, i.last_name, i.company, i.email, i.phone, i.id AS inquiry_id FROM quotations q JOIN inquiries i ON i.id = q.inquiry_id WHERE q.id = ?').get(int(req.params.id)); if (!q) return next();
  const items = d.prepare('SELECT qi.*, s.name supplier FROM quotation_items qi LEFT JOIN suppliers s ON s.id = qi.supplier_id WHERE quotation_id = ? ORDER BY sort, id').all(q.id);
  const suppliers = can(req.admin, 'costs.view') ? d.prepare('SELECT id, name FROM suppliers WHERE active = 1 ORDER BY name').all() : [];
  const order = d.prepare('SELECT * FROM orders WHERE quotation_id = ?').get(q.id);
  const edit = can(req.admin, 'quotations.manage'), costs = can(req.admin, 'costs.view');
  const total = items.reduce((s, i) => s + i.quantity * i.unit_price, 0), cost = items.reduce((s, i) => s + i.quantity * (i.unit_cost || 0), 0);
  send(res, page(req, { title: q.number, active: 'quotations', body: html`<div class="a-head"><h1>Quotation ${q.number}</h1><a class="a-btn a-btn-ghost" href="${A(`/quotations/${q.id}/print`)}" target="_blank" rel="noopener">Customer copy / print</a></div>
<p>For <a href="${A(`/inquiries/${q.inquiry_id}`)}">${q.reference}</a> · ${q.first_name} ${q.last_name}${q.company ? ` · ${q.company}` : ''}</p>
<form method="post" action="${A(`/quotations/${q.id}`)}" class="a-form">${csrfField(req.adminSession.csrf)}
<div class="a-row"><label>Status<select name="status" ${edit ? '' : raw('disabled')}>${Q_STATUSES.map(s => html`<option ${q.status === s ? raw('selected') : ''}>${s}</option>`)}</select></label><label>Currency<input name="currency" value="${q.currency}" maxlength="3" pattern="[A-Z]{3}"></label><label>Valid until<input type="date" name="valid_until" value="${q.valid_until || ''}"></label></div>
${table(['Description', 'Qty', 'Unit price', ...(costs ? ['Supplier', 'Unit cost', 'Margin'] : []), ''], items.map((it) => html`<tr><td><input name="desc_${it.id}" value="${it.description}" maxlength="300"></td><td><input name="qty_${it.id}" type="number" min="1" value="${it.quantity}" class="num"></td><td><input name="price_${it.id}" type="number" min="0" step="0.01" value="${it.unit_price}" class="num"></td>
${costs ? html`<td><select name="sup_${it.id}"><option value="">—</option>${suppliers.map(s => html`<option value="${s.id}" ${it.supplier_id === s.id ? raw('selected') : ''}>${s.name}</option>`)}</select></td><td><input name="cost_${it.id}" type="number" min="0" step="0.01" value="${it.unit_cost ?? ''}" class="num"></td><td>${it.unit_cost != null && it.unit_price ? `${Math.round((1 - it.unit_cost / it.unit_price) * 100)}%` : '—'}</td>` : ''}<td>${edit ? html`<label class="a-check"><input type="checkbox" name="del_${it.id}"> remove</label>` : ''}</td></tr>`))}
<p><strong>Total: ${q.currency} ${total.toFixed(2)}</strong>${costs ? html` · Cost: ${cost.toFixed(2)} · Gross margin: ${total ? Math.round((1 - cost / total) * 100) : 0}%` : ''}</p>
${edit ? html`<fieldset class="a-fs"><legend>Add line</legend><div class="a-row"><input name="new_desc" placeholder="Description" maxlength="300"><input name="new_qty" type="number" min="1" placeholder="Qty" class="num"><input name="new_price" type="number" min="0" step="0.01" placeholder="Unit price" class="num"></div></fieldset>` : ''}
<label>Terms shown to customer<textarea name="terms" rows="3" maxlength="3000">${q.terms || 'Prices exclude delivery unless stated. Customized products enter production after approval of the final proof. Quotation valid until the date shown.'}</textarea></label>
<label>Internal notes<textarea name="notes" rows="2" maxlength="3000">${q.notes || ''}</textarea></label>
${edit ? html`<button class="a-btn">Save quotation</button>` : ''}</form>
${edit && !order && q.status === 'accepted' ? html`<form method="post" action="${A(`/quotations/${q.id}/order`)}">${csrfField(req.adminSession.csrf)}<button class="a-btn">Convert to order</button></form>` : ''}${order ? html`<p>Order: <a href="${A('/orders')}">${order.number}</a> (${order.status})</p>` : ''}` }));
});
adminRouter.post('/quotations/:id', requirePerm('quotations.manage'), (req, res) => {
  const d = db(); const id = int(req.params.id); const q = d.prepare('SELECT * FROM quotations WHERE id = ?').get(id); if (!q) return res.sendStatus(404);
  const costs = can(req.admin, 'costs.view');
  d.transaction(() => {
    const status = Q_STATUSES.includes(req.body.status) ? req.body.status : q.status;
    const currency = /^[A-Z]{3}$/.test(req.body.currency) ? req.body.currency : q.currency;
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(req.body.valid_until) ? req.body.valid_until : q.valid_until;
    d.prepare("UPDATE quotations SET status=?, currency=?, valid_until=?, terms=?, notes=?, updated_at=datetime('now') WHERE id=?").run(status, currency, valid, str(req.body.terms, 3000), str(req.body.notes, 3000), id);
    for (const it of d.prepare('SELECT * FROM quotation_items WHERE quotation_id = ?').all(id)) {
      if (req.body[`del_${it.id}`]) { d.prepare('DELETE FROM quotation_items WHERE id = ?').run(it.id); continue; }
      const qty = Math.max(int(req.body[`qty_${it.id}`], it.quantity), 1), price = money(req.body[`price_${it.id}`]) ?? it.unit_price;
      d.prepare('UPDATE quotation_items SET description=?, quantity=?, unit_price=? WHERE id=?').run(str(req.body[`desc_${it.id}`], 300) || it.description, qty, price, it.id);
      if (costs) d.prepare('UPDATE quotation_items SET supplier_id=?, unit_cost=? WHERE id=?').run(int(req.body[`sup_${it.id}`]), money(req.body[`cost_${it.id}`]), it.id);
    }
    if (str(req.body.new_desc)) d.prepare('INSERT INTO quotation_items (quotation_id, description, quantity, unit_price, sort) VALUES (?,?,?,?,999)').run(id, str(req.body.new_desc, 300), Math.max(int(req.body.new_qty, 1), 1), money(req.body.new_price) ?? 0);
    if (status === 'sent') d.prepare("UPDATE inquiries SET status='quotation_sent', updated_at=datetime('now') WHERE id=? AND status IN ('new','under_review','awaiting_supplier','quotation_prepared')").run(q.inquiry_id);
    if (status === 'accepted') d.prepare("UPDATE inquiries SET status='confirmed', updated_at=datetime('now') WHERE id=?").run(q.inquiry_id);
  })();
  audit(req.admin.id, 'quotation_updated', 'quotation', id, { status: req.body.status }, req.ipHash);
  redirectFlash(res, `/quotations/${id}`, 'Quotation saved.');
});
adminRouter.get('/quotations/:id/print', requirePerm('quotations.view'), (req, res, next) => {
  const d = db(); const q = d.prepare('SELECT q.*, i.reference, i.first_name, i.last_name, i.company, i.email, i.phone FROM quotations q JOIN inquiries i ON i.id = q.inquiry_id WHERE q.id = ?').get(int(req.params.id)); if (!q) return next();
  const items = d.prepare('SELECT description, quantity, unit_price FROM quotation_items WHERE quotation_id = ? ORDER BY sort, id').all(q.id);
  const total = items.reduce((s, i) => s + i.quantity * i.unit_price, 0);
  send(res, html`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${q.number}</title><link rel="stylesheet" href="/css/admin.css"></head><body class="print-doc"><header><img src="/brand/cravattino-logo-640.png" alt="Cravattino" width="220" height="66"><div><h1>Quotation ${q.number}</h1><p>Date: ${q.created_at.slice(0, 10)} · Valid until: ${q.valid_until || '—'}</p><p>Your reference: ${q.reference}</p></div></header>
<p><strong>${q.first_name} ${q.last_name}</strong>${q.company ? html`<br>${q.company}` : ''}<br>${q.email} · ${q.phone}</p>
<table class="a-table"><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${items.map(i => html`<tr><td>${i.description}</td><td>${i.quantity}</td><td>${q.currency} ${i.unit_price.toFixed(2)}</td><td>${q.currency} ${(i.quantity * i.unit_price).toFixed(2)}</td></tr>`)}</tbody><tfoot><tr><th colspan="3">Total</th><th>${q.currency} ${total.toFixed(2)}</th></tr></tfoot></table>
<p class="pre">${q.terms || ''}</p><p class="muted">Cravattino · Neckwear · Formalwear · Accessories</p></body></html>`);
});
const O_STATUSES = ['confirmed', 'in_production', 'ready', 'shipped', 'delivered', 'completed', 'cancelled'];
adminRouter.post('/quotations/:id/order', requirePerm('orders.manage'), (req, res) => {
  const d = db(); const q = d.prepare('SELECT * FROM quotations WHERE id = ?').get(int(req.params.id)); if (!q) return res.sendStatus(404);
  if (d.prepare('SELECT 1 FROM orders WHERE quotation_id = ?').get(q.id)) return redirectFlash(res, '/orders', 'Order already exists.');
  const id = d.prepare('INSERT INTO orders (number, quotation_id, inquiry_id) VALUES (?,?,?)').run(nextNumber('ORD', 'orders'), q.id, q.inquiry_id).lastInsertRowid;
  d.prepare("UPDATE inquiries SET status='confirmed', updated_at=datetime('now') WHERE id=?").run(q.inquiry_id);
  audit(req.admin.id, 'order_created', 'order', id, { quotation: q.number }, req.ipHash);
  redirectFlash(res, '/orders', 'Order created.');
});
adminRouter.get('/orders', requirePerm('orders.view'), (req, res) => {
  const rows = db().prepare('SELECT o.*, q.number qnum, i.reference, i.first_name, i.last_name, i.company FROM orders o LEFT JOIN quotations q ON q.id = o.quotation_id LEFT JOIN inquiries i ON i.id = o.inquiry_id ORDER BY o.id DESC LIMIT 300').all();
  const edit = can(req.admin, 'orders.manage');
  send(res, page(req, { title: 'Orders', active: 'orders', body: html`<h1>Orders</h1>${table(['Order', 'Quotation', 'Customer', 'Status', 'Updated'], rows.map(o => html`<tr><td>${o.number}</td><td><a href="${A(`/quotations/${o.quotation_id}`)}">${o.qnum}</a></td><td>${o.first_name} ${o.last_name}${o.company ? ` · ${o.company}` : ''}</td><td>${edit ? html`<form method="post" action="${A(`/orders/${o.id}`)}" class="a-form-inline">${csrfField(req.adminSession.csrf)}<select name="status">${O_STATUSES.map(s => html`<option ${o.status === s ? raw('selected') : ''}>${s}</option>`)}</select><input name="notes" value="${o.notes || ''}" placeholder="Tracking / notes" maxlength="300"><button class="a-btn a-btn-small">Save</button></form>` : o.status}</td><td>${fmtDate(o.updated_at)}</td></tr>`))}` }));
});
adminRouter.post('/orders/:id', requirePerm('orders.manage'), (req, res) => {
  const s = O_STATUSES.includes(req.body.status) ? req.body.status : null; if (!s) return res.status(400).send('Invalid status');
  db().prepare("UPDATE orders SET status=?, notes=?, updated_at=datetime('now') WHERE id=?").run(s, str(req.body.notes, 300), int(req.params.id));
  const o = db().prepare('SELECT inquiry_id FROM orders WHERE id = ?').get(int(req.params.id));
  if (o && ['completed', 'delivered'].includes(s)) db().prepare("UPDATE inquiries SET status='completed', updated_at=datetime('now') WHERE id=?").run(o.inquiry_id);
  if (o && s === 'cancelled') db().prepare("UPDATE inquiries SET status='cancelled', updated_at=datetime('now') WHERE id=?").run(o.inquiry_id);
  audit(req.admin.id, 'order_status', 'order', req.params.id, { status: s }, req.ipHash);
  redirectFlash(res, '/orders', 'Order updated.');
});

const imgUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 8, fields: 10 } });
adminRouter.get('/products', requirePerm('products.manage'), (req, res) => {
  const where = [], args = [];
  const q = str(req.query.q, 80).toLowerCase(); if (q) { where.push('(lower(p.name) LIKE ? OR lower(p.sku) LIKE ?)'); args.push(`%${q}%`, `%${q}%`); }
  if (req.query.sample === '1') where.push('p.is_sample = 1');
  if (['draft', 'active', 'archived'].includes(req.query.status)) { where.push('p.status = ?'); args.push(req.query.status); }
  const rows = db().prepare(`SELECT p.id, p.name, p.sku, p.status, p.is_sample, p.customizable, d.name dept, c.name cat FROM products p JOIN departments d ON d.id = p.department_id LEFT JOIN categories c ON c.id = p.category_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY d.sort, c.sort, p.sort LIMIT 1000`).all(...args);
  send(res, page(req, { title: 'Products', active: 'products', body: html`<div class="a-head"><h1>Products</h1><a class="a-btn" href="${A('/products/new')}">Add product</a></div>
<form class="a-filters" method="get"><input name="q" value="${req.query.q || ''}" placeholder="Name or SKU"><select name="status"><option value="">Any status</option>${['active', 'draft', 'archived'].map(s => html`<option ${req.query.status === s ? raw('selected') : ''}>${s}</option>`)}</select><label class="a-check"><input type="checkbox" name="sample" value="1" ${req.query.sample === '1' ? raw('checked') : ''}> Samples only</label><button class="a-btn">Filter</button></form>
${table(['Product', 'SKU', 'Department / category', 'Status', 'Custom', ''], rows.map(p => html`<tr><td><a href="${A(`/products/${p.id}`)}">${p.name}</a>${p.is_sample ? html` <span class="badge">sample</span>` : ''}</td><td>${p.sku}</td><td>${p.dept} / ${p.cat || '—'}</td><td>${p.status}</td><td>${p.customizable ? 'Yes' : '—'}</td><td><a href="/p/${slugOf(p.id)}" target="_blank" rel="noopener">View</a></td></tr>`))}` }));
});
const slugOf = (id) => db().prepare('SELECT slug FROM products WHERE id = ?').get(id)?.slug;

function productForm(req, p, errors = []) {
  const d = db();
  const cats = d.prepare('SELECT c.id, c.name, d.name dept FROM categories c JOIN departments d ON d.id = c.department_id ORDER BY d.sort, c.sort').all();
  const suppliers = can(req.admin, 'suppliers.view') ? d.prepare('SELECT id, name FROM suppliers ORDER BY name').all() : [];
  const images = p.id ? d.prepare('SELECT * FROM product_images WHERE product_id = ? ORDER BY sort, id').all(p.id) : [];
  const variants = p.id ? d.prepare('SELECT * FROM product_variants WHERE product_id = ?').all(p.id) : [];
  const prices = p.id && can(req.admin, 'costs.view') ? d.prepare('SELECT sp.*, s.name FROM supplier_prices sp JOIN suppliers s ON s.id = sp.supplier_id WHERE product_id = ? ORDER BY sp.id DESC').all(p.id) : [];
  const v = (k) => p[k] ?? '';
  const joined = (k) => (Array.isArray(p[k]) ? p[k] : parseJson(p[k], [])).join(', ');
  const specsText = Object.entries(typeof p.specs === 'object' && p.specs ? p.specs : parseJson(p.specs, {})).map(([k, val]) => `${k}: ${val}`).join('\n');
  return page(req, { title: p.id ? p.name : 'New product', active: 'products', body: html`<h1>${p.id ? `Edit: ${p.name}` : 'New product'}</h1>
${errors.length ? html`<ul class="a-flash err">${errors.map(e => html`<li>${e}</li>`)}</ul>` : ''}
<form method="post" action="${A(p.id ? `/products/${p.id}` : '/products')}" class="a-form a-grid">${csrfField(req.adminSession.csrf)}
<label>Name<input name="name" value="${v('name')}" required maxlength="140"></label><label>SKU<input name="sku" value="${v('sku')}" required maxlength="40" pattern="[A-Za-z0-9-]+"></label>
<label>Category<select name="category_id" required>${cats.map(c => html`<option value="${c.id}" ${p.category_id === c.id ? raw('selected') : ''}>${c.dept} › ${c.name}</option>`)}</select></label>
<label>Status<select name="status">${['draft', 'active', 'archived'].map(s => html`<option ${p.status === s ? raw('selected') : ''}>${s}</option>`)}</select></label>
<label>Style / sub-type<input name="style" value="${v('style')}" maxlength="80"></label><label>Material<input name="material" value="${v('material')}" maxlength="120"></label>
<label>Construction<input name="construction" value="${v('construction')}" maxlength="160"></label><label>Pattern<input name="pattern" value="${v('pattern')}" maxlength="60"></label>
<label class="wide">Description<textarea name="description" rows="4" maxlength="4000">${v('description')}</textarea></label>
<label>Colours (comma-separated)<input name="colours" value="${joined('colours')}" maxlength="1000"></label><label>Sizes (comma-separated)<input name="sizes" value="${joined('sizes')}" maxlength="1000"></label>
<label class="wide">Specifications (one per line, “Label: value”)<textarea name="specs" rows="3" maxlength="3000">${specsText}</textarea></label>
<label>Customizable<select name="customizable"><option value="0">No</option><option value="1" ${p.customizable ? raw('selected') : ''}>Yes</option></select></label>
<label>Studio product type<select name="studio_type"><option value="">None</option>${Object.entries(PRODUCTS).map(([k, d2]) => html`<option value="${k}" ${p.studio_type === k ? raw('selected') : ''}>${d2.label}</option>`)}</select></label>
<label class="wide">Customization methods (comma-separated)<input name="customization_methods" value="${joined('customization_methods')}" maxlength="500"></label>
<label>Industries (comma-separated keys: hotels, restaurants, banks, airlines, retail, offices, security, events, distributors)<input name="industries" value="${joined('industries')}" maxlength="300"></label>
<label>MOQ (pieces)<input name="moq" type="number" min="1" value="${v('moq')}"></label>
${suppliers.length ? html`<label>Supplier (private)<select name="supplier_id"><option value="">—</option>${suppliers.map(s => html`<option value="${s.id}" ${p.supplier_id === s.id ? raw('selected') : ''}>${s.name}</option>`)}</select></label><label>Supplier reference (private)<input name="supplier_ref" value="${v('supplier_ref')}" maxlength="120"></label>` : ''}
<label>Featured<select name="featured"><option value="0">No</option><option value="1" ${p.featured ? raw('selected') : ''}>Yes</option></select></label>
<label>Sample listing<select name="is_sample"><option value="0">No — verified data</option><option value="1" ${p.is_sample ? raw('selected') : ''}>Yes — show sample notice</option></select></label>
<label class="wide">Illustration settings (JSON, used when no photo is uploaded)<textarea name="render" rows="3" maxlength="2000" class="mono">${typeof p.render === 'object' ? JSON.stringify(p.render) : (p.render || '{"type":"necktie"}')}</textarea></label>
<div class="wide"><button class="a-btn">Save product</button></div></form>
${p.id ? html`<section class="a-card"><h2>Photography</h2><div class="a-thumbs">${images.map(i => html`<figure><img src="/media/products/${i.file.replace(/\.webp$/, '-640.webp')}" alt="${i.alt || ''}" width="140" height="140"><form method="post" action="${A(`/products/${p.id}/images/${i.id}/delete`)}">${csrfField(req.adminSession.csrf)}<button class="a-link">Remove</button></form></figure>`)}</div>
<form method="post" action="${A(`/products/${p.id}/images`)}" enctype="multipart/form-data" class="a-form-inline">${csrfField(req.adminSession.csrf)}<input type="file" name="images" accept="image/png,image/jpeg,image/webp" multiple required><input name="alt" placeholder="Alt text" maxlength="160"><button class="a-btn">Upload</button></form><p class="muted">PNG, JPG or WebP, up to 15 MB each. Use a consistent light background for the whole catalogue.</p></section>
<section class="a-card"><h2>Variants</h2>${table(['SKU', 'Name', 'Colour', 'Size', ''], variants.map(x => html`<tr><td>${x.sku}</td><td>${x.name}</td><td>${x.colour}</td><td>${x.size}</td><td><form method="post" action="${A(`/products/${p.id}/variants/${x.id}/delete`)}">${csrfField(req.adminSession.csrf)}<button class="a-link">Remove</button></form></td></tr>`))}
<form method="post" action="${A(`/products/${p.id}/variants`)}" class="a-form-inline">${csrfField(req.adminSession.csrf)}<input name="sku" placeholder="Variant SKU" maxlength="40" required pattern="[A-Za-z0-9-]+"><input name="name" placeholder="Name" maxlength="80"><input name="colour" placeholder="Colour" maxlength="60"><input name="size" placeholder="Size" maxlength="30"><button class="a-btn">Add variant</button></form></section>
${can(req.admin, 'costs.view') ? html`<section class="a-card"><h2>Supplier pricing (private)</h2>${table(['Supplier', 'Unit cost', 'MOQ', 'Lead time', 'Notes', 'Added'], prices.map(x => html`<tr><td>${x.name}</td><td>${x.currency} ${x.unit_cost}</td><td>${x.moq || '—'}</td><td>${x.lead_time_days ? `${x.lead_time_days} days` : '—'}</td><td>${x.notes || ''}</td><td>${fmtDate(x.created_at)}</td></tr>`))}
${can(req.admin, 'suppliers.manage') && suppliers.length ? html`<form method="post" action="${A(`/products/${p.id}/prices`)}" class="a-form-inline">${csrfField(req.adminSession.csrf)}<select name="supplier_id" required>${suppliers.map(s => html`<option value="${s.id}">${s.name}</option>`)}</select><input name="unit_cost" type="number" step="0.01" min="0" placeholder="Unit cost" required class="num"><input name="currency" value="USD" maxlength="3" class="num"><input name="moq" type="number" min="1" placeholder="MOQ" class="num"><input name="lead" type="number" min="0" placeholder="Lead days" class="num"><input name="notes" placeholder="Notes" maxlength="200"><button class="a-btn">Add price</button></form>` : ''}</section>` : ''}
<details class="a-danger"><summary>Delete product</summary><form method="post" action="${A(`/products/${p.id}/delete`)}">${csrfField(req.adminSession.csrf)}<p>Archiving is usually better — it hides the product but keeps inquiry history intact.</p><button class="a-btn a-btn-danger">Delete permanently</button></form></details>` : ''}` });
}

function readProduct(body) {
  const errors = [];
  const name = str(body.name, 140), sku = str(body.sku, 40).toUpperCase();
  if (!name) errors.push('Name is required.');
  if (!/^[A-Z0-9-]{3,40}$/.test(sku)) errors.push('SKU must be 3–40 letters, numbers or dashes.');
  const cat = db().prepare('SELECT * FROM categories WHERE id = ?').get(int(body.category_id));
  if (!cat) errors.push('Choose a category.');
  let render;
  try { const r = JSON.parse(String(body.render || '{}')); const n = normalizeConfig(r); render = { ...r, type: n.type }; } catch { errors.push('Illustration settings must be valid JSON.'); }
  const specs = {};
  for (const line of str(body.specs, 3000).split('\n')) { const i = line.indexOf(':'); if (i > 0) specs[line.slice(0, i).trim().slice(0, 60)] = line.slice(i + 1).trim().slice(0, 200); }
  const studio = Object.hasOwn(PRODUCTS, body.studio_type) ? body.studio_type : null;
  return { errors, data: {
    name, sku, slug: slugify(name), category_id: cat?.id, department_id: cat?.department_id, status: ['draft', 'active', 'archived'].includes(body.status) ? body.status : 'draft',
    style: str(body.style, 80) || null, material: str(body.material, 120) || null, construction: str(body.construction, 160) || null, pattern: str(body.pattern, 60) || null,
    description: str(body.description, 4000), colours: JSON.stringify(list(body.colours)), sizes: JSON.stringify(list(body.sizes)), specs: JSON.stringify(specs),
    customizable: body.customizable === '1' ? 1 : 0, studio_type: studio, customization_methods: JSON.stringify(list(body.customization_methods)),
    industries: JSON.stringify(list(body.industries).filter(k => /^[a-z]+$/.test(k))), moq: int(body.moq), featured: body.featured === '1' ? 1 : 0, is_sample: body.is_sample === '1' ? 1 : 0,
    render: JSON.stringify(render || {}), supplier_id: int(body.supplier_id), supplier_ref: str(body.supplier_ref, 120) || null,
  } };
}
adminRouter.get('/products/new', requirePerm('products.manage'), (req, res) => send(res, productForm(req, { status: 'draft', customizable: 0 })));
adminRouter.post('/products', requirePerm('products.manage'), (req, res) => {
  const { errors, data } = readProduct(req.body);
  if (!can(req.admin, 'suppliers.view')) { data.supplier_id = null; data.supplier_ref = null; }
  if (!errors.length) {
    if (db().prepare('SELECT 1 FROM products WHERE sku = ?').get(data.sku)) errors.push('That SKU is already used.');
    let slug = data.slug, n = 2; while (db().prepare('SELECT 1 FROM products WHERE slug = ?').get(slug)) slug = `${data.slug}-${n++}`; data.slug = slug;
  }
  if (errors.length) return send(res, productForm(req, { ...data, ...req.body }, errors), 422);
  const cols = Object.keys(data);
  const id = db().prepare(`INSERT INTO products (${cols.join(',')}) VALUES (${cols.map(c => '@' + c).join(',')})`).run(data).lastInsertRowid;
  audit(req.admin.id, 'product_created', 'product', id, { sku: data.sku }, req.ipHash); invalidateNav();
  redirectFlash(res, `/products/${id}`, 'Product created.');
});
adminRouter.get('/products/:id', requirePerm('products.manage'), (req, res, next) => {
  const p = db().prepare('SELECT * FROM products WHERE id = ?').get(int(req.params.id)); if (!p) return next();
  send(res, productForm(req, hydrate(p)));
});
adminRouter.post('/products/:id', requirePerm('products.manage'), (req, res, next) => {
  const id = int(req.params.id); const old = db().prepare('SELECT * FROM products WHERE id = ?').get(id); if (!old) return next();
  const { errors, data } = readProduct(req.body);
  if (!can(req.admin, 'suppliers.view')) { data.supplier_id = old.supplier_id; data.supplier_ref = old.supplier_ref; }
  if (db().prepare('SELECT 1 FROM products WHERE sku = ? AND id != ?').get(data.sku, id)) errors.push('That SKU is already used.');
  if (errors.length) return send(res, productForm(req, { ...old, ...data, id }, errors), 422);
  data.slug = old.name === data.name ? old.slug : (() => { let s = data.slug, n = 2; while (db().prepare('SELECT 1 FROM products WHERE slug = ? AND id != ?').get(s, id)) s = `${data.slug}-${n++}`; return s; })();
  db().prepare(`UPDATE products SET ${Object.keys(data).map(c => `${c}=@${c}`).join(',')}, updated_at=datetime('now') WHERE id=@id`).run({ ...data, id });
  audit(req.admin.id, 'product_updated', 'product', id, { sku: data.sku }, req.ipHash); invalidateNav();
  redirectFlash(res, `/products/${id}`, 'Product saved.');
});
adminRouter.post('/products/:id/delete', requirePerm('products.manage'), (req, res) => {
  const id = int(req.params.id); const imgs = db().prepare('SELECT file FROM product_images WHERE product_id = ?').all(id);
  db().prepare('DELETE FROM products WHERE id = ?').run(id);
  for (const i of imgs) for (const f of [i.file, i.file.replace(/\.webp$/, '-640.webp')]) fs.rmSync(resolveStored('products/' + f), { force: true });
  audit(req.admin.id, 'product_deleted', 'product', id, null, req.ipHash); invalidateNav();
  redirectFlash(res, '/products', 'Product deleted.');
});
adminRouter.post('/products/:id/images', requirePerm('products.manage'), imgUpload.array('images', 8), (req, res, next) => adminCsrf(req, res, next), async (req, res, next) => {
  try {
    const id = int(req.params.id); if (!db().prepare('SELECT 1 FROM products WHERE id = ?').get(id)) return next();
    for (const f of req.files || []) {
      const r = await processProductImage(f.buffer);
      db().prepare('INSERT INTO product_images (product_id, file, alt, width, height, sort) VALUES (?,?,?,?,?,(SELECT coalesce(max(sort),0)+1 FROM product_images WHERE product_id = ?))').run(id, r.file, str(req.body.alt, 160) || null, r.width, r.height, id);
    }
    audit(req.admin.id, 'product_images_added', 'product', id, { count: req.files?.length || 0 }, req.ipHash);
    redirectFlash(res, `/products/${id}`, 'Images uploaded.');
  } catch (e) { if (e instanceof UploadError) return redirectFlash(res, `/products/${int(req.params.id)}`, e.message, 'err'); next(e); }
});
adminRouter.post('/products/:id/images/:img/delete', requirePerm('products.manage'), (req, res) => {
  const i = db().prepare('SELECT * FROM product_images WHERE id = ? AND product_id = ?').get(int(req.params.img), int(req.params.id));
  if (i) { db().prepare('DELETE FROM product_images WHERE id = ?').run(i.id); for (const f of [i.file, i.file.replace(/\.webp$/, '-640.webp')]) fs.rmSync(resolveStored('products/' + f), { force: true }); }
  redirectFlash(res, `/products/${int(req.params.id)}`, 'Image removed.');
});
adminRouter.post('/products/:id/variants', requirePerm('products.manage'), (req, res) => {
  try { db().prepare('INSERT INTO product_variants (product_id, sku, name, colour, size) VALUES (?,?,?,?,?)').run(int(req.params.id), str(req.body.sku, 40).toUpperCase(), str(req.body.name, 80), str(req.body.colour, 60), str(req.body.size, 30)); }
  catch { return redirectFlash(res, `/products/${int(req.params.id)}`, 'Variant SKU must be unique.', 'err'); }
  redirectFlash(res, `/products/${int(req.params.id)}`, 'Variant added.');
});
adminRouter.post('/products/:id/variants/:v/delete', requirePerm('products.manage'), (req, res) => {
  db().prepare('DELETE FROM product_variants WHERE id = ? AND product_id = ?').run(int(req.params.v), int(req.params.id));
  redirectFlash(res, `/products/${int(req.params.id)}`, 'Variant removed.');
});
adminRouter.post('/products/:id/prices', requirePerm('suppliers.manage'), (req, res) => {
  const cost = money(req.body.unit_cost); if (cost == null) return redirectFlash(res, `/products/${int(req.params.id)}`, 'Enter a valid cost.', 'err');
  db().prepare('INSERT INTO supplier_prices (supplier_id, product_id, unit_cost, currency, moq, lead_time_days, notes) VALUES (?,?,?,?,?,?,?)').run(int(req.body.supplier_id), int(req.params.id), cost, /^[A-Z]{3}$/.test(req.body.currency) ? req.body.currency : 'USD', int(req.body.moq), int(req.body.lead), str(req.body.notes, 200));
  audit(req.admin.id, 'supplier_price_added', 'product', req.params.id, null, req.ipHash);
  redirectFlash(res, `/products/${int(req.params.id)}`, 'Supplier price added.');
});

adminRouter.get('/categories', requirePerm('categories.manage'), (req, res) => {
  const d = db(); const depts = d.prepare('SELECT * FROM departments ORDER BY sort').all();
  send(res, page(req, { title: 'Categories', active: 'categories', body: html`<h1>Departments &amp; categories</h1>${depts.map(dep => html`<section class="a-card"><h2>${dep.name}</h2>
${table(['Category', 'Slug', 'Products', ''], d.prepare('SELECT c.*, (SELECT COUNT(*) FROM products WHERE category_id = c.id) n FROM categories c WHERE department_id = ? ORDER BY sort').all(dep.id).map(c => html`<tr><td><form method="post" action="${A(`/categories/${c.id}`)}" class="a-form-inline">${csrfField(req.adminSession.csrf)}<input name="name" value="${c.name}" maxlength="80" required><input name="styles" value="${parseJson(c.styles, []).join(', ')}" maxlength="500" placeholder="Styles"><button class="a-btn a-btn-small">Save</button></form></td><td>${c.slug}</td><td>${c.n}</td><td>${c.n ? '' : html`<form method="post" action="${A(`/categories/${c.id}/delete`)}">${csrfField(req.adminSession.csrf)}<button class="a-link">Delete</button></form>`}</td></tr>`))}
<form method="post" action="${A('/categories')}" class="a-form-inline">${csrfField(req.adminSession.csrf)}<input type="hidden" name="department_id" value="${dep.id}"><input name="name" placeholder="New category name" required maxlength="80"><input name="styles" placeholder="Styles (comma-separated)" maxlength="500"><button class="a-btn a-btn-small">Add</button></form></section>`)}` }));
});
adminRouter.post('/categories', requirePerm('categories.manage'), (req, res) => {
  const name = str(req.body.name, 80); if (!name) return res.redirect(A('/categories'));
  try { db().prepare('INSERT INTO categories (department_id, slug, name, styles, sort) VALUES (?,?,?,?,99)').run(int(req.body.department_id), slugify(name), name, JSON.stringify(list(req.body.styles))); }
  catch { return redirectFlash(res, '/categories', 'A category with that name already exists.', 'err'); }
  audit(req.admin.id, 'category_created', 'category', null, { name }, req.ipHash); invalidateNav();
  redirectFlash(res, '/categories', 'Category added.');
});
adminRouter.post('/categories/:id', requirePerm('categories.manage'), (req, res) => {
  db().prepare('UPDATE categories SET name = ?, styles = ? WHERE id = ?').run(str(req.body.name, 80), JSON.stringify(list(req.body.styles)), int(req.params.id));
  audit(req.admin.id, 'category_updated', 'category', req.params.id, null, req.ipHash); invalidateNav();
  redirectFlash(res, '/categories', 'Category saved.');
});
adminRouter.post('/categories/:id/delete', requirePerm('categories.manage'), (req, res) => {
  const n = db().prepare('SELECT COUNT(*) n FROM products WHERE category_id = ?').get(int(req.params.id)).n;
  if (n) return redirectFlash(res, '/categories', 'Move or delete its products first.', 'err');
  db().prepare('DELETE FROM categories WHERE id = ?').run(int(req.params.id));
  audit(req.admin.id, 'category_deleted', 'category', req.params.id, null, req.ipHash); invalidateNav();
  redirectFlash(res, '/categories', 'Category deleted.');
});

adminRouter.get('/suppliers', requirePerm('suppliers.view'), (req, res) => {
  const rows = db().prepare('SELECT s.*, (SELECT COUNT(*) FROM products WHERE supplier_id = s.id) n FROM suppliers s ORDER BY name').all();
  const edit = can(req.admin, 'suppliers.manage');
  send(res, page(req, { title: 'Suppliers', active: 'suppliers', body: html`<h1>Suppliers <span class="badge">private</span></h1>
${table(['Supplier', 'Contact', 'Country', 'Capabilities', 'Products', 'Active'], rows.map(s => html`<tr><td>${edit ? html`<a href="${A(`/suppliers/${s.id}`)}">${s.name}</a>` : s.name}</td><td>${s.contact_name || ''}${s.email ? html`<br>${s.email}` : ''}${s.phone ? html`<br>${s.phone}` : ''}</td><td>${s.country || ''}</td><td>${s.capabilities || ''}</td><td>${s.n}</td><td>${s.active ? 'Yes' : 'No'}</td></tr>`))}
${edit ? supplierForm(req, {}) : ''}` }));
});
function supplierForm(req, s) {
  return html`<section class="a-card"><h2>${s.id ? 'Edit supplier' : 'Add supplier'}</h2><form method="post" action="${A(s.id ? `/suppliers/${s.id}` : '/suppliers')}" class="a-form a-grid">${csrfField(req.adminSession.csrf)}
<label>Name<input name="name" value="${s.name || ''}" required maxlength="120"></label><label>Contact name<input name="contact_name" value="${s.contact_name || ''}" maxlength="120"></label>
<label>Email<input name="email" type="email" value="${s.email || ''}" maxlength="254"></label><label>Phone<input name="phone" value="${s.phone || ''}" maxlength="40"></label>
<label>Country<input name="country" value="${s.country || ''}" maxlength="80"></label><label>Active<select name="active"><option value="1">Yes</option><option value="0" ${s.active === 0 ? raw('selected') : ''}>No</option></select></label>
<label class="wide">Capabilities (e.g. woven logos, embroidery, engraving)<input name="capabilities" value="${s.capabilities || ''}" maxlength="500"></label>
<label class="wide">Notes<textarea name="notes" rows="2" maxlength="2000">${s.notes || ''}</textarea></label><div class="wide"><button class="a-btn">Save supplier</button></div></form></section>`;
}
const readSupplier = (b) => [str(b.name, 120), str(b.contact_name, 120), str(b.email, 254), str(b.phone, 40), str(b.country, 80), str(b.capabilities, 500), str(b.notes, 2000), b.active === '0' ? 0 : 1];
adminRouter.post('/suppliers', requirePerm('suppliers.manage'), (req, res) => {
  const v = readSupplier(req.body); if (!v[0]) return redirectFlash(res, '/suppliers', 'Name is required.', 'err');
  const id = db().prepare('INSERT INTO suppliers (name, contact_name, email, phone, country, capabilities, notes, active) VALUES (?,?,?,?,?,?,?,?)').run(...v).lastInsertRowid;
  audit(req.admin.id, 'supplier_created', 'supplier', id, null, req.ipHash);
  redirectFlash(res, '/suppliers', 'Supplier added.');
});
adminRouter.get('/suppliers/:id', requirePerm('suppliers.manage'), (req, res, next) => {
  const s = db().prepare('SELECT * FROM suppliers WHERE id = ?').get(int(req.params.id)); if (!s) return next();
  send(res, page(req, { title: s.name, active: 'suppliers', body: html`<h1>${s.name}</h1>${supplierForm(req, s)}` }));
});
adminRouter.post('/suppliers/:id', requirePerm('suppliers.manage'), (req, res) => {
  const v = readSupplier(req.body); if (!v[0]) return redirectFlash(res, `/suppliers/${int(req.params.id)}`, 'Name is required.', 'err');
  db().prepare("UPDATE suppliers SET name=?, contact_name=?, email=?, phone=?, country=?, capabilities=?, notes=?, active=?, updated_at=datetime('now') WHERE id=?").run(...v, int(req.params.id));
  audit(req.admin.id, 'supplier_updated', 'supplier', req.params.id, null, req.ipHash);
  redirectFlash(res, '/suppliers', 'Supplier saved.');
});

adminRouter.get('/notifications', requirePerm('notifications.manage'), (req, res) => {
  const rows = db().prepare('SELECT n.*, i.reference FROM notifications n LEFT JOIN inquiries i ON i.id = n.inquiry_id ORDER BY n.id DESC LIMIT 200').all();
  send(res, page(req, { title: 'Notifications', active: 'notifications', body: html`<h1>Notification delivery</h1><p class="muted">Telegram ${telegramConfigured() ? 'is configured' : html`<strong>is not configured</strong>`}. Undelivered notifications retry automatically with increasing delays.</p>
${table(['Created', 'Inquiry', 'Kind', 'Status', 'Attempts', 'Last error', ''], rows.map(n => html`<tr><td>${fmtDate(n.created_at)}</td><td>${n.reference ? html`<a href="${A(`/inquiries/${n.inquiry_id}`)}">${n.reference}</a>` : '—'}</td><td>${n.kind}</td><td>${n.status}</td><td>${n.attempts}</td><td class="muted">${n.last_error || ''}</td><td>${n.status !== 'sent' ? html`<form method="post" action="${A(`/notifications/${n.id}/retry`)}">${csrfField(req.adminSession.csrf)}<button class="a-link">Retry now</button></form>` : ''}</td></tr>`))}` }));
});
adminRouter.post('/notifications/:id/retry', requirePerm('notifications.manage'), (req, res) => {
  retryNotification(int(req.params.id));
  audit(req.admin.id, 'notification_retry', 'notification', req.params.id, null, req.ipHash);
  const back = req.get('referer'); res.redirect(back && back.startsWith(config.publicUrl + config.adminPath) ? back : A('/notifications'));
});

adminRouter.get('/users', requirePerm('users.manage'), (req, res) => {
  const rows = db().prepare('SELECT * FROM admin_users ORDER BY id').all();
  send(res, page(req, { title: 'Users', active: 'users', body: html`<h1>Admin users</h1>
${table(['Name', 'Email', 'Role', 'MFA', 'Last sign-in', 'State', 'Actions'], rows.map(u => html`<tr><td>${u.name}</td><td>${u.email}</td><td>${u.id === req.admin.id ? ROLES[u.role].label : html`<form method="post" action="${A(`/users/${u.id}/role`)}" class="a-form-inline">${csrfField(req.adminSession.csrf)}<select name="role">${Object.entries(ROLES).map(([k, r]) => html`<option value="${k}" ${u.role === k ? raw('selected') : ''}>${r.label}</option>`)}</select><button class="a-link">Set</button></form>`}</td>
<td>${u.totp_enabled ? 'On' : 'Pending setup'}</td><td>${fmtDate(u.last_login_at)}</td><td>${u.disabled ? 'Disabled' : u.locked_until && new Date(u.locked_until + 'Z') > new Date() ? 'Locked' : 'Active'}</td>
<td>${u.id === req.admin.id ? html`<span class="muted">you</span>` : html`<form method="post" action="${A(`/users/${u.id}/action`)}" class="a-form-inline">${csrfField(req.adminSession.csrf)}<select name="action"><option value="unlock">Unlock</option><option value="reset">Reset password + MFA</option><option value="${u.disabled ? 'enable' : 'disable'}">${u.disabled ? 'Enable' : 'Disable'}</option><option value="signout">Sign out everywhere</option></select><button class="a-link">Apply</button></form>`}</td></tr>`))}
<section class="a-card"><h2>Add user</h2><form method="post" action="${A('/users')}" class="a-form a-grid">${csrfField(req.adminSession.csrf)}<label>Name<input name="name" required maxlength="80"></label><label>Email<input name="email" type="email" required maxlength="254"></label><label>Role<select name="role">${Object.entries(ROLES).map(([k, r]) => html`<option value="${k}" ${k === 'staff' ? raw('selected') : ''}>${r.label}</option>`)}</select></label><div class="wide"><button class="a-btn">Create user</button></div></form>
<p class="muted">A one-time temporary password is shown once. The user must change it and set up two-step verification at first sign-in. Roles: Staff — view and update inquiries; Manager — also products, suppliers, costs, quotations, exports; Administrator — also users and security logs.</p></section>` }));
});
const tempPassword = () => randomToken(9).replace(/(.{6})/g, '$1-').slice(0, 20) + 'Aa!';
adminRouter.post('/users', requirePerm('users.manage'), (req, res) => {
  const email = str(req.body.email, 254).toLowerCase(), name = str(req.body.name, 80), role = Object.hasOwn(ROLES, req.body.role) ? req.body.role : 'staff';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !name) return redirectFlash(res, '/users', 'Enter a name and a valid email.', 'err');
  if (db().prepare('SELECT 1 FROM admin_users WHERE email = ?').get(email)) return redirectFlash(res, '/users', 'A user with that email exists.', 'err');
  const pw = tempPassword();
  const id = db().prepare('INSERT INTO admin_users (email, name, role, password_hash, must_change_password) VALUES (?,?,?,?,1)').run(email, name, role, hashPassword(pw)).lastInsertRowid;
  audit(req.admin.id, 'user_created', 'admin_user', id, { email, role }, req.ipHash);
  securityEvent('user_created', 'notice', { userId: req.admin.id, ip: req.ipHash, details: { email, role } });
  send(res, page(req, { title: 'User created', active: 'users', body: html`<h1>User created</h1><p>Give <strong>${name}</strong> this temporary password through a secure channel. It is shown only once.</p><p><code class="secret">${pw}</code></p><a class="a-btn" href="${A('/users')}">Done</a>` }));
});
adminRouter.post('/users/:id/role', requirePerm('users.manage'), (req, res) => {
  const id = int(req.params.id); if (id === req.admin.id || !Object.hasOwn(ROLES, req.body.role)) return redirectFlash(res, '/users', 'Not allowed.', 'err');
  db().prepare('UPDATE admin_users SET role = ? WHERE id = ?').run(req.body.role, id);
  destroyAllSessions(id);
  audit(req.admin.id, 'user_role_changed', 'admin_user', id, { role: req.body.role }, req.ipHash);
  securityEvent('permission_changed', 'notice', { userId: req.admin.id, ip: req.ipHash, details: { target: id, role: req.body.role } });
  redirectFlash(res, '/users', 'Role updated; the user was signed out.');
});
adminRouter.post('/users/:id/action', requirePerm('users.manage'), (req, res) => {
  const id = int(req.params.id); if (id === req.admin.id) return redirectFlash(res, '/users', 'Use your account page for your own account.', 'err');
  const u = db().prepare('SELECT * FROM admin_users WHERE id = ?').get(id); if (!u) return res.sendStatus(404);
  const a = req.body.action;
  if (a === 'unlock') db().prepare('UPDATE admin_users SET locked_until = NULL, failed_attempts = 0 WHERE id = ?').run(id);
  else if (a === 'disable') { db().prepare('UPDATE admin_users SET disabled = 1 WHERE id = ?').run(id); destroyAllSessions(id); }
  else if (a === 'enable') db().prepare('UPDATE admin_users SET disabled = 0 WHERE id = ?').run(id);
  else if (a === 'signout') destroyAllSessions(id);
  else if (a === 'reset') {
    const pw = tempPassword();
    db().prepare("UPDATE admin_users SET password_hash = ?, must_change_password = 1, totp_enabled = 0, totp_secret = NULL, recovery_codes = '[]', failed_attempts = 0, locked_until = NULL WHERE id = ?").run(hashPassword(pw), id);
    destroyAllSessions(id);
    audit(req.admin.id, 'user_reset', 'admin_user', id, null, req.ipHash);
    securityEvent('user_reset', 'high', { userId: req.admin.id, ip: req.ipHash, details: { target: u.email } });
    securityAlert(`Password and MFA reset for ${u.email} by ${req.admin.email}.`);
    return send(res, page(req, { title: 'Reset', active: 'users', body: html`<h1>Password reset</h1><p>Temporary password for ${u.name} (shown once):</p><p><code class="secret">${pw}</code></p><a class="a-btn" href="${A('/users')}">Done</a>` }));
  } else return res.status(400).send('Unknown action');
  audit(req.admin.id, `user_${a}`, 'admin_user', id, null, req.ipHash);
  securityEvent(`user_${a}`, 'notice', { userId: req.admin.id, ip: req.ipHash, details: { target: u.email } });
  redirectFlash(res, '/users', 'Done.');
});

adminRouter.get('/account', (req, res) => {
  const codes = parseJson(req.admin.recovery_codes, []).length;
  const sessions = db().prepare('SELECT created_at, last_seen, user_agent, id_hash = ? AS current FROM admin_sessions WHERE user_id = ? ORDER BY last_seen DESC').all(req.adminSession.id_hash, req.admin.id);
  send(res, page(req, { title: 'Account', active: 'account', body: html`<h1>Your account</h1><p>${req.admin.name} · ${req.admin.email} · ${ROLES[req.admin.role].label}</p>
<p><a class="a-btn a-btn-ghost" href="${A('/password')}">Change password</a></p>
<section class="a-card"><h2>Recovery codes</h2><p>${codes} unused recovery codes.</p><form method="post" action="${A('/account/recovery-codes')}">${csrfField(req.adminSession.csrf)}<label>Current password<input type="password" name="password" required autocomplete="current-password"></label><button class="a-btn a-btn-ghost">Generate new codes (old ones stop working)</button></form></section>
<section class="a-card"><h2>Active sessions</h2>${table(['Started', 'Last activity', 'Device', ''], sessions.map(s => html`<tr><td>${new Date(s.created_at).toISOString().slice(0, 16)}</td><td>${new Date(s.last_seen).toISOString().slice(0, 16)}</td><td class="muted">${s.user_agent}</td><td>${s.current ? 'this session' : ''}</td></tr>`))}
<form method="post" action="${A('/account/signout-others')}">${csrfField(req.adminSession.csrf)}<button class="a-btn a-btn-ghost">Sign out all other sessions</button></form></section>` }));
});
adminRouter.post('/account/recovery-codes', limits.login, (req, res) => {
  if (!verifyPassword(String(req.body.password || ''), req.admin.password_hash)) return redirectFlash(res, '/account', 'Password incorrect.', 'err');
  const codes = newRecoveryCodes();
  db().prepare('UPDATE admin_users SET recovery_codes = ? WHERE id = ?').run(JSON.stringify(codes.map(c => sha256(c))), req.admin.id);
  audit(req.admin.id, 'recovery_codes_regenerated', 'admin_user', req.admin.id, null, req.ipHash);
  send(res, page(req, { title: 'Recovery codes', active: 'account', body: html`<h1>New recovery codes</h1><p>Store these safely. They will not be shown again.</p><ul class="codes">${codes.map(c => html`<li><code>${c}</code></li>`)}</ul><a class="a-btn" href="${A('/account')}">Done</a>` }));
});
adminRouter.post('/account/signout-others', (req, res) => { destroyAllSessions(req.admin.id, req.adminSession.id_hash); audit(req.admin.id, 'signout_others', 'admin_user', req.admin.id, null, req.ipHash); redirectFlash(res, '/account', 'Other sessions signed out.'); });

adminRouter.get('/security', requirePerm('security.view'), (req, res) => {
  const ev = db().prepare('SELECT e.*, u.email FROM security_events e LEFT JOIN admin_users u ON u.id = e.user_id ORDER BY e.id DESC LIMIT 300').all();
  const au = db().prepare('SELECT a.*, u.email FROM audit_log a LEFT JOIN admin_users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 300').all();
  const summary = db().prepare("SELECT type, COUNT(*) n FROM security_events WHERE created_at >= datetime('now','-1 day') GROUP BY type ORDER BY n DESC").all();
  send(res, page(req, { title: 'Security log', active: 'security', body: html`<h1>Security &amp; audit log</h1>
<h2>Last 24 hours</h2><div class="kpis">${summary.map(s => html`<div class="kpi"><span>${s.n}</span>${s.type}</div>`)}</div>
<h2>Security events</h2>${table(['Time', 'Event', 'Severity', 'User', 'Network (hashed)', 'Details'], ev.map(e => html`<tr><td>${fmtDate(e.created_at)}</td><td>${e.type}</td><td>${e.severity}</td><td>${e.email || '—'}</td><td class="mono">${e.ip_hash || ''}</td><td class="muted mono">${e.details || ''}</td></tr>`))}
<h2>Administrative actions</h2>${table(['Time', 'User', 'Action', 'Entity', 'Details'], au.map(a => html`<tr><td>${fmtDate(a.created_at)}</td><td>${a.email || '—'}</td><td>${a.action}</td><td>${a.entity || ''} ${a.entity_id || ''}</td><td class="muted mono">${a.details || ''}</td></tr>`))}` }));
});
