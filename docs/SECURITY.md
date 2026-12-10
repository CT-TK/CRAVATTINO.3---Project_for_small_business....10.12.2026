# Cravattino — Security Report

No website can be guaranteed unhackable. This document records what was built, what was tested, what was **not** tested, and the risks that remain.

## 1. Audit before implementation

There was no existing codebase, so the audit covered the design itself. Risks identified, and how they were addressed:

| Risk | Where | Treatment |
|---|---|---|
| Secret leakage (Telegram token, keys) | Notifications, config | Env-only secrets; server refuses to start in production without them; token never sent to browser; redacted from stored errors; tested |
| SQL injection | Catalogue search/filters, admin search | Every query uses bound parameters (better-sqlite3 prepared statements); only whitelisted `ORDER BY` values; tested with injection strings |
| XSS | All pages, admin, Telegram message | Auto-escaping templates (`html`` `), strict CSP (`script-src 'self'`, no inline scripts/styles), JSON embedded safely; Telegram HTML escaped; tested |
| CSRF | Public API, admin forms | Same-origin check + per-visitor token (API) / per-session token (admin); SameSite cookies; multipart CSRF re-checked after parsing; tested |
| SSRF | SVG uploads (external refs), Telegram base URL | SVG with any non-`#`/non-data reference rejected before rendering; Telegram base only from env |
| Malicious uploads | Studio & quote uploads | Magic-byte detection, re-encoding, SVG/PDF screening, size/pixel limits, random names, 0600 files outside web root, owner-bound tokens, optional ClamAV; tested |
| IDOR on artwork | Upload previews, inquiries | Upload tokens are 192-bit random, stored hashed, bound to the visitor cookie; admin artwork routes require auth + permission; tested |
| Admin compromise | Login | scrypt hashes, mandatory TOTP MFA, lockout, rate limit, session rotation, idle/absolute timeouts, RBAC; tested |
| Spam / abuse | Inquiry & upload endpoints | Rate limits, honeypot, signed form-timing token, per-visitor daily upload cap, optional Cloudflare Turnstile; tested |
| Data exposure via errors | Everywhere | Generic error pages with reference id; no stack traces; tested indirectly |
| Supplier/cost leakage | Admin | Costs and suppliers only for roles with `costs.view`/`suppliers.view`; customer quotation copy omits costs; tested |
| Spreadsheet formula injection | CSV export | Cells starting with `= + - @` are prefixed; tested |
| Lost notifications | Telegram outages | Inquiry saved first; DB outbox with exponential backoff; partial-progress tracking (no duplicate messages); admin retry; tested |

## 2. Architecture summary

```
Browser ──HTTPS──> Cloudflare (WAF, DDoS, bot protection) ──> Caddy (TLS, size limit) ──> Node/Express (127.0.0.1:3000)
                                                                                         ├── SQLite (0600, WAL, outside web root)
                                                                                         ├── storage/files (artwork, previews: 0600; product photos)
                                                                                         └── Outbox worker ──HTTPS──> Telegram Bot API
```
Defence in depth: network edge (Cloudflare/Caddy) → app headers & rate limits → validation → authorisation → least-privilege OS sandbox (systemd) → encrypted off-server backups.

## 3. Protections implemented

**Admin:** scrypt password hashing (N=2¹⁵), 12+ char policy with common-password checks; mandatory TOTP MFA (RFC 6238) with encrypted secrets (AES-256-GCM) and replay protection; 10 hashed one-time recovery codes; 5 failures → 15 min lock (password and MFA stage); timing-equalised failures for unknown accounts; server-side sessions (only a SHA-256 of the cookie stored), rotated after password and after MFA; 30 min idle / 10 h absolute expiry; all sessions revoked on password change, role change, disable, reset; RBAC (Administrator / Manager / Staff); unguessable `ADMIN_PATH` (in addition to auth, not instead); audit log of logins, views, exports, downloads, changes; Telegram alerts on lockout, recovery-code use and resets.

**HTTP:** CSP (no inline script/style, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`), HSTS (production), X-Content-Type-Options, X-Frame-Options DENY, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy, CORP same-origin; cookies HttpOnly, Secure, SameSite (Strict for admin), `__Host-` prefix in production; no CORS (same-origin only); body limits 256 KB JSON / 128 KB forms / 10 MB uploads; request timeouts; `x-powered-by` removed.

**Uploads:** type from file bytes only (PNG/JPEG/WebP/SVG/PDF); decode + re-encode rasters (strips metadata and appended payloads); 40 MP and 8000 px limits; SVG screened for scripts, events, entities/DOCTYPE, `<use>`, external hrefs, CSS imports — then rasterised for previews; originals downloaded by admins only as `application/octet-stream` attachments with `CSP: sandbox`; PDF screened for JavaScript/Launch/EmbeddedFile; optional ClamAV (`CLAMSCAN_BIN`, fails closed in production); orphan uploads deleted after 7 days.

**Data:** prepared statements everywhere; DB and artwork 0600 in a 0700 directory; MFA secrets encrypted; IPs stored only as keyed hashes; retention job (default 3 years); per-inquiry deletion for data-protection requests; logs never contain passwords, tokens or full customer records.

**Dependencies:** 7 runtime packages (express, helmet, better-sqlite3, multer, sharp, express-rate-limit, qrcode). Exact versions pinned in `package.json` + `package-lock.json`. `npm audit`: **0 vulnerabilities**; `npm outdated`: nothing outdated (11 Dec 2026). No third-party scripts, fonts are self-hosted, no CDNs.

## 4. Test results

`npm test` — 13 test groups, **all passing**, covering:
- Security headers & cookies; 404 handling
- Catalogue filters; SQL-injection-shaped and XSS-shaped search input
- Path traversal (encoded and plain) against media/storage/.env
- Upload CSRF (missing token, wrong origin, no origin)
- 10 malicious/invalid upload cases: EXE renamed .png, PHP renamed .png, HTML-as-SVG, SVG `<script>`, SVG `onload`, SVG `file://` href, SVG XXE, PDF with JavaScript, truncated PNG, 11 MB file
- Upload re-encoding strips appended PHP; another visitor cannot view/delete an upload (IDOR); stored files have no group/world permissions
- Inquiry validation, honeypot, forged/too-fast timing token, CSRF, invalid colour values discarded, idempotent double submit, cross-visitor artwork reuse blocked
- Telegram: failure → retry → delivered; token never stored in errors; customer text HTML-escaped; shared logo sent once
- Admin: all admin routes redirect when logged out; CSRF and Origin enforced; wrong password; MFA cannot be skipped; MFA enrolment; weak password rejected; forced change; hashing; TOTP replay refused; lockout holds even with correct password
- RBAC: staff blocked from users, suppliers, products, security log, export, notifications; staff never sees supplier names
- Status changes require CSRF; artwork download is a sandboxed attachment; quotation customer copy excludes costs/suppliers; CSV formula injection neutralised; export audited; idle session expiry
- Rate limiting returns 429

Also run: end-to-end browser journeys (desktop 1366 px and mobile 390 px) through studio → 3 customized products with logo → submit → Telegram mock received message + 3 previews + artwork; catalogue → quotation basket → corporate quote with attachment; admin MFA enrolment and password change in a real browser. `backup.js test`: integrity check OK, row counts match, artwork present, tampered archive rejected. Production boot: refuses to start without secrets; default admin path returns 404.

### Not tested (and why)
- **OWASP ZAP / external scanners**: this build environment cannot reach the internet or run ZAP. Run ZAP baseline against staging before launch (command below).
- **Cloudflare WAF / DDoS, DNS, TLS configuration**: depend on your hosting account.
- **Real Telegram delivery**: tested against a mock of the Bot API; needs your bot token to confirm end-to-end.
- **ClamAV**: integration written, not exercised (no scanner installed here).
- **Load testing** and **penetration testing by a third party**.

```
docker run -t ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t https://staging.cravattino.com -r zap-report.html
```

## 5. Remaining risks
1. SQLite is a single file on one server — fine for this scale, but there is no replication; rely on nightly off-server backups (RPO ≤ 24 h). Move to PostgreSQL if several app servers are needed.
2. Rate limits are in-memory per process; restarting resets them. Cloudflare rate-limiting rules should back them up.
3. Customer contact data is not field-encrypted (needed for search); rely on disk encryption at the host.
4. Password reset is admin-driven or via server CLI (no email service configured) — deliberate, but means the owner must keep server access and recovery codes safe.
5. The `ADMIN_PATH` URL is included in Telegram notification links (your private chat only).
6. Legal pages are templates and need legal review.

## 6. Required hosting & DNS configuration
- VPS (e.g. 2 vCPU / 2–4 GB, Ubuntu LTS) with full-disk encryption if the provider offers it; automatic security updates (`unattended-upgrades`); SSH keys only, root login and password auth disabled; firewall: allow 22 (your IP), 80, 443 only; ideally only Cloudflare IP ranges on 80/443.
- Node.js 22 LTS; app as user `cravattino` (no shell) in `/opt/cravattino`; `.env` 600; `deploy/cravattino.service` (hardened systemd sandbox).
- Caddy with `deploy/Caddyfile` (automatic HTTPS, 12 MB body limit).
- Cloudflare: proxied DNS (orange cloud), SSL mode **Full (strict)**, Always Use HTTPS, HSTS, minimum TLS 1.2, WAF managed rules ON, Bot Fight Mode, rate-limit rule on `/api/*` and the admin path, optional Turnstile keys in `.env`.
- DNS: CAA record allowing only your certificate authority (`0 issue "letsencrypt.org"`); DNSSEC on; registrar lock + MFA on registrar/Cloudflare accounts; SPF/DMARC (`v=DMARC1; p=reject`) even if you don't send mail from the domain.

## 7. Backup & recovery procedure
- Nightly: `deploy/cravattino-backup.timer` → encrypted archive (DB snapshot + artwork + photos) in `BACKUP_DIR`, keeps 30.
- Off-server copy: sync `BACKUP_DIR` to separate storage (e.g. `rclone copy` to Backblaze B2/S3 with object lock) using credentials that cannot delete.
- Keep `BACKUP_ENCRYPTION_KEY` in a password manager — not only on the server.
- Monthly: `npm run backup:test` (restores to a temp dir, verifies integrity, counts, files and tamper detection).
- **Recovery:** provision server → install app → stop service → `node --env-file=.env scripts/backup.js restore <archive> /opt/cravattino/restore` → move `cravattino.db` to `DB_FILE` and `files/` to `STORAGE_DIR` → `chown -R cravattino` → start → sign in and spot-check inquiries and artwork.

## 8. Managing administrator access
- Create the first owner on the server: `npm run admin:create -- --email you@… --name "…" --role admin`. Temporary password shown once; MFA + new password forced at first sign-in.
- Add staff in Admin → Users with the least role needed (Staff for inquiry handling; Manager for products/suppliers/quotations; Administrator only for the owner).
- Lost phone: use a recovery code, then Account → generate new codes. Lost both: another administrator uses Users → "Reset password + MFA", or on the server `npm run admin:create -- --email you@… --reset`.
- When someone leaves: Users → Disable (signs them out everywhere). Review Security log monthly.
- Rotate `SESSION_SECRET` (signs everyone out) and the Telegram token (@BotFather → /revoke) if you suspect exposure. Rotating `DATA_ENCRYPTION_KEY` requires every admin to re-enrol MFA (reset each user).

## 9. Maintenance checklist
- **Weekly:** check Admin → Notifications for failed deliveries; glance at Security log.
- **Monthly:** `npm audit --omit=dev`; `npm outdated`; apply patch updates, run `npm test`, deploy; `npm run backup:test`; review admin users and roles; OS updates applied.
- **Quarterly:** ZAP baseline scan against staging; review Cloudflare WAF events; test a full restore on a spare server; review retention period and delete stale data.
- **Before any release:** `npm test`, `npm audit` (no high/critical without a written risk assessment), check security headers with `curl -I`.
