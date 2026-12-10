import fs from 'node:fs';
import { config } from './config.js';
import { getDb, parseJson, securityEvent } from './db.js';
import { escape } from './html.js';
import { resolveStored } from './uploads.js';

const MAX_ATTEMPTS = 12;
const STATUS_LABELS = { customization: 'Customization inquiry', quote: 'Quotation request', corporate: 'Corporate inquiry', general: 'General inquiry', product: 'Product inquiry' };

export const telegramConfigured = () => Boolean(config.telegram.token && config.telegram.chatId);

function redact(s) {
  let out = String(s || '');
  if (config.telegram.token) out = out.split(config.telegram.token).join('[token]');
  return out.slice(0, 500);
}

async function tg(method, body, isForm = false) {
  const url = `${config.telegram.apiBase}/bot${config.telegram.token}/${method}`;
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 30_000);
  try {
    const res = await fetch(url, isForm ? { method: 'POST', body, signal: ctrl.signal }
      : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      const err = new Error(`Telegram ${method} failed: ${res.status} ${data.description || ''}`);
      err.retryAfter = data.parameters?.retry_after; err.status = res.status;
      throw err;
    }
    return data.result;
  } finally { clearTimeout(t); }
}

export function enqueue(inquiryId, kind = 'inquiry', payload = {}) {
  return getDb().prepare('INSERT INTO notifications (inquiry_id, channel, kind, payload) VALUES (?,?,?,?)')
    .run(inquiryId, 'telegram', kind, JSON.stringify(payload)).lastInsertRowid;
}
export function securityAlert(text) {
  if (!config.telegram.securityChatId) return;
  enqueue(null, 'security', { text: String(text).slice(0, 1000) });
}

export function inquiryMessage(inq, items) {
  const L = (k, v) => v ? `<b>${escape(k)}:</b> ${escape(v)}\n` : '';
  let m = `🧾 <b>New ${escape(STATUS_LABELS[inq.kind] || 'inquiry')}</b>\n<b>Ref:</b> <code>${escape(inq.reference)}</code>\n\n`;
  m += L('First name', inq.first_name) + L('Surname', inq.last_name) + L('Phone', inq.phone) + L('Email', inq.email)
    + L('Company', inq.company) + L('Country', inq.country) + L('Delivery to', inq.destination) + L('Customer type', inq.customer_type);
  m += `\n<b>Items (${items.length}):</b>\n`;
  items.forEach((it, i) => {
    m += `\n<b>${i + 1}. ${escape(it.product_name)}</b> × ${escape(it.quantity)}\n`;
    if (it.size) m += `   Size: ${escape(it.size)}\n`;
    if (it.colour) m += `   Colour: ${escape(it.colour)}\n`;
    for (const [k, v] of parseJson(it.summary, [])) m += `   ${escape(k)}: ${escape(v)}\n`;
    if (it.notes) m += `   Notes: ${escape(it.notes)}\n`;
    if (it.upload_id) m += `   Artwork: attached below (file #${escape(it.upload_id)})\n`;
  });
  const att = getDb().prepare('SELECT COUNT(*) n FROM uploads WHERE inquiry_id = ? AND id NOT IN (SELECT upload_id FROM inquiry_items WHERE inquiry_id = ? AND upload_id IS NOT NULL)').get(inq.id, inq.id).n;
  if (att) m += `\n📎 ${att} attached file(s) follow below.\n`;
  if (inq.notes) m += `\n<b>Customer notes:</b>\n${escape(inq.notes)}\n`;
  m += `\n🔒 <a href="${escape(`${config.publicUrl}${config.adminPath}/inquiries/${inq.id}`)}">Open in admin</a> (login required)`;
  return m.length > 4000 ? m.slice(0, 3990) + '…' : m;
}

async function deliverInquiry(n, state) {
  const db = getDb();
  const inq = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(n.inquiry_id);
  if (!inq) return;
  const items = db.prepare('SELECT * FROM inquiry_items WHERE inquiry_id = ? ORDER BY id').all(inq.id);
  const chat = config.telegram.chatId;
  if (!state.messageSent) {
    await tg('sendMessage', { chat_id: chat, text: inquiryMessage(inq, items), parse_mode: 'HTML', link_preview_options: { is_disabled: true } });
    state.messageSent = true; save(n.id, state);
  }
  state.files ||= [];
  for (const [i, it] of items.entries()) {
    const label = `${inq.reference} · item ${i + 1}: ${it.product_name}`;
    if (it.preview_file && !state.files.includes(`p${it.id}`)) {
      const fd = new FormData();
      fd.append('chat_id', chat); fd.append('caption', `Preview — ${label}`.slice(0, 1000));
      fd.append('photo', new Blob([fs.readFileSync(resolveStored(it.preview_file))], { type: 'image/png' }), `preview-${inq.reference}-${i + 1}.png`);
      await tg('sendPhoto', fd, true);
      state.files.push(`p${it.id}`); save(n.id, state);
    }
    if (it.upload_id && !state.files.includes(`u${it.upload_id}`)) {
      const up = db.prepare('SELECT * FROM uploads WHERE id = ?').get(it.upload_id);
      if (up) {
        const ext = up.stored_file.split('.').pop();
        const fd = new FormData();
        fd.append('chat_id', chat); fd.append('caption', `Customer artwork — ${label}`.slice(0, 1000));
        fd.append('document', new Blob([fs.readFileSync(resolveStored(up.stored_file))], { type: 'application/octet-stream' }), `artwork-${inq.reference}-${i + 1}.${ext}`);
        await tg('sendDocument', fd, true);
      }
      state.files.push(`u${it.upload_id}`); save(n.id, state);
    }
  }
  const extra = db.prepare('SELECT * FROM uploads WHERE inquiry_id = ? AND id NOT IN (SELECT upload_id FROM inquiry_items WHERE inquiry_id = ? AND upload_id IS NOT NULL) ORDER BY id').all(inq.id, inq.id);
  for (const up of extra) {
    if (state.files.includes(`u${up.id}`)) continue;
    const fd = new FormData();
    fd.append('chat_id', chat); fd.append('caption', `Customer attachment — ${inq.reference}`);
    fd.append('document', new Blob([fs.readFileSync(resolveStored(up.stored_file))], { type: 'application/octet-stream' }), `attachment-${inq.reference}.${up.stored_file.split('.').pop()}`);
    await tg('sendDocument', fd, true);
    state.files.push(`u${up.id}`); save(n.id, state);
  }
}

function save(id, state) { getDb().prepare('UPDATE notifications SET payload = ? WHERE id = ?').run(JSON.stringify(state), id); }

let running = false;
export async function processQueue({ limit = 10 } = {}) {
  if (running) return 0;
  running = true;
  let done = 0;
  try {
    const db = getDb();
    const due = db.prepare("SELECT * FROM notifications WHERE status IN ('pending','retry') AND next_attempt_at <= datetime('now') ORDER BY id LIMIT ?").all(limit);
    for (const n of due) {
      if (!telegramConfigured()) {
        db.prepare("UPDATE notifications SET last_error = 'Telegram is not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID).', next_attempt_at = datetime('now','+5 minutes') WHERE id = ?").run(n.id);
        continue;
      }
      const state = parseJson(n.payload, {});
      try {
        if (n.kind === 'security') await tg('sendMessage', { chat_id: config.telegram.securityChatId, text: `⚠️ Cravattino security alert\n${state.text}` });
        else await deliverInquiry(n, state);
        db.prepare("UPDATE notifications SET status = 'sent', sent_at = datetime('now'), attempts = attempts + 1, last_error = NULL WHERE id = ?").run(n.id);
        done++;
      } catch (e) {
        const attempts = n.attempts + 1;
        const wait = e.retryAfter ? Number(e.retryAfter) : Math.min(30 * 2 ** attempts, 6 * 3600);
        const permanent = e.status === 400 || e.status === 401 || e.status === 403 || e.status === 404;
        const failed = attempts >= MAX_ATTEMPTS || (permanent && attempts >= 3);
        db.prepare(`UPDATE notifications SET status = ?, attempts = ?, last_error = ?, next_attempt_at = datetime('now', ?) WHERE id = ?`)
          .run(failed ? 'failed' : 'retry', attempts, redact(e.message), `+${Math.round(wait)} seconds`, n.id);
        if (failed) securityEvent('notification_failed', 'warning', { details: { notification: n.id, inquiry: n.inquiry_id, error: redact(e.message) } });
      }
    }
  } finally { running = false; }
  return done;
}

export function retryNotification(id) {
  getDb().prepare("UPDATE notifications SET status = 'retry', next_attempt_at = datetime('now') WHERE id = ? AND status != 'sent'").run(id);
}

let timer;
export function startWorker(intervalMs = 10_000) {
  if (timer) return;
  timer = setInterval(() => processQueue().catch(() => {}), intervalMs);
  timer.unref();
}
export function stopWorker() { clearInterval(timer); timer = undefined; }
