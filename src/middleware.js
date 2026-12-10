import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { config } from './config.js';
import { hmac, randomToken, safeEqual, ipHash } from './security.js';
import { securityEvent } from './db.js';

export function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('='); if (i < 0) continue;
    const k = part.slice(0, i).trim(); const v = part.slice(i + 1).trim();
    if (k && !(k in out)) { try { out[k] = decodeURIComponent(v); } catch { out[k] = v; } }
  }
  return out;
}

export function cookieOpts(extra = {}) {
  return { httpOnly: true, secure: config.isProd, sameSite: 'lax', path: '/', ...extra };
}
export const COOKIE_PREFIX = config.isProd ? '__Host-' : '';

export function securityHeaders() {
  const turnstile = config.turnstile.siteKey ? ['https://challenges.cloudflare.com'] : [];
  return helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'", ...turnstile], styleSrc: ["'self'"], styleSrcAttr: ["'none'"],
        imgSrc: ["'self'", 'data:', 'blob:'], fontSrc: ["'self'"], connectSrc: ["'self'"], frameSrc: turnstile.length ? turnstile : ["'none'"],
        objectSrc: ["'none'"], baseUri: ["'none'"], formAction: ["'self'"], frameAncestors: ["'none'"], manifestSrc: ["'self'"],
        workerSrc: ["'none'"], ...(config.isProd ? { upgradeInsecureRequests: [] } : {}),
      },
    },
    strictTransportSecurity: config.isProd ? { maxAge: 63072000, includeSubDomains: true, preload: false } : false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'same-origin' },
    xFrameOptions: { action: 'deny' },
  });
}
export function permissionsPolicy(_req, res, next) {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=(), browsing-topics=()');
  next();
}

export function visitor(req, res, next) {
  const name = COOKIE_PREFIX + 'cv_vid';
  let vid = parseCookies(req)[name];
  if (!vid || !/^[a-f0-9]{64}$/.test(vid)) {
    vid = randomToken(32);
    res.cookie(name, vid, cookieOpts({ maxAge: 30 * 24 * 3600 * 1000 }));
  }
  req.visitorHash = hmac('visitor:' + vid);
  req.csrfToken = hmac('csrf:' + vid).slice(0, 40);
  req.ipHash = ipHash(req.ip);
  res.locals.csrf = req.csrfToken;
  next();
}

export function sameOrigin(req) {
  const allowed = new URL(config.publicUrl).origin;
  const origin = req.get('origin');
  if (origin) return origin === allowed;
  const ref = req.get('referer');
  if (ref) { try { return new URL(ref).origin === allowed; } catch { return false; } }
  return false;
}

export function publicCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const tok = req.get('x-csrf-token') || '';
  if (!sameOrigin(req) || !safeEqual(tok, req.csrfToken)) {
    securityEvent('csrf_rejected', 'warning', { ip: req.ipHash, details: { path: req.path } });
    return res.status(403).json({ error: 'This request could not be verified. Please refresh the page and try again.' });
  }
  next();
}

const limiterHandler = (type) => (req, res, _next, opts) => {
  securityEvent('rate_limited', 'warning', { ip: ipHash(req.ip), details: { type, path: req.path } });
  if (req.accepts(['json', 'html']) === 'json' || req.path.startsWith('/api/')) return res.status(opts.statusCode).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
  res.status(opts.statusCode).type('text').send('Too many requests. Please wait a few minutes and try again.');
};
const mk = (windowMin, limit, type) => rateLimit({ windowMs: windowMin * 60_000, limit, standardHeaders: 'draft-7', legacyHeaders: false, handler: limiterHandler(type) });
export const limits = {
  global: mk(5, 900, 'global'),
  uploads: mk(15, 25, 'uploads'),
  inquiries: mk(15, Number(process.env.RATE_LIMIT_INQUIRIES || 8), 'inquiries'),
  login: mk(15, Number(process.env.RATE_LIMIT_LOGIN || 12), 'login'),
  admin: mk(5, 600, 'admin'),
};

export function errorHandler(err, req, res, _next) {
  const isMulter = err.name === 'MulterError';
  const status = err.status || err.statusCode || (isMulter ? 400 : err.type === 'entity.too.large' ? 413 : 500);
  const exposed = err.expose || isMulter || status < 500;
  const message = isMulter ? (err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (maximum 10 MB).' : 'Upload rejected.') : exposed ? (err.message || 'Request error') : 'Something went wrong on our side. Please try again shortly.';
  const ref = randomToken(4);
  if (status >= 500) console.error(`[error ${ref}] ${req.method} ${req.path}:`, err.message);
  if (res.headersSent) return;
  const code = isMulter ? (err.code === 'LIMIT_FILE_SIZE' ? 413 : 400) : status;
  if (req.path.startsWith('/api/') || req.accepts(['html', 'json']) === 'json') return res.status(code).json({ error: message, errors: err.errors, ref: status >= 500 ? ref : undefined });
  res.status(code).type('html').send(`<!doctype html><meta charset="utf-8"><title>Error</title><link rel="stylesheet" href="/css/site.css"><main class="error-page"><h1>${code === 404 ? 'Page not found' : 'Something went wrong'}</h1><p>${String(message).replace(/[<>&"]/g, '')}</p><p><a class="btn" href="/">Return home</a></p></main>`);
}
