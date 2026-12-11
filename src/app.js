import express from 'express';
import path from 'node:path';
import { config } from './config.js';
import { openDb, getDb, audit } from './db.js';
import { hashPassword } from './security.js';
import { seedCatalog } from './catalog.js';
import { securityHeaders, permissionsPolicy, visitor, limits, errorHandler } from './middleware.js';
import { publicRouter } from './routes/public.js';
import { apiRouter } from './routes/api.js';
import { adminRouter } from './routes/admin.js';

export function createApp() {
  openDb();
  seedCatalog({ withSamples: process.env.SEED_SAMPLES !== '0' });
  const email = String(process.env.INITIAL_ADMIN_EMAIL || '').trim().toLowerCase();
  const pw = String(process.env.INITIAL_ADMIN_PASSWORD || '');
  if (email && pw.length >= 12 && !getDb().prepare('SELECT 1 FROM admin_users LIMIT 1').get()) {
    const id = getDb().prepare("INSERT INTO admin_users (email, name, role, password_hash, must_change_password) VALUES (?, 'Owner', 'admin', ?, 1)").run(email, hashPassword(pw)).lastInsertRowid;
    audit(null, 'initial_admin_created', 'admin_user', id, { email });
  }
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.set('query parser', 'simple');
  app.use(securityHeaders(), permissionsPolicy);
  app.get('/healthz', (_req, res) => res.type('text').send('ok'));
  app.use(limits.global);

  const staticOpts = (maxAge) => ({ index: false, dotfiles: 'deny', redirect: false, maxAge, setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff') });
  app.use('/fonts', express.static(path.join(config.root, 'public/fonts'), { ...staticOpts('365d'), immutable: true }));
  app.use('/brand', express.static(path.join(config.root, 'public/brand'), staticOpts('30d')));
  app.use(express.static(path.join(config.root, 'public'), staticOpts(config.isProd ? '1h' : 0)));
  app.use('/media/products', express.static(path.join(config.storageDir, 'products'), { ...staticOpts('30d'), setHeaders: (res) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Content-Security-Policy', "default-src 'none'"); } }));

  app.use(express.json({ limit: '256kb', strict: true }));
  app.use(express.urlencoded({ extended: false, limit: '128kb', parameterLimit: 400 }));
  app.use(visitor);
  app.use('/api', apiRouter);
  app.use(config.adminPath, adminRouter);
  app.use(publicRouter);
  app.use((req, res) => res.status(404).type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found | Cravattino</title><link rel="stylesheet" href="/css/site.css"><main class="error-page"><img src="/brand/cravattino-logo-640.png" alt="Cravattino" width="240" height="72"><h1>Page not found</h1><p>The page you are looking for does not exist or has moved.</p><p><a class="btn" href="/">Return home</a> <a class="btn btn-ghost" href="/shop">Browse the collection</a></p></main></html>`));
  app.use(errorHandler);
  return app;
}
