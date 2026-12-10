import crypto from 'node:crypto';
import { openDb, getDb, audit } from '../src/db.js';
import { hashPassword } from '../src/security.js';
import { seedCatalog } from '../src/catalog.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => { if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]); return acc; }, []));
const email = String(args.email || '').toLowerCase().trim();
const name = String(args.name || '').trim();
const role = ['admin', 'manager', 'staff'].includes(args.role) ? args.role : 'admin';
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || (!args.reset && !name)) {
  console.error('Usage: node --env-file=.env scripts/create-admin.js --email you@example.com --name "Your Name" [--role admin] [--reset]');
  process.exit(1);
}
openDb(); seedCatalog();
const db = getDb();
const pw = crypto.randomBytes(12).toString('base64url') + 'a1!';
const existing = db.prepare('SELECT id FROM admin_users WHERE email = ?').get(email);
if (existing && !args.reset) { console.error('User exists. Use --reset to reset password and MFA.'); process.exit(1); }
if (existing) {
  db.prepare("UPDATE admin_users SET password_hash=?, must_change_password=1, totp_enabled=0, totp_secret=NULL, recovery_codes='[]', failed_attempts=0, locked_until=NULL, disabled=0 WHERE id=?").run(hashPassword(pw), existing.id);
  db.prepare('DELETE FROM admin_sessions WHERE user_id = ?').run(existing.id);
  audit(null, 'cli_user_reset', 'admin_user', existing.id, { email });
} else {
  const id = db.prepare('INSERT INTO admin_users (email, name, role, password_hash, must_change_password) VALUES (?,?,?,?,1)').run(email, name, role, hashPassword(pw)).lastInsertRowid;
  audit(null, 'cli_user_created', 'admin_user', id, { email, role });
}
console.log(`\n${existing ? 'Reset' : 'Created'} ${email}.\nTemporary password (shown once): ${pw}\nAt first sign-in you must set a new password and enable two-step verification.\n`);
