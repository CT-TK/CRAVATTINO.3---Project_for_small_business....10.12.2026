import fs from 'node:fs';
import { config } from './config.js';
import { getDb } from './db.js';
import { resolveStored } from './uploads.js';

export function runMaintenance() {
  const db = getDb();
  const out = {};
  const orphans = db.prepare("SELECT * FROM uploads WHERE inquiry_id IS NULL AND created_at < datetime('now','-7 days')").all();
  for (const u of orphans) {
    for (const f of [u.stored_file, u.preview_file]) if (f) fs.rmSync(resolveStored(f), { force: true });
    db.prepare('DELETE FROM uploads WHERE id = ?').run(u.id);
  }
  out.orphanUploads = orphans.length;
  const old = db.prepare(`SELECT id FROM inquiries WHERE created_at < datetime('now', ?) AND status IN ('completed','cancelled','new','under_review','quotation_sent','awaiting_customer')`).all(`-${config.retentionDays} days`);
  for (const { id } of old) {
    const files = [...db.prepare('SELECT stored_file f FROM uploads WHERE inquiry_id = ? UNION ALL SELECT preview_file FROM uploads WHERE inquiry_id = ? UNION ALL SELECT preview_file FROM inquiry_items WHERE inquiry_id = ?').all(id, id, id)].map(r => r.f).filter(Boolean);
    db.transaction(() => { db.prepare('DELETE FROM uploads WHERE inquiry_id = ?').run(id); db.prepare('DELETE FROM inquiries WHERE id = ? AND NOT EXISTS (SELECT 1 FROM orders WHERE inquiry_id = ?)').run(id, id); })();
    if (!db.prepare('SELECT 1 FROM inquiries WHERE id = ?').get(id)) for (const f of files) fs.rmSync(resolveStored(f), { force: true });
  }
  out.expiredInquiries = old.length;
  const cutoff = Date.now() - config.admin.absoluteHours * 3600_000;
  out.sessions = db.prepare('DELETE FROM admin_sessions WHERE created_at < ? OR last_seen < ?').run(cutoff, Date.now() - config.admin.idleMinutes * 60_000).changes;
  out.securityEvents = db.prepare("DELETE FROM security_events WHERE created_at < datetime('now','-400 days')").run().changes;
  db.pragma('optimize');
  return out;
}

let timer;
export function startMaintenance() {
  if (timer) return;
  const tick = () => { try { runMaintenance(); } catch (e) { console.error('[maintenance]', e.message); } };
  setTimeout(tick, 60_000).unref();
  timer = setInterval(tick, 6 * 3600_000); timer.unref();
}
