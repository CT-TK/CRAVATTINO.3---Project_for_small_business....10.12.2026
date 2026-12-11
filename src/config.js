import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = process.env;
const isProd = env.NODE_ENV === 'production';

function secret(name, { minLength = 32 } = {}) {
  const v = env[name];
  if (v && v.length >= minLength) return v;
  if (isProd) throw new Error(`Missing or too-short secret ${name} (need ${minLength}+ chars). Refusing to start in production.`);
  return crypto.randomBytes(32).toString('hex');
}

function adminPath() {
  const p = env.ADMIN_PATH || '';
  if (/^\/[a-z0-9-]{12,64}$/.test(p)) return p;
  if (isProd) throw new Error('ADMIN_PATH must be set to an unguessable path like /manage-7f3k2c9x1q8w (12–64 chars, a–z 0–9 -).');
  return '/manage-dev-console';
}

export const config = {
  root,
  isProd,
  port: Number(env.PORT || 3000),
  host: env.HOST || '127.0.0.1',
  publicUrl: (env.PUBLIC_URL || 'http://localhost:3000').replace(/\/$/, ''),
  trustProxy: /^\d+$/.test(env.TRUST_PROXY || '') ? Number(env.TRUST_PROXY) : (env.TRUST_PROXY || (isProd ? 'loopback' : false)),
  dbFile: path.resolve(root, env.DB_FILE || 'storage/cravattino.db'),
  storageDir: path.resolve(root, env.STORAGE_DIR || 'storage/files'),
  sessionSecret: secret('SESSION_SECRET'),
  dataKey: (() => {
    const k = env.DATA_ENCRYPTION_KEY;
    if (k && /^[0-9a-f]{64}$/i.test(k)) return Buffer.from(k, 'hex');
    if (k && k.length >= 32) return crypto.createHash('sha256').update(k).digest();
    if (isProd) throw new Error('DATA_ENCRYPTION_KEY must be at least 32 characters.');
    return crypto.createHash('sha256').update('dev-only-' + crypto.randomBytes(16).toString('hex')).digest();
  })(),
  adminPath: adminPath(),
  telegram: {
    token: env.TELEGRAM_BOT_TOKEN || '',
    chatId: env.TELEGRAM_CHAT_ID || '',
    securityChatId: env.TELEGRAM_SECURITY_CHAT_ID || env.TELEGRAM_CHAT_ID || '',
    apiBase: env.TELEGRAM_API_BASE || 'https://api.telegram.org',
  },
  turnstile: { siteKey: env.TURNSTILE_SITE_KEY || '', secret: env.TURNSTILE_SECRET_KEY || '' },
  uploads: {
    maxBytes: Number(env.UPLOAD_MAX_BYTES || 10 * 1024 * 1024),
    maxPixels: 40_000_000, maxSide: 8000, previewSide: 1200,
    maxPerVisitorPerDay: Number(env.UPLOAD_DAILY_LIMIT || 40),
  },
  admin: {
    idleMinutes: Number(env.ADMIN_IDLE_MINUTES || 30),
    absoluteHours: Number(env.ADMIN_ABSOLUTE_HOURS || 10),
    maxFailedLogins: 5, lockMinutes: 15,
  },
  retentionDays: Number(env.INQUIRY_RETENTION_DAYS || 1095),
  business: {
    name: 'Cravattino',
    email: env.BUSINESS_EMAIL || '',
    phone: env.BUSINESS_PHONE || '',
    whatsapp: env.BUSINESS_WHATSAPP || '',
    address: env.BUSINESS_ADDRESS || 'Lebanon',
  },
};
