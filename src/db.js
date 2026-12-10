import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { config } from './config.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  tagline TEXT, description TEXT, sort INTEGER DEFAULT 0, in_nav INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY, department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
  slug TEXT NOT NULL, name TEXT NOT NULL, description TEXT, styles TEXT DEFAULT '[]', sort INTEGER DEFAULT 0,
  UNIQUE(department_id, slug)
);
CREATE TABLE IF NOT EXISTS suppliers (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, contact_name TEXT, email TEXT, phone TEXT, country TEXT,
  capabilities TEXT, notes TEXT, active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, sku TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  department_id INTEGER NOT NULL REFERENCES departments(id), category_id INTEGER REFERENCES categories(id),
  style TEXT, description TEXT, material TEXT, construction TEXT, pattern TEXT,
  colours TEXT DEFAULT '[]', sizes TEXT DEFAULT '[]', specs TEXT DEFAULT '{}',
  customizable INTEGER DEFAULT 0, customization_methods TEXT DEFAULT '[]', studio_type TEXT,
  render TEXT DEFAULT '{}', industries TEXT DEFAULT '[]', tags TEXT DEFAULT '[]',
  supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL, supplier_ref TEXT, moq INTEGER,
  availability TEXT DEFAULT 'on_request', status TEXT DEFAULT 'draft' CHECK (status IN ('draft','active','archived')),
  is_sample INTEGER DEFAULT 0, featured INTEGER DEFAULT 0, sort INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_products_dept ON products(department_id, status);
CREATE INDEX IF NOT EXISTS idx_products_cat ON products(category_id, status);
CREATE TABLE IF NOT EXISTS product_images (
  id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  file TEXT NOT NULL, alt TEXT, width INTEGER, height INTEGER, sort INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS product_variants (
  id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT UNIQUE, name TEXT, colour TEXT, size TEXT, attrs TEXT DEFAULT '{}', status TEXT DEFAULT 'active'
);
CREATE TABLE IF NOT EXISTS supplier_prices (
  id INTEGER PRIMARY KEY, supplier_id INTEGER NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE, variant_id INTEGER REFERENCES product_variants(id) ON DELETE CASCADE,
  unit_cost REAL NOT NULL, currency TEXT DEFAULT 'USD', moq INTEGER, lead_time_days INTEGER, notes TEXT,
  valid_from TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, first_name TEXT, last_name TEXT, phone TEXT,
  company TEXT, country TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS inquiries (
  id INTEGER PRIMARY KEY, reference TEXT UNIQUE NOT NULL, kind TEXT NOT NULL,
  customer_id INTEGER REFERENCES customers(id), status TEXT NOT NULL DEFAULT 'new',
  first_name TEXT NOT NULL, last_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL,
  company TEXT, country TEXT, destination TEXT, notes TEXT, customer_type TEXT,
  idempotency_key TEXT UNIQUE, content_hash TEXT, ip_hash TEXT, assigned_to INTEGER,
  created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status, created_at);
CREATE INDEX IF NOT EXISTS idx_inquiries_hash ON inquiries(content_hash, created_at);
CREATE TABLE IF NOT EXISTS inquiry_items (
  id INTEGER PRIMARY KEY, inquiry_id INTEGER NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL, product_name TEXT NOT NULL, studio_type TEXT,
  quantity INTEGER NOT NULL, size TEXT, colour TEXT, customized INTEGER DEFAULT 0, config TEXT, summary TEXT,
  notes TEXT, upload_id INTEGER REFERENCES uploads(id) ON DELETE SET NULL, preview_file TEXT
);
CREATE TABLE IF NOT EXISTS uploads (
  id INTEGER PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL, visitor_hash TEXT NOT NULL,
  original_name TEXT, kind TEXT NOT NULL, mime TEXT NOT NULL, bytes INTEGER, width INTEGER, height INTEGER,
  has_alpha INTEGER, stored_file TEXT NOT NULL, preview_file TEXT, sha256 TEXT,
  inquiry_id INTEGER REFERENCES inquiries(id) ON DELETE SET NULL, created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_uploads_visitor ON uploads(visitor_hash, created_at);
CREATE TABLE IF NOT EXISTS inquiry_notes (
  id INTEGER PRIMARY KEY, inquiry_id INTEGER NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  user_id INTEGER, note TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS quotations (
  id INTEGER PRIMARY KEY, number TEXT UNIQUE NOT NULL, inquiry_id INTEGER NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'draft', currency TEXT DEFAULT 'USD', valid_until TEXT, terms TEXT, notes TEXT,
  created_by INTEGER, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS quotation_items (
  id INTEGER PRIMARY KEY, quotation_id INTEGER NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  inquiry_item_id INTEGER, description TEXT NOT NULL, quantity INTEGER NOT NULL, unit_price REAL NOT NULL,
  supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL, unit_cost REAL, sort INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY, number TEXT UNIQUE NOT NULL, quotation_id INTEGER REFERENCES quotations(id),
  inquiry_id INTEGER REFERENCES inquiries(id), status TEXT DEFAULT 'confirmed', notes TEXT,
  created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY, inquiry_id INTEGER REFERENCES inquiries(id) ON DELETE CASCADE, channel TEXT NOT NULL,
  kind TEXT DEFAULT 'inquiry', payload TEXT, status TEXT DEFAULT 'pending', attempts INTEGER DEFAULT 0,
  next_attempt_at TEXT DEFAULT (datetime('now')), last_error TEXT, sent_at TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_notifications_due ON notifications(status, next_attempt_at);
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','manager','staff')), password_hash TEXT NOT NULL,
  totp_secret TEXT, totp_enabled INTEGER DEFAULT 0, totp_last_step INTEGER DEFAULT 0, recovery_codes TEXT DEFAULT '[]',
  failed_attempts INTEGER DEFAULT 0, locked_until TEXT, must_change_password INTEGER DEFAULT 1, disabled INTEGER DEFAULT 0,
  password_changed_at TEXT DEFAULT (datetime('now')), last_login_at TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  id_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL, stage TEXT NOT NULL DEFAULT 'password', ip_hash TEXT, user_agent TEXT,
  created_at INTEGER NOT NULL, last_seen INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY, user_id INTEGER, action TEXT NOT NULL, entity TEXT, entity_id TEXT,
  details TEXT, ip_hash TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS security_events (
  id INTEGER PRIMARY KEY, type TEXT NOT NULL, severity TEXT NOT NULL DEFAULT 'info', user_id INTEGER,
  ip_hash TEXT, details TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_security_events ON security_events(type, created_at);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
`;

let db;
export function openDb(file = config.dbFile) {
  if (db) return db;
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  db = new Database(file);
  try { fs.chmodSync(file, 0o600); } catch {  }
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  db.pragma('secure_delete = ON');
  db.exec(SCHEMA);
  return db;
}
export function getDb() { return db || openDb(); }
export function closeDb() { if (db) { db.close(); db = undefined; } }

export const parseJson = (v, d) => { try { return v ? JSON.parse(v) : d; } catch { return d; } };

export function audit(userId, action, entity, entityId, details, ip) {
  getDb().prepare('INSERT INTO audit_log (user_id, action, entity, entity_id, details, ip_hash) VALUES (?,?,?,?,?,?)')
    .run(userId ?? null, action, entity ?? null, entityId == null ? null : String(entityId), details ? JSON.stringify(details) : null, ip ?? null);
}
export function securityEvent(type, severity, { userId = null, ip = null, details = null } = {}) {
  getDb().prepare('INSERT INTO security_events (type, severity, user_id, ip_hash, details) VALUES (?,?,?,?,?)')
    .run(type, severity, userId, ip, details ? JSON.stringify(details) : null);
}
