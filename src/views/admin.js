import { html, raw } from '../html.js';
import { config } from '../config.js';
import { can, ROLES } from '../auth.js';
import { INQUIRY_STATUSES } from '../inquiries.js';

export const A = (p = '') => config.adminPath + p;
export const csrfField = (t) => html`<input type="hidden" name="_csrf" value="${t}">`;
export const fmtDate = (s) => s ? String(s).replace('T', ' ').slice(0, 16) + ' UTC' : '—';

export function adminLayout({ title, user, csrf, body, active, flash }) {
  const nav = [
    ['dashboard', 'Dashboard', '/', 'dashboard'], ['inquiries', 'Inquiries', '/inquiries', 'inquiries.view'], ['quotations', 'Quotations', '/quotations', 'quotations.view'],
    ['orders', 'Orders', '/orders', 'orders.view'], ['products', 'Products', '/products', 'products.manage'], ['categories', 'Categories', '/categories', 'categories.manage'],
    ['suppliers', 'Suppliers', '/suppliers', 'suppliers.view'], ['notifications', 'Notifications', '/notifications', 'notifications.manage'],
    ['users', 'Users', '/users', 'users.manage'], ['security', 'Security log', '/security', 'security.view'],
  ];
  return html`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>${title} · Cravattino admin</title><link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/css/admin.css"><script src="/js/admin.js" type="module"></script></head>
<body class="admin">${user ? html`<header class="a-top"><a class="a-brand" href="${A('/')}"><img src="/brand/cravattino-logo-320.png" alt="Cravattino" width="160" height="48"><span>Admin</span></a>
<nav class="a-nav">${nav.filter(([, , , p]) => can(user, p)).map(([k, l, h]) => html`<a href="${A(h)}" ${active === k ? raw('aria-current="page"') : ''}>${l}</a>`)}</nav>
<div class="a-user"><a href="${A('/account')}">${user.name} · ${ROLES[user.role].label}</a><form method="post" action="${A('/logout')}">${csrfField(csrf)}<button>Sign out</button></form></div></header>` : ''}
<main class="a-main">${flash ? html`<p class="a-flash ${flash.type || ''}" role="status">${flash.msg}</p>` : ''}${body}</main></body></html>`;
}

export function authPage({ title, body }) {
  return html`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${title} · Cravattino</title><link rel="stylesheet" href="/css/admin.css"></head>
<body class="admin auth"><main class="a-auth"><img src="/brand/cravattino-logo-640.png" alt="Cravattino" width="240" height="72"><h1>${title}</h1>${body}</main></body></html>`;
}

export const statusBadge = (s) => html`<span class="badge s-${s}">${INQUIRY_STATUSES[s] || s}</span>`;
export const table = (head, rows) => html`<div class="a-table-wrap"><table class="a-table"><thead><tr>${head.map(h => html`<th>${h}</th>`)}</tr></thead><tbody>${rows.length ? rows : html`<tr><td colspan="${head.length}" class="muted">Nothing here yet.</td></tr>`}</tbody></table></div>`;
export const pager = (page, pages, href) => pages > 1 ? html`<nav class="a-pager">${page > 1 ? html`<a href="${href(page - 1)}">← Prev</a>` : ''}<span>Page ${page} of ${pages}</span>${page < pages ? html`<a href="${href(page + 1)}">Next →</a>` : ''}</nav>` : '';
