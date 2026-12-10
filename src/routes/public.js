import express from 'express';
import sharp from 'sharp';
import { config } from '../config.js';
import { getDb } from '../db.js';
import * as cat from '../catalog.js';
import * as pages from '../views/pages.js';
import { renderProduct, PRODUCTS, METAL_FINISHES } from '../../public/js/render.js';
import { formToken } from '../inquiries.js';
import { productImageUrl } from '../views/components.js';

export const publicRouter = express.Router();
const send = (res, page) => res.type('html').send(String(page));

const svgCache = new Map();
function cacheSet(k, v) { if (svgCache.size > 500) svgCache.delete(svgCache.keys().next().value); svgCache.set(k, v); }
function sendSvg(res, svg) {
  res.set({ 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:", 'Cross-Origin-Resource-Policy': 'same-origin' });
  res.send(svg);
}
publicRouter.get('/img/studio/:type.svg', (req, res, next) => {
  const def = PRODUCTS[req.params.type]; if (!def) return next();
  const key = req.originalUrl.slice(0, 300);
  if (!svgCache.has(key)) {
    const hex = String(req.query.c || '').split(',').slice(0, 6).map(h => /^[0-9a-f]{6}$/i.test(h) ? `#${h}` : null);
    const colors = {}; Object.keys(def.colors).forEach((k, i) => { if (hex[i]) colors[k] = hex[i]; });
    const variants = {}; const v = String(req.query.v || '');
    for (const [vk, vd] of Object.entries(def.variants)) if (Object.hasOwn(vd.options, v)) variants[vk] = v;
    const metal = Object.hasOwn(METAL_FINISHES, req.query.m) ? req.query.m : undefined;
    cacheSet(key, renderProduct({ type: req.params.type, colors, pattern: String(req.query.p || 'solid'), variants, metal }, { uid: 'i' }));
  }
  sendSvg(res, svgCache.get(key));
});
publicRouter.get('/img/p/:slug.svg', (req, res, next) => {
  const p = getDb().prepare("SELECT name, render FROM products WHERE slug = ? AND status = 'active'").get(req.params.slug);
  if (!p) return next();
  const key = `p:${req.params.slug}:${p.render}`;
  if (!svgCache.has(key)) cacheSet(key, renderProduct(JSON.parse(p.render || '{}'), { uid: 'p', background: '#f3f1ec' }));
  sendSvg(res, svgCache.get(key));
});
publicRouter.get('/img/p/:slug.png', async (req, res, next) => {
  try {
    const p = getDb().prepare("SELECT render FROM products WHERE slug = ? AND status = 'active'").get(req.params.slug);
    if (!p) return next();
    const png = await sharp(Buffer.from(renderProduct(JSON.parse(p.render || '{}'), { uid: 'o', background: '#f3f1ec' })), { density: 96 }).resize(1200, 1200).png().toBuffer();
    res.set({ 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' }).send(png);
  } catch (e) { next(e); }
});

publicRouter.get('/', (req, res) => send(res, pages.homePage({ csrf: req.csrfToken, featured: cat.featured(8), depts: cat.departments() })));

function readFilters(q) {
  const s = (v, max = 80) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  return { q: s(q.q), style: s(q.style), colour: s(q.colour), material: s(q.material), pattern: s(q.pattern), size: s(q.size, 20), custom: q.custom === '1', sort: Object.hasOwn(cat.SORTS, q.sort) ? q.sort : '', page: Math.min(Math.max(parseInt(q.page, 10) || 1, 1), 500) };
}
function listing(req, res, { dept, category, title, eyebrow, intro, path, crumbs, active }) {
  const f = readFilters(req.query);
  const scope = { departmentId: dept?.id, categoryId: category?.id };
  const result = cat.listProducts({ ...scope, ...f, customizable: f.custom });
  const cats = dept ? cat.categoriesOf(dept.id) : cat.departments().map(d => ({ slug: '', dept_slug: d.slug, name: d.name }));
  send(res, pages.listingPage({ csrf: req.csrfToken, title, eyebrow, intro, path, crumbs, dept, cats: dept ? cats : cats.map(c => ({ ...c, slug: '' })), activeCat: category?.slug, result, facets: cat.facets(scope), filters: f, active }));
}
publicRouter.get('/shop', (req, res) => listing(req, res, { title: req.query.q ? 'Search results' : 'Shop all', eyebrow: 'Complete catalogue', intro: 'Every Cravattino department in one place. Filter by style, colour, material, pattern, size or customization.', path: '/shop', crumbs: [['Home', '/'], ['Shop all']], active: '/shop' }));
publicRouter.get('/search', (req, res) => res.redirect(301, `/shop?q=${encodeURIComponent(String(req.query.q || '').slice(0, 80))}`));
publicRouter.get('/c/:dept', (req, res, next) => {
  const dept = cat.department(req.params.dept); if (!dept) return next();
  listing(req, res, { dept, title: dept.name, eyebrow: dept.tagline, intro: null, path: `/c/${dept.slug}`, crumbs: [['Home', '/'], [dept.name]], active: dept.slug });
});
publicRouter.get('/c/:dept/:cat', (req, res, next) => {
  const dept = cat.department(req.params.dept); if (!dept) return next();
  const category = getDb().prepare('SELECT * FROM categories WHERE department_id = ? AND slug = ?').get(dept.id, req.params.cat); if (!category) return next();
  listing(req, res, { dept, category, title: category.name, eyebrow: dept.name, path: `/c/${dept.slug}/${category.slug}`, crumbs: [['Home', '/'], [dept.name, `/c/${dept.slug}`], [category.name]], active: dept.slug });
});
publicRouter.get('/p/:slug', (req, res, next) => {
  const p = cat.productBySlug(req.params.slug); if (!p) return next();
  send(res, pages.productPage({ csrf: req.csrfToken, p, rel: cat.related(p) }));
});

function byIndustry() {
  const out = {};
  for (const k of Object.keys(cat.INDUSTRIES)) out[k] = cat.listProducts({ industry: k, limit: 8 }).rows;
  return out;
}
publicRouter.get('/uniforms', (req, res) => send(res, pages.uniformsPage({ csrf: req.csrfToken, byIndustry: byIndustry() })));
publicRouter.get('/corporate', (req, res) => send(res, pages.corporatePage({ csrf: req.csrfToken, byIndustry: byIndustry() })));
publicRouter.get('/quote', (req, res) => send(res, pages.quotePage({ csrf: req.csrfToken, formToken: formToken(), type: req.query.type === 'corporate' ? 'corporate' : 'quote', industry: String(req.query.industry || '').slice(0, 30), turnstileKey: config.turnstile.siteKey })));
publicRouter.get('/customize', (req, res) => {
  const products = getDb().prepare("SELECT id, name, studio_type, render FROM products WHERE status='active' AND customizable = 1 AND studio_type IS NOT NULL ORDER BY sort").all()
    .map(p => ({ id: p.id, name: p.name, type: p.studio_type, render: JSON.parse(p.render || '{}') }));
  const preset = { type: Object.hasOwn(PRODUCTS, req.query.type) ? req.query.type : null, productId: Number(req.query.product) || null };
  send(res, pages.studioPage({ csrf: req.csrfToken, formToken: formToken(), preset, products, turnstileKey: config.turnstile.siteKey }));
});
publicRouter.get('/c/customization', (req, res) => res.redirect(302, '/c/customization/custom-neckwear'));

const content = (path, title, eyebrow, bodyFn) => publicRouter.get(path, (req, res) => send(res, pages.contentPage({ csrf: req.csrfToken, path, title, eyebrow, body: bodyFn() })));
content('/about', 'About Cravattino', 'Neckwear · Formalwear · Accessories', pages.aboutBody);
content('/faq', 'Frequently asked questions', 'Ordering, MOQ, customization & shipping', pages.faqBody);
content('/privacy', 'Privacy policy', 'Customer data protection', pages.privacyBody);
content('/terms', 'Terms & conditions', 'Commercial and quotation terms', pages.termsBody);
publicRouter.get('/contact', (req, res) => send(res, String(pages.contentPage({ csrf: req.csrfToken, path: '/contact', title: 'Contact us', eyebrow: 'Get in touch', body: pages.contactBody({ formToken: formToken(), turnstileKey: config.turnstile.siteKey }) })).replace('</head>', '<script src="/js/quote.js" type="module"></script></head>')));

publicRouter.get('/robots.txt', (req, res) => res.type('text').send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /quote\nSitemap: ${config.publicUrl}/sitemap.xml\n`));
publicRouter.get('/sitemap.xml', (req, res) => {
  const db = getDb();
  const urls = ['/', '/shop', '/customize', '/corporate', '/uniforms', '/about', '/contact', '/faq', '/privacy', '/terms'];
  for (const d of cat.departments()) { urls.push(`/c/${d.slug}`); for (const c of cat.categoriesOf(d.id)) urls.push(`/c/${d.slug}/${c.slug}`); }
  const prods = db.prepare("SELECT slug, updated_at FROM products WHERE status='active'").all();
  const esc = (s) => s.replace(/&/g, '&amp;');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${esc(config.publicUrl + u)}</loc></url>`).join('\n')}\n${prods.map(p => `<url><loc>${esc(`${config.publicUrl}/p/${p.slug}`)}</loc><lastmod>${p.updated_at.slice(0, 10)}</lastmod></url>`).join('\n')}\n</urlset>`);
});
publicRouter.get('/site.webmanifest', (req, res) => res.type('application/manifest+json').send(JSON.stringify({ name: 'Cravattino', short_name: 'Cravattino', start_url: '/', display: 'browser', background_color: '#f6f3ee', theme_color: '#111318', icons: [{ src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' }] })));

export { productImageUrl };
