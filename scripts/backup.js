import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import Database from 'better-sqlite3';
import { config } from '../src/config.js';

const MAGIC = Buffer.from('CRVBK1');
function key() {
  const k = process.env.BACKUP_ENCRYPTION_KEY;
  if (!k || !/^[0-9a-f]{64}$/i.test(k)) { console.error('Set BACKUP_ENCRYPTION_KEY to 64 hex characters (openssl rand -hex 32).'); process.exit(1); }
  return Buffer.from(k, 'hex');
}
const backupDir = path.resolve(config.root, process.env.BACKUP_DIR || 'backups');

export async function backup() {
  fs.mkdirSync(backupDir, { recursive: true, mode: 0o700 });
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'cvbk-'));
  try {
    const src = new Database(config.dbFile, { readonly: true, fileMustExist: true });
    await src.backup(path.join(work, 'cravattino.db')); src.close();
    const files = [];
    if (fs.existsSync(config.storageDir)) { fs.cpSync(config.storageDir, path.join(work, 'files'), { recursive: true }); files.push('files'); }
    fs.writeFileSync(path.join(work, 'manifest.json'), JSON.stringify({ created: new Date().toISOString(), db: 'cravattino.db', files }));
    const tarFile = path.join(work, 'bundle.tar.gz');
    execFileSync('tar', ['-czf', tarFile, '-C', work, 'cravattino.db', 'manifest.json', ...files]);
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
    const enc = Buffer.concat([c.update(fs.readFileSync(tarFile)), c.final()]);
    const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16);
    const out = path.join(backupDir, `cravattino-${stamp}.tar.gz.enc`);
    fs.writeFileSync(out, Buffer.concat([MAGIC, iv, c.getAuthTag(), enc]), { mode: 0o600 });
    const keep = Number(process.env.BACKUP_KEEP || 30);
    const all = fs.readdirSync(backupDir).filter(f => f.endsWith('.tar.gz.enc')).sort().reverse();
    for (const f of all.slice(keep)) fs.rmSync(path.join(backupDir, f));
    console.log(`Backup written: ${out} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
    return out;
  } finally { fs.rmSync(work, { recursive: true, force: true }); }
}

export function restore(file, target) {
  const buf = fs.readFileSync(file);
  if (!buf.subarray(0, 6).equals(MAGIC)) throw new Error('Not a Cravattino backup file.');
  const iv = buf.subarray(6, 18), tag = buf.subarray(18, 34);
  const d = crypto.createDecipheriv('aes-256-gcm', key(), iv); d.setAuthTag(tag);
  const tar = Buffer.concat([d.update(buf.subarray(34)), d.final()]);
  fs.mkdirSync(target, { recursive: true, mode: 0o700 });
  const tarFile = path.join(target, '.restore.tar.gz');
  fs.writeFileSync(tarFile, tar, { mode: 0o600 });
  execFileSync('tar', ['-xzf', tarFile, '-C', target, '--no-same-owner']);
  fs.rmSync(tarFile);
  console.log(`Restored into ${target}. Point DB_FILE to ${path.join(target, 'cravattino.db')} and STORAGE_DIR to ${path.join(target, 'files')} (or move them into place) with the server stopped.`);
}

export async function restoreTest() {
  const file = await backup();
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'cvrestore-'));
  try {
    restore(file, target);
    const live = new Database(config.dbFile, { readonly: true });
    const copy = new Database(path.join(target, 'cravattino.db'), { readonly: true });
    const integrity = copy.pragma('integrity_check', { simple: true });
    if (integrity !== 'ok') throw new Error('Integrity check failed: ' + integrity);
    for (const t of ['products', 'inquiries', 'inquiry_items', 'uploads', 'admin_users', 'quotations']) {
      const a = live.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n, b = copy.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n;
      if (b < a) throw new Error(`Row count mismatch in ${t}: live ${a}, restored ${b}`);
      console.log(`  ${t}: ${b} rows ✔`);
    }
    for (const u of copy.prepare('SELECT stored_file, sha256, kind FROM uploads').all()) {
      const p = path.join(target, 'files', u.stored_file);
      if (!fs.existsSync(p)) throw new Error('Missing artwork file in backup: ' + u.stored_file);
    }
    live.close(); copy.close();
    const tampered = path.join(target, 'tampered.enc'); const b = fs.readFileSync(file); b[b.length - 5] ^= 1; fs.writeFileSync(tampered, b);
    let rejected = false; try { restore(tampered, path.join(target, 't')); } catch { rejected = true; }
    if (!rejected) throw new Error('Tampered backup was not rejected');
    console.log('Restore test PASSED: integrity ok, row counts match, artwork present, tampering detected.');
  } finally { fs.rmSync(target, { recursive: true, force: true }); }
}

const [cmd, a, b] = process.argv.slice(2);
if (cmd === 'backup') await backup();
else if (cmd === 'restore' && a && b) restore(a, path.resolve(b));
else if (cmd === 'test') await restoreTest();
else if (process.argv[1].endsWith('backup.js')) console.log('Usage: backup.js backup | restore <file> <targetDir> | test');
