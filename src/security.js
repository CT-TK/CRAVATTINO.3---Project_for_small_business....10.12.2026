import crypto from 'node:crypto';
import { config } from './config.js';

const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export function verifyPassword(password, stored) {
  try {
    const [alg, N, r, p, saltB64, hashB64] = String(stored).split('$');
    if (alg !== 'scrypt') return false;
    const expected = Buffer.from(hashB64, 'base64');
    const actual = crypto.scryptSync(password, Buffer.from(saltB64, 'base64'), expected.length, { N: +N, r: +r, p: +p, maxmem: SCRYPT.maxmem });
    return crypto.timingSafeEqual(actual, expected);
  } catch { return false; }
}

const DUMMY = hashPassword(crypto.randomBytes(12).toString('hex'));
export function dummyVerify() { verifyPassword('x', DUMMY); }

const COMMON = new Set(['password', 'password1', 'password123', '123456789012', 'qwertyuiop12', 'cravattino123', 'cravattino2026', 'administrator', 'letmein12345', 'welcome12345']);
export function passwordProblems(pw, { email = '', name = '' } = {}) {
  const p = [];
  if (typeof pw !== 'string' || pw.length < 12) p.push('Use at least 12 characters.');
  if (pw && pw.length > 200) p.push('Use at most 200 characters.');
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter(r => r.test(pw || '')).length;
  if (classes < 3) p.push('Mix at least three of: lowercase, uppercase, numbers, symbols.');
  const low = (pw || '').toLowerCase();
  if (COMMON.has(low)) p.push('This password is too common.');
  const local = email.split('@')[0].toLowerCase();
  if (local.length >= 4 && low.includes(local)) p.push('Do not include your email name in the password.');
  if (name && name.length >= 4 && low.includes(name.toLowerCase())) p.push('Do not include your name in the password.');
  return p;
}

export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');
export const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
export const hmac = (v) => crypto.createHmac('sha256', config.sessionSecret).update(v).digest('hex');
export const ipHash = (ip) => hmac('ip:' + (ip || '')).slice(0, 24);

export function safeEqual(a, b) {
  const A = Buffer.from(String(a)), B = Buffer.from(String(b));
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}

export function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', config.dataKey, iv);
  const enc = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return `v1.${iv.toString('base64')}.${c.getAuthTag().toString('base64')}.${enc.toString('base64')}`;
}
export function decrypt(blob) {
  const [v, iv, tag, data] = String(blob).split('.');
  if (v !== 'v1') throw new Error('Unknown ciphertext version');
  const d = crypto.createDecipheriv('aes-256-gcm', config.dataKey, Buffer.from(iv, 'base64'));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([d.update(Buffer.from(data, 'base64')), d.final()]).toString('utf8');
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Encode(buf) {
  let bits = 0, value = 0, out = '';
  for (const byte of buf) { value = (value << 8) | byte; bits += 8; while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
export function base32Decode(str) {
  const clean = String(str).toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0, value = 0; const out = [];
  for (const ch of clean) { value = (value << 5) | B32.indexOf(ch); bits += 5; if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
}
export const newTotpSecret = () => base32Encode(crypto.randomBytes(20));
export function totpAt(secret, counter) {
  const buf = Buffer.alloc(8); buf.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac('sha1', base32Decode(secret)).update(buf).digest();
  const off = h[h.length - 1] & 15;
  const code = ((h.readUInt32BE(off) & 0x7fffffff) % 1_000_000).toString();
  return code.padStart(6, '0');
}
export function verifyTotp(secret, code, lastStep = 0, now = Date.now()) {
  if (!/^\d{6}$/.test(String(code || ''))) return null;
  const step = Math.floor(now / 30000);
  for (const s of [step - 1, step, step + 1]) {
    if (s <= lastStep) continue;
    if (safeEqual(totpAt(secret, s), code)) return s;
  }
  return null;
}
export function otpauthUri(secret, account) {
  const label = encodeURIComponent(`Cravattino:${account}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=Cravattino&algorithm=SHA1&digits=6&period=30`;
}
export function newRecoveryCodes(n = 10) {
  return Array.from({ length: n }, () => {
    const s = crypto.randomBytes(6).toString('hex').toUpperCase();
    return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
  });
}
