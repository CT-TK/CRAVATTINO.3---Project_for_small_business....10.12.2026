import { config } from './config.js';
import { getDb, securityEvent, audit } from './db.js';
import { randomToken, sha256, safeEqual, ipHash } from './security.js';
import { parseCookies, cookieOpts, COOKIE_PREFIX, sameOrigin } from './middleware.js';

export const SESSION_COOKIE = COOKIE_PREFIX + 'cv_adm';

const MANAGER = ['dashboard', 'inquiries.view', 'inquiries.update', 'inquiries.export', 'inquiries.delete', 'artwork.view', 'products.manage', 'categories.manage',
  'suppliers.view', 'suppliers.manage', 'costs.view', 'quotations.view', 'quotations.manage', 'orders.view', 'orders.manage', 'notifications.manage'];
export const ROLES = {
  admin: { label: 'Administrator', perms: new Set([...MANAGER, 'users.manage', 'audit.view', 'security.view']) },
  manager: { label: 'Manager', perms: new Set(MANAGER) },
  staff: { label: 'Staff', perms: new Set(['dashboard', 'inquiries.view', 'inquiries.update', 'artwork.view', 'quotations.view', 'orders.view']) },
};
export const can = (user, perm) => Boolean(user && ROLES[user.role]?.perms.has(perm));

export function createSession(res, userId, stage, req) {
  const token = randomToken(32);
  const now = Date.now();
  getDb().prepare('INSERT INTO admin_sessions (id_hash, user_id, csrf, stage, ip_hash, user_agent, created_at, last_seen) VALUES (?,?,?,?,?,?,?,?)')
    .run(sha256(token), userId, randomToken(24), stage, ipHash(req.ip), String(req.get('user-agent') || '').slice(0, 200), now, now);
  res.cookie(SESSION_COOKIE, token, cookieOpts({ sameSite: 'strict' }));
  return token;
}
export function destroySession(req, res) {
  const t = parseCookies(req)[SESSION_COOKIE];
  if (t) getDb().prepare('DELETE FROM admin_sessions WHERE id_hash = ?').run(sha256(t));
  res.clearCookie(SESSION_COOKIE, cookieOpts({ sameSite: 'strict' }));
}
export function rotateSession(req, res, stage) {
  const uid = req.adminSession.user_id;
  destroySession(req, res);
  createSession(res, uid, stage, req);
}
export function destroyAllSessions(userId, exceptHash = null) {
  getDb().prepare('DELETE FROM admin_sessions WHERE user_id = ? AND id_hash IS NOT ?').run(userId, exceptHash);
}

export function loadSession(req, res, next) {
  const t = parseCookies(req)[SESSION_COOKIE];
  req.adminSession = null; req.admin = null;
  if (t && /^[a-f0-9]{64}$/.test(t)) {
    const db = getDb();
    const s = db.prepare('SELECT * FROM admin_sessions WHERE id_hash = ?').get(sha256(t));
    const now = Date.now();
    if (s) {
      const expired = now - s.last_seen > config.admin.idleMinutes * 60_000 || now - s.created_at > config.admin.absoluteHours * 3600_000;
      const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(s.user_id);
      if (expired || !user || user.disabled) {
        db.prepare('DELETE FROM admin_sessions WHERE id_hash = ?').run(s.id_hash);
        res.clearCookie(SESSION_COOKIE, cookieOpts({ sameSite: 'strict' }));
        req.sessionExpired = expired;
      } else {
        if (now - s.last_seen > 30_000) db.prepare('UPDATE admin_sessions SET last_seen = ? WHERE id_hash = ?').run(now, s.id_hash);
        req.adminSession = s; req.admin = user;
      }
    }
  }
  next();
}

export function adminCsrf(req, res, next) {
  if (['GET', 'HEAD'].includes(req.method)) return next();
  if (req.is('multipart/form-data') && !req.csrfChecked) {
    if (/^\/products\/\d+\/images$/.test(req.path) && req.body === undefined) { req.csrfDeferred = true; return next(); }
    if (req.body === undefined) return res.status(415).type('text').send('Unsupported request.');
  }
  req.csrfChecked = true;
  const token = req.body?._csrf || req.get('x-csrf-token') || '';
  const expected = req.adminSession ? req.adminSession.csrf : req.csrfToken;
  if (!sameOrigin(req) || !safeEqual(token, expected)) {
    securityEvent('csrf_rejected', 'warning', { userId: req.admin?.id, ip: req.ipHash, details: { path: req.path, area: 'admin' } });
    return res.status(403).type('text').send('Request could not be verified. Go back, refresh the page and try again.');
  }
  next();
}

export function requireStage(stage) {
  return (req, res, next) => {
    if (!req.admin) return res.redirect(`${config.adminPath}/login${req.sessionExpired ? '?expired=1' : ''}`);
    if (req.adminSession.stage !== stage) return res.redirect(`${config.adminPath}${stageHome(req.adminSession.stage)}`);
    next();
  };
}
export const stageHome = (stage) => ({ mfa: '/mfa', mfa_setup: '/mfa/setup', change_password: '/password', full: '/' }[stage] || '/login');
export const requireAuth = requireStage('full');

export function requirePerm(perm) {
  return (req, res, next) => {
    if (can(req.admin, perm)) return next();
    securityEvent('access_denied', 'warning', { userId: req.admin?.id, ip: req.ipHash, details: { perm, path: req.path } });
    audit(req.admin?.id, 'access_denied', 'route', req.path, { perm }, req.ipHash);
    res.status(403).type('text').send('You do not have permission to access this page.');
  };
}
