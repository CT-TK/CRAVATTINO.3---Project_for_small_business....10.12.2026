import { html, raw, jsonScript } from '../html.js';
import { config } from '../config.js';
import { navTree } from '../catalog.js';

const NAV = [
  ['Home', '/'], ['Shop All', '/shop'], ['Neckwear', '/c/neckwear', 'neckwear'], ['Shirts', '/c/shirts', 'shirts'], ['Belts', '/c/belts', 'belts'],
  ['Accessories', '/c/accessories', 'accessories'], ['Uniforms', '/uniforms', 'uniforms'], ['Customization', '/customize', 'customization'],
  ['Gift Sets', '/c/gift-sets', 'gift-sets'], ['About Us', '/about'], ['Contact', '/contact'],
];

export function logo({ size = 640, cls = 'logo', eager = false } = {}) {
  return html`<picture class="${cls}"><source type="image/webp" srcset="/brand/cravattino-logo-320.webp 320w, /brand/cravattino-logo-640.webp 640w, /brand/cravattino-logo-1200.webp 1200w" sizes="${size === 640 ? '(max-width: 700px) 170px, 240px' : '320px'}"><img src="/brand/cravattino-logo-640.png" width="2151" height="648" alt="Cravattino" ${eager ? raw('fetchpriority="high"') : raw('loading="lazy"')} decoding="async"></picture>`;
}

let navCache = null, navAt = 0;
function tree() { if (!navCache || Date.now() - navAt > 60_000) { navCache = navTree(); navAt = Date.now(); } return navCache; }
export function invalidateNav() { navCache = null; }

function mega(slug) {
  const d = tree().find(x => x.slug === slug); if (!d) return '';
  const cats = d.categories;
  if (slug === 'uniforms') {
    return html`<div class="mega"><div class="mega-inner"><div class="mega-cols">${[['hotels', 'Hotels'], ['restaurants', 'Restaurants'], ['banks', 'Banks'], ['airlines', 'Airlines'], ['retail', 'Retail'], ['offices', 'Offices'], ['security', 'Security'], ['events', 'Events']].map(([k, n]) => html`<a class="mega-link" href="/uniforms#${k}">${n}</a>`)}</div><a class="mega-cta" href="/corporate">Corporate solutions</a></div></div>`;
  }
  if (slug === 'customization') {
    return html`<div class="mega"><div class="mega-inner"><div class="mega-cols">${cats.map(c => html`<a class="mega-link" href="/c/customization/${c.slug}">${c.name}</a>`)}</div><a class="mega-cta" href="/customize">Open the Customization Studio</a></div></div>`;
  }
  return html`<div class="mega"><div class="mega-inner"><div class="mega-grid">${cats.map(c => html`<div class="mega-group"><a class="mega-head" href="/c/${slug}/${c.slug}">${c.name}</a>${c.styles.slice(0, 6).map(s => html`<a class="mega-sub" href="/c/${slug}/${c.slug}?style=${encodeURIComponent(s)}">${s}</a>`)}</div>`)}</div><a class="mega-cta" href="/c/${slug}">View all ${d.name.toLowerCase()}</a></div></div>`;
}

export function layout({ title, description, path = '/', body, csrf, active, ogImage, jsonLd, scripts = [], bodyClass = '', noindex = false }) {
  const fullTitle = title ? `${title} | Cravattino` : 'Cravattino — Neckwear, Formalwear & Accessories';
  const desc = description || 'Cravattino supplies premium neckwear, shirts, belts and men\'s accessories, with corporate branding, uniforms and an interactive customization studio. Request a quotation online.';
  const canonical = config.publicUrl + path;
  return html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${fullTitle}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${canonical}">
${noindex ? raw('<meta name="robots" content="noindex, nofollow">') : ''}
<meta name="theme-color" content="#111318">
<meta property="og:site_name" content="Cravattino"><meta property="og:type" content="website">
<meta property="og:title" content="${fullTitle}"><meta property="og:description" content="${desc}">
<meta property="og:url" content="${canonical}"><meta property="og:image" content="${config.publicUrl}${ogImage || '/brand/cravattino-logo-1200.png'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="csrf-token" content="${csrf || ''}">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" href="/brand/favicon-32.png"><link rel="apple-touch-icon" href="/brand/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/bodoni-moda-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/manrope-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css">
${jsonLd ? html`<script type="application/ld+json">${jsonScript(jsonLd)}</script>` : ''}
<script src="/js/site.js" type="module"></script>
${scripts.map(s => html`<script src="${s}" type="module"></script>`)}
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">Skip to content</a>
<div class="b2b-bar"><div class="wrap"><span class="b2b-label">For businesses</span>
<nav aria-label="Business services"><a href="/corporate#bulk">Bulk Orders</a><a href="/corporate#branding">Corporate Branding</a><a href="/corporate#manufacturing">Custom Manufacturing</a><a href="/quote?type=corporate" class="b2b-cta">Request a Quotation</a></nav></div></div>
<header class="site-header">
  <div class="wrap header-row">
    <button class="nav-toggle" aria-expanded="false" aria-controls="primary-nav" aria-label="Open menu"><span></span><span></span><span></span></button>
    <form class="search" action="/shop" method="get" role="search"><label class="sr" for="q">Search products</label><input id="q" name="q" type="search" placeholder="Search ties, shirts, belts…" autocomplete="off" maxlength="80"><button aria-label="Search"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="1.6"/></svg></button></form>
    <a class="brand" href="/" aria-label="Cravattino — home">${logo({ eager: true })}</a>
    <div class="header-actions"><a class="btn btn-ghost hide-sm" href="/customize">Customize</a><a class="quote-link" href="/quote" aria-label="Quotation basket"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 3h9l4 4v14H6z M15 3v4h4 M9 12h7 M9 16h7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span class="hide-sm">Quotation</span><span class="quote-count" data-quote-count hidden>0</span></a></div>
  </div>
  <nav id="primary-nav" class="primary-nav" aria-label="Primary">
    <ul class="wrap">${NAV.map(([label, href, mk]) => html`<li class="${mk ? 'has-mega' : ''}${active === (mk || href) ? ' active' : ''}"><a href="${href}" ${active === (mk || href) ? raw('aria-current="page"') : ''}>${label}</a>${mk ? mega(mk) : ''}</li>`)}</ul>
  </nav>
</header>
<main id="main">${body}</main>
<footer class="site-footer">
  <div class="wrap footer-grid">
    <div class="footer-brand">${logo({ size: 320, cls: 'logo logo-footer' })}<p class="eyebrow">Neckwear · Formalwear · Accessories</p><p>Style. Identity. Distinction.</p></div>
    <div><h2>Shop</h2><a href="/shop">Shop all</a><a href="/c/neckwear">Neckwear</a><a href="/c/shirts">Shirts</a><a href="/c/belts">Belts</a><a href="/c/accessories">Accessories</a><a href="/c/gift-sets">Gift sets</a><a href="/c/childrens">Children's collection</a></div>
    <div><h2>For businesses</h2><a href="/corporate">Corporate solutions</a><a href="/uniforms">Uniforms by industry</a><a href="/customize">Customization studio</a><a href="/quote?type=corporate">Request a quotation</a></div>
    <div><h2>Cravattino</h2><a href="/about">About us</a><a href="/contact">Contact</a><a href="/faq">FAQ</a><a href="/privacy">Privacy policy</a><a href="/terms">Terms &amp; conditions</a></div>
  </div>
  <div class="wrap footer-base"><span>© ${new Date().getFullYear()} Cravattino. All rights reserved.</span><span>Quotation-based pricing · Individual &amp; corporate orders</span></div>
</footer>
</body></html>`;
}

export function breadcrumbs(items) {
  return html`<nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map(([label, href], i) => html`<li>${href && i < items.length - 1 ? html`<a href="${href}">${label}</a>` : html`<span aria-current="page">${label}</span>`}</li>`)}</ol></nav>`;
}
export function breadcrumbLd(items) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: href ? config.publicUrl + href : undefined })) };
}
