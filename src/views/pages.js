import { html, raw, jsonScript } from '../html.js';
import { config } from '../config.js';
import { layout, breadcrumbs, breadcrumbLd, logo } from './layout.js';
import { productCard, pager, productImageUrl, swatches, contactFields } from './components.js';
import { INDUSTRIES } from '../catalog.js';
import { PRODUCTS } from '../../public/js/render.js';

const ill = (type, extra = '') => `/img/studio/${type}.svg${extra}`;

export function homePage({ csrf, featured, depts }) {
  const deptCards = [
    ['neckwear', 'Neckwear', 'Classic, modern, premium and patterned ties, bow ties and cravats.', 'necktie'],
    ['shirts', 'Shirts', 'Formal, business, casual and uniform shirting.', 'shirt'],
    ['belts', 'Belts', 'Full-grain, automatic, casual and uniform belts.', 'belt'],
    ['accessories', 'Accessories', 'Pocket squares, cufflinks, tie bars, scarves and leather goods.', 'cufflinks'],
    ['gift-sets', 'Gift Sets', 'Ready-to-give sets and branded corporate gift boxes.', 'giftbox'],
    ['uniforms', 'Uniforms', 'Coordinated uniforms for every front-of-house team.', 'uniform'],
  ];
  const body = html`
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="eyebrow">Neckwear · Formalwear · Accessories</p>
      <h1>Style. Identity. Distinction.</h1>
      <p class="lede">Premium neckwear, shirts, belts and accessories for individuals — and tailored branding, uniforms and corporate gifts for businesses.</p>
      <div class="hero-ctas"><a class="btn btn-light" href="/shop">Explore the collection</a><a class="btn btn-outline-light" href="/customize">Customize your own</a></div>
      <p class="hero-note">Quotation-based pricing · Individual &amp; bulk orders · Corporate branding</p>
    </div>
    <div class="hero-visual" aria-hidden="true">
      <img class="hv hv-1" src="${ill('necktie', '?c=1d2a44,8a1f2d,c9ccd1&p=stripes')}" alt="" width="600" height="600">
      <img class="hv hv-2" src="${ill('bowtie', '?c=111318,111318,c9ccd1&p=solid')}" alt="" width="600" height="600">
      <img class="hv hv-3" src="${ill('pocketsquare', '?c=f2efe8,6e1f2b,6e1f2b&p=paisley')}" alt="" width="600" height="600">
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section-head"><p class="eyebrow">The collection</p><h2>What Cravattino supplies</h2><p>Eight departments, one consistent standard — browse by department or search the full catalogue.</p></div>
    <div class="dept-grid">${deptCards.map(([slug, name, text, type]) => html`<a class="dept-card" href="${slug === 'uniforms' ? '/uniforms' : `/c/${slug}`}"><img src="${ill(type)}" alt="" width="600" height="600" loading="lazy"><span class="dept-name">${name}</span><span class="dept-text">${text}</span><span class="dept-go">Discover</span></a>`)}</div>
  </div>
</section>

<section class="section section-ink studio-teaser">
  <div class="wrap split">
    <div>
      <p class="eyebrow">Customize your own</p>
      <h2>Create products that represent your brand.</h2>
      <p>Choose a product, set your colours and pattern, upload your logo and see it placed on the product before you send your inquiry. Configure a whole collection — shirts, ties, belts and pocket squares — and submit it in one request.</p>
      <ol class="steps-inline"><li>Choose a product</li><li>Set colours &amp; pattern</li><li>Upload &amp; place your logo</li><li>Send one inquiry</li></ol>
      <a class="btn btn-light" href="/customize">Open the studio</a>
    </div>
    <div class="studio-teaser-visual" aria-hidden="true"><img src="${ill('uniform', '?c=eef1f5,eef1f5,e9e6df,1d2a44,c9ccd1&p=stripes')}" alt="" width="600" height="600" loading="lazy"></div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section-head row"><div><p class="eyebrow">Selected pieces</p><h2>Featured products</h2></div><a class="btn btn-ghost" href="/shop">Shop all</a></div>
    <div class="grid-products">${featured.map(productCard)}</div>
  </div>
</section>

<section class="section section-paper">
  <div class="wrap split">
    <div>
      <p class="eyebrow">For businesses</p>
      <h2>Corporate identity, redefined.</h2>
      <p>From coordinated employee uniforms to customized accessories and branded corporate gifts, Cravattino helps businesses create a consistent and professional identity.</p>
      <ul class="tick-list"><li>Bulk orders and wholesale supply</li><li>Woven, printed and embroidered logos</li><li>Engraved buckles and custom logo plates</li><li>Personalized packaging for corporate gifts</li></ul>
      <div class="hero-ctas"><a class="btn" href="/corporate">Corporate solutions</a><a class="btn btn-ghost" href="/quote?type=corporate">Request a corporate quotation</a></div>
    </div>
    <div class="industry-chips">${Object.entries(INDUSTRIES).map(([k, v]) => html`<a href="/uniforms#${k}" class="chip">${v.name}</a>`)}</div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section-head row"><div><p class="eyebrow">Gifting</p><h2>Gift sets &amp; corporate gifts</h2></div><a class="btn btn-ghost" href="/c/gift-sets">All gift sets</a></div>
    <div class="gift-band">
      <a href="/c/gift-sets/tie-sets" class="gift-card"><img src="${ill('giftbox', '?c=111318,6e1f2b&v=tiesquare')}" alt="" width="600" height="600" loading="lazy"><span>Tie &amp; pocket square</span></a>
      <a href="/c/gift-sets/tie-sets" class="gift-card"><img src="${ill('giftbox', '?c=1b2233,b9bcc2&v=tiecuff')}" alt="" width="600" height="600" loading="lazy"><span>Tie &amp; cufflinks</span></a>
      <a href="/c/gift-sets/leather-sets" class="gift-card"><img src="${ill('giftbox', '?c=2a1c14,c8a24a&v=beltwallet')}" alt="" width="600" height="600" loading="lazy"><span>Belt &amp; wallet</span></a>
      <a href="/c/gift-sets/executive-sets" class="gift-card"><img src="${ill('giftbox', '?c=123a5c,c8a24a&v=tiesquare')}" alt="" width="600" height="600" loading="lazy"><span>Branded corporate boxes</span></a>
    </div>
  </div>
</section>

<section class="section section-cta">
  <div class="wrap cta-band"><div><h2>Tell us what you need.</h2><p>Send one inquiry for any number of products. We review supplier availability, minimum quantities and production, then reply with a quotation.</p></div><div class="hero-ctas"><a class="btn btn-light" href="/quote">Request a quotation</a><a class="btn btn-outline-light" href="/contact">Contact us</a></div></div>
</section>`;
  const ld = { '@context': 'https://schema.org', '@type': 'Organization', name: 'Cravattino', url: config.publicUrl, logo: config.publicUrl + '/brand/cravattino-logo-1200.png', slogan: 'Style. Identity. Distinction.' };
  return layout({ path: '/', body, csrf, active: '/', jsonLd: ld, bodyClass: 'home' });
}

export function listingPage({ csrf, title, eyebrow, intro, path, crumbs, dept, cats, activeCat, result, facets, filters, active }) {
  const qs = (over = {}) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, ...over })) if (v != null && v !== '' && v !== false && k !== 'page' && k !== 'departmentId' && k !== 'categoryId') p.set(k, v === true ? '1' : v);
    if (over.page && over.page > 1) p.set('page', over.page);
    const s = p.toString(); return s ? `?${s}` : '';
  };
  const sel = (name, label, values) => values.length ? html`<div class="filter"><label for="flt-${name}">${label}</label><select id="flt-${name}" name="${name}" data-autosubmit><option value="">All</option>${values.map(v => html`<option ${filters[name] === v ? raw('selected') : ''}>${v}</option>`)}</select></div>` : '';
  const body = html`
<section class="page-head"><div class="wrap">${breadcrumbs(crumbs)}<p class="eyebrow">${eyebrow}</p><h1>${title}</h1>${intro ? html`<p class="lede">${intro}</p>` : ''}</div></section>
<div class="wrap listing">
  <aside class="filters" aria-label="Filters">
    ${cats?.length ? html`<div class="filter-cats"><h2>Categories</h2><ul>${dept ? html`<li><a href="/c/${dept.slug}" ${!activeCat ? raw('aria-current="page"') : ''}>All ${dept.name.toLowerCase()}</a></li>` : ''}${cats.map(c => html`<li><a href="${c.slug ? `/c/${c.dept_slug || dept.slug}/${c.slug}` : `/c/${c.dept_slug}`}" ${activeCat === c.slug ? raw('aria-current="page"') : ''}>${c.name}${c.n != null ? html` <span>${c.n}</span>` : ''}</a></li>`)}</ul></div>` : ''}
    <form class="filter-form" method="get" action="${path}">
      ${filters.q ? html`<input type="hidden" name="q" value="${filters.q}">` : ''}
      <h2>Refine</h2>
      ${sel('style', 'Style', facets.styles)}${sel('colour', 'Colour', facets.colours)}${sel('material', 'Material', facets.materials)}${sel('pattern', 'Pattern', facets.patterns)}${sel('size', 'Size', facets.sizes)}
      <label class="check"><input type="checkbox" name="custom" value="1" data-autosubmit ${filters.custom ? raw('checked') : ''}> <span>Customizable only</span></label>
      <noscript><button class="btn btn-small">Apply</button></noscript>
      ${Object.entries(filters).some(([k, v]) => !['sort', 'q', 'page'].includes(k) && v) ? html`<a class="link-clear" href="${path}${filters.q ? `?q=${encodeURIComponent(filters.q)}` : ''}">Clear filters</a>` : ''}
    </form>
  </aside>
  <section class="results" aria-live="polite">
    <div class="results-bar"><p><strong>${result.total}</strong> ${result.total === 1 ? 'product' : 'products'}${filters.q ? html` for “${filters.q}”` : ''}</p>
      <form method="get" action="${path}" class="sort-form">${Object.entries(filters).filter(([k, v]) => v && k !== 'sort' && k !== 'page').map(([k, v]) => html`<input type="hidden" name="${k}" value="${v === true ? '1' : v}">`)}<label for="sort">Sort</label><select id="sort" name="sort" data-autosubmit><option value="featured">Featured</option><option value="name" ${filters.sort === 'name' ? raw('selected') : ''}>Name A–Z</option><option value="newest" ${filters.sort === 'newest' ? raw('selected') : ''}>Newest</option></select></form></div>
    ${result.rows.length ? html`<div class="grid-products">${result.rows.map(productCard)}</div>` : html`<div class="empty"><h2>No products match these filters.</h2><p>Try removing a filter, or <a href="/quote">send us an inquiry</a> — we can source products that are not listed.</p></div>`}
    ${pager(result.page, result.pages, (n) => path + qs({ page: n }))}
  </section>
</div>`;
  return layout({ title, path: path + (result.page > 1 ? `?page=${result.page}` : ''), description: intro, body, csrf, active, jsonLd: breadcrumbLd(crumbs) });
}

const SPEC_LABELS = [['style', 'Style'], ['material', 'Material'], ['construction', 'Construction'], ['pattern', 'Pattern']];
export function productPage({ csrf, p, rel }) {
  const crumbs = [['Home', '/'], [p.dept_name, `/c/${p.dept_slug}`], [p.cat_name, `/c/${p.dept_slug}/${p.cat_slug}`], [p.name]];
  const gallery = p.images.length ? p.images : [{ file: null, alt: p.name }];
  const specs = [...SPEC_LABELS.filter(([k]) => p[k]).map(([k, l]) => [l, p[k]]), ...Object.entries(p.specs || {})];
  const body = html`
<div class="wrap">${breadcrumbs(crumbs)}</div>
<section class="wrap pdp">
  <div class="pdp-gallery" data-gallery>
    <div class="pdp-main"><img id="pdp-main" src="${gallery[0].file ? `/media/products/${gallery[0].file}` : productImageUrl(p, 'full')}" alt="${gallery[0].alt || p.name}" width="900" height="900"></div>
    ${gallery.length > 1 ? html`<div class="pdp-thumbs">${gallery.map((g, i) => html`<button type="button" data-src="/media/products/${g.file}" aria-label="View image ${i + 1}" ${i === 0 ? raw('aria-current="true"') : ''}><img src="/media/products/${g.file.replace(/\.webp$/, '-640.webp')}" alt="" width="120" height="120" loading="lazy"></button>`)}</div>` : ''}
    ${!p.images.length ? html`<p class="pdp-illus-note">Product illustration. Photography and exact finish are confirmed with your quotation.</p>` : ''}
  </div>
  <div class="pdp-info">
    <p class="eyebrow">${p.cat_name}</p>
    <h1>${p.name}</h1>
    <p class="pdp-sku">SKU ${p.sku}</p>
    ${p.is_sample ? html`<p class="notice notice-sample">Sample listing — colours, sizes and specifications are indicative and will be confirmed by Cravattino with your quotation.</p>` : ''}
    <p class="pdp-desc">${p.description}</p>
    ${p.colours.length ? html`<div class="pdp-colours"><span class="label">Colours</span>${swatches(p.colours, 8)}<span class="muted">${p.colours.join(' · ')}</span></div>` : ''}
    <form class="pdp-form" data-add-form data-product='${JSON.stringify({ id: p.id, name: p.name, slug: p.slug, img: productImageUrl(p) })}'>
      <div class="field-grid">
        ${p.colours.length ? html`<div class="field"><label for="pdp-colour">Colour</label><select id="pdp-colour" name="colour">${p.colours.map(c => html`<option>${c}</option>`)}</select></div>` : ''}
        ${p.sizes.length ? html`<div class="field"><label for="pdp-size">Size</label><select id="pdp-size" name="size">${p.sizes.map(s => html`<option>${s}</option>`)}<option value="Mixed sizes">Mixed sizes (specify in notes)</option></select></div>` : ''}
        <div class="field"><label for="pdp-qty">Quantity</label><input id="pdp-qty" name="quantity" type="number" min="1" max="100000" value="1" required inputmode="numeric"></div>
        <div class="field field-wide"><label for="pdp-notes">Specifications or notes (optional)</label><input id="pdp-notes" name="notes" maxlength="500" placeholder="e.g. 40 × M, 25 × L; width; deadline"></div>
      </div>
      <div class="pdp-actions"><button class="btn" type="submit">Add to quotation</button>${p.customizable && p.studio_type ? html`<a class="btn btn-ghost" href="/customize?type=${p.studio_type}&amp;product=${p.id}">Customize this product</a>` : ''}</div>
      <p class="form-status" role="status"></p>
    </form>
    <dl class="spec-table">
      ${specs.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}
      ${p.sizes.length ? html`<div><dt>Sizes</dt><dd>${p.sizes.join(', ')}</dd></div>` : ''}
      <div><dt>Customization</dt><dd>${p.customizable ? html`Available — ${p.customization_methods.join(', ') || 'methods confirmed on request'}` : 'Not offered for this product'}</dd></div>
      ${p.moq ? html`<div><dt>Minimum order</dt><dd>${p.moq} pieces</dd></div>` : ''}
      <div><dt>Pricing</dt><dd>Quotation-based — <a href="/faq#pricing">how it works</a></dd></div>
    </dl>
  </div>
</section>
${rel.length ? html`<section class="section"><div class="wrap"><div class="section-head"><h2>Related products</h2></div><div class="grid-products">${rel.map(productCard)}</div></div></section>` : ''}`;
  const ld = [breadcrumbLd(crumbs), { '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.sku, description: p.description, image: config.publicUrl + productImageUrl(p, 'full'), brand: { '@type': 'Brand', name: 'Cravattino' }, category: `${p.dept_name} > ${p.cat_name}`, material: p.material || undefined, color: p.colours.join(', ') || undefined }];
  return layout({ title: p.name, path: `/p/${p.slug}`, description: p.description.slice(0, 155), body, csrf, active: p.dept_slug === 'uniforms' ? 'uniforms' : p.dept_slug, jsonLd: ld, ogImage: `/img/p/${p.slug}.png` });
}

export function uniformsPage({ csrf, byIndustry }) {
  const body = html`
<section class="page-head"><div class="wrap">${breadcrumbs([['Home', '/'], ['Uniforms']])}<p class="eyebrow">Department E</p><h1>Corporate uniforms &amp; workwear</h1><p class="lede">Coordinated shirts, neckwear, belts and accessories for every team — organized by industry and supplied in your brand colours.</p>
<nav class="anchor-nav" aria-label="Industries">${Object.entries(INDUSTRIES).filter(([k]) => k !== 'distributors').map(([k, v]) => html`<a href="#${k}">${v.name.split(' & ')[0]}</a>`)}</nav></div></section>
${Object.entries(INDUSTRIES).filter(([k]) => k !== 'distributors').map(([k, v], i) => html`
<section class="section ${i % 2 ? 'section-paper' : ''}" id="${k}"><div class="wrap">
  <div class="section-head row"><div><p class="eyebrow">${v.items.join(' · ')}</p><h2>${v.name}</h2></div><a class="btn" href="/quote?type=corporate&amp;industry=${k}">Request a quotation</a></div>
  ${byIndustry[k]?.length ? html`<div class="grid-products">${byIndustry[k].slice(0, 4).map(productCard)}</div>` : html`<p class="muted">Products for this industry are prepared on request — tell us what your team wears.</p>`}
</div></section>`)}`;
  return layout({ title: 'Uniforms by industry', path: '/uniforms', body, csrf, active: 'uniforms' });
}

export function corporatePage({ csrf, byIndustry }) {
  const SECTORS = [['hotels', 'Hospitality'], ['restaurants', 'Restaurants'], ['banks', 'Financial institutions'], ['airlines', 'Airlines'], ['retail', 'Retail'], ['offices', 'Corporate offices'], ['events', 'Events'], ['distributors', 'Distributors']];
  const body = html`
<section class="hero hero-corporate"><div class="wrap hero-grid">
  <div class="hero-copy"><p class="eyebrow">For businesses</p><h1>Corporate identity, redefined.</h1>
  <p class="lede">From coordinated employee uniforms to customized accessories and branded corporate gifts, Cravattino helps businesses create a consistent and professional identity.</p>
  <div class="hero-ctas"><a class="btn btn-light" href="/quote?type=corporate">Request a corporate quotation</a><a class="btn btn-outline-light" href="/customize">Design in the studio</a></div></div>
  <div class="hero-visual" aria-hidden="true"><img class="hv hv-1" src="${ill('uniform', '?c=eef1f5,eef1f5,e9e6df,123a5c,c8a24a&p=stripes')}" alt="" width="600" height="600"><img class="hv hv-3" src="${ill('scarf', '?c=123a5c,c8a24a,c8a24a&p=geometric')}" alt="" width="600" height="600"></div>
</div></section>
<section class="section"><div class="wrap services">
  <article id="bulk"><h2>Bulk orders</h2><p>Supply for teams of any size, with sizes and colours coordinated across your locations. Quantities, minimums and lead times are confirmed in your quotation.</p></article>
  <article id="branding"><h2>Corporate branding</h2><p>Woven, printed and embroidered logos; engraved buckles and logo plates; branded labels and personalized packaging.</p></article>
  <article id="manufacturing"><h2>Custom manufacturing</h2><p>Custom fabrics and colourways produced in-house or with our manufacturing partners. Options that need partner confirmation are flagged clearly before you commit.</p></article>
  <article id="gifts"><h2>Corporate gifts</h2><p>Executive accessory sets and branded gift boxes for clients, staff and events.</p></article>
</div></section>
<section class="section section-paper"><div class="wrap"><div class="section-head"><p class="eyebrow">By industry</p><h2>Solutions for your sector</h2></div>
<div class="sector-grid">${SECTORS.map(([k, n]) => html`<article class="sector"><h3>${n}</h3><p>${INDUSTRIES[k].items.join(' · ')}</p>
  <div class="sector-products">${(byIndustry[k] || []).slice(0, 3).map(p => html`<a href="/p/${p.slug}" title="${p.name}"><img src="${productImageUrl(p)}" alt="${p.name}" width="120" height="120" loading="lazy"></a>`)}</div>
  <a class="btn btn-small" href="/quote?type=corporate&amp;industry=${k}">Inquire for ${n.toLowerCase()}</a></article>`)}</div></div></section>
<section class="section"><div class="wrap"><div class="section-head"><p class="eyebrow">How it works</p><h2>From inquiry to delivery</h2></div>
<ol class="process"><li><h3>Inquiry</h3><p>Configure products in the studio or add them to your quotation basket, and send them in one request.</p></li><li><h3>Review</h3><p>We review supplier availability, minimum quantities and production requirements for each item.</p></li><li><h3>Quotation &amp; proof</h3><p>You receive a quotation and, for branded items, a digital proof to approve.</p></li><li><h3>Production &amp; delivery</h3><p>Once confirmed, your order goes into production and is delivered to your locations.</p></li></ol>
<div class="center"><a class="btn" href="/quote?type=corporate">Request a corporate quotation</a></div></div></section>`;
  return layout({ title: 'Corporate solutions', path: '/corporate', body, csrf, active: '/corporate', description: 'Corporate uniforms, branded neckwear, custom accessories and corporate gifts from Cravattino. Request a corporate quotation.' });
}

export function quotePage({ csrf, formToken, type, industry, turnstileKey }) {
  const corporate = type === 'corporate';
  const body = html`
<section class="page-head"><div class="wrap">${breadcrumbs([['Home', '/'], ['Request a quotation']])}<p class="eyebrow">${corporate ? 'Corporate & wholesale' : 'Quotation'}</p><h1>${corporate ? 'Request a corporate quotation' : 'Request a quotation'}</h1>
<p class="lede">Add products from the catalogue or the customization studio, then send everything in one request. Cravattino reviews availability, minimum quantities and production, and replies with a quotation.</p></div></section>
<div class="wrap quote-layout">
  <section class="quote-basket" aria-labelledby="basket-h"><h2 id="basket-h">Your quotation basket</h2>
    <div data-basket><p class="muted">Loading…</p></div>
    <div class="basket-actions"><a class="btn btn-ghost btn-small" href="/shop">Add catalogue products</a><a class="btn btn-ghost btn-small" href="/customize">Add a customized product</a></div>
  </section>
  <section class="quote-form-wrap" aria-labelledby="contact-h">
    <form class="quote-form" data-inquiry-form data-kind="${corporate ? 'corporate' : 'quote'}" novalidate>
      <h2 id="contact-h">Your details</h2>
      <input type="hidden" name="ts" value="${formToken}">
      ${corporate ? html`<div class="field"><label for="q-industry">Industry</label><select id="q-industry" name="industry">${[['', 'Select…'], ...Object.entries(INDUSTRIES).map(([k, v]) => [k, v.name]), ['other', 'Other']].map(([k, n]) => html`<option value="${k}" ${industry === k ? raw('selected') : ''}>${n}</option>`)}</select></div>` : ''}
      ${contactFields({ corporate, prefix: 'q' })}
      <div class="field"><label for="q-art">Artwork or reference file (optional)</label><input id="q-art" type="file" name="artwork" accept=".png,.jpg,.jpeg,.webp,.svg,.pdf,image/png,image/jpeg,image/webp,image/svg+xml,application/pdf" data-artwork-input><p class="hint">PNG with a transparent background is preferred. Also accepted: JPG, WebP, SVG, PDF — up to 10 MB.</p><p class="field-error" data-for="artwork"></p></div>
      ${turnstileKey ? html`<div class="cf-turnstile" data-sitekey="${turnstileKey}"></div>` : ''}
      <button class="btn btn-block" type="submit" data-submit>Send inquiry</button>
      <p class="form-status" role="status" aria-live="polite"></p>
    </form>
  </section>
</div>
<div class="modal" data-confirm hidden role="dialog" aria-modal="true" aria-labelledby="confirm-h"><div class="modal-card"><h2 id="confirm-h">Inquiry received</h2><p>Thank you for choosing Cravattino. Your inquiry has been successfully received. Our team will review your requirements and contact you shortly.</p><p class="ref">Reference: <strong data-ref></strong></p><a class="btn" href="/">Return home</a></div></div>`;
  return layout({ title: corporate ? 'Request a corporate quotation' : 'Request a quotation', path: '/quote', body, csrf, active: '/quote', scripts: ['/js/quote.js'], noindex: true });
}

export function studioPage({ csrf, formToken, preset, turnstileKey, products }) {
  const types = Object.entries(PRODUCTS).map(([k, v]) => ({ key: k, label: v.label, group: v.group }));
  const body = html`
<section class="studio-head"><div class="wrap"><p class="eyebrow">Customization studio</p><h1>Customize your own</h1><p class="lede">Create products that represent your brand. Choose your products, select your colours, upload your logo and preview your personalized design before submitting your inquiry.</p></div></section>
<div class="studio wrap" data-studio>
  <section class="studio-preview" aria-label="Live preview">
    <div class="preview-stage" data-stage><div class="preview-svg" data-preview></div></div>
    <div class="preview-tools">
      <div class="seg" role="radiogroup" aria-label="View" data-views></div>
      <p class="preview-note">Digital preview for visual guidance only — not an exact manufacturing representation. Final colours, placement and production details are confirmed by Cravattino.</p>
    </div>
  </section>
  <section class="studio-panel" aria-label="Design controls">
    <ol class="studio-steps" data-steps>
      <li><button type="button" data-step-btn="product" aria-current="step">1 · Product</button></li><li><button type="button" data-step-btn="design">2 · Design</button></li><li><button type="button" data-step-btn="logo">3 · Logo</button></li><li><button type="button" data-step-btn="review">4 · Review &amp; send</button></li>
    </ol>
    <div class="step" data-step="product">
      <h2>Choose a product</h2>
      <div class="type-grid" data-types>${types.map(t => html`<button type="button" class="type-card" data-type="${t.key}"><img src="/img/studio/${t.key}.svg" alt="" width="600" height="600"><span>${t.label}</span></button>`)}</div>
      <div class="field"><label for="st-base">Base product (optional)</label><select id="st-base" data-base-product><option value="">Generic — Cravattino will advise</option></select></div>
      <div class="step-nav"><span></span><button type="button" class="btn" data-goto="design">Next: design</button></div>
    </div>
    <div class="step" data-step="design" hidden>
      <h2>Colours &amp; pattern</h2>
      <div data-color-controls></div>
      <div data-metal-controls></div>
      <div data-pattern-controls></div>
      <div data-variant-controls></div>
      <div class="step-nav"><button type="button" class="btn btn-ghost" data-goto="product">Back</button><button type="button" class="btn" data-goto="logo">Next: logo</button></div>
    </div>
    <div class="step" data-step="logo" hidden>
      <h2>Your logo</h2>
      <div class="dropzone" data-dropzone tabindex="0" role="button" aria-describedby="logo-help">
        <input type="file" id="logo-file" accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml" data-logo-input class="sr">
        <div data-logo-empty><p><strong>Upload your logo</strong></p><p class="hint">Drop a file here or <label for="logo-file" class="link">browse</label>.</p></div>
        <div data-logo-loaded hidden class="logo-loaded"><img data-logo-thumb alt="Your uploaded logo"><div><p data-logo-name></p><p class="hint" data-logo-meta></p><div class="logo-btns"><label for="logo-file" class="btn btn-small btn-ghost">Replace</label><button type="button" class="btn btn-small btn-ghost" data-logo-remove>Remove</button></div></div></div>
      </div>
      <p id="logo-help" class="hint">Recommended: <strong>PNG with a transparent background</strong> for the best visual and production result. Also accepted: JPG, WebP and SVG, up to 10 MB. For PDF or vector production files, attach them on the quotation page.</p>
      <p class="field-error" data-logo-error role="alert"></p>
      <div data-logo-controls hidden>
        <fieldset class="fs"><legend>Placement</legend><div class="placements" data-placements></div></fieldset>
        <div class="field"><label for="logo-scale">Logo size <span data-scale-val></span></label><input type="range" id="logo-scale" min="40" max="100" value="85" data-logo-scale></div>
        <div class="nudge" data-nudge><span class="label">Fine position</span><button type="button" data-nudge-dir="up" aria-label="Move up">↑</button><button type="button" data-nudge-dir="left" aria-label="Move left">←</button><button type="button" data-nudge-dir="reset" aria-label="Centre">•</button><button type="button" data-nudge-dir="right" aria-label="Move right">→</button><button type="button" data-nudge-dir="down" aria-label="Move down">↓</button></div>
        <p class="hint" data-placement-note></p>
      </div>
      <div class="step-nav"><button type="button" class="btn btn-ghost" data-goto="design">Back</button><button type="button" class="btn" data-goto="review">Next: review</button></div>
    </div>
    <div class="step" data-step="review" hidden>
      <h2>Review</h2>
      <div class="field-grid"><div class="field"><label for="st-qty">Quantity</label><input id="st-qty" type="number" min="1" max="100000" value="1" data-qty inputmode="numeric"></div>
      <div class="field"><label for="st-size">Sizes (optional)</label><input id="st-size" maxlength="40" data-size placeholder="e.g. M ×20, L ×15"></div>
      <div class="field field-wide"><label for="st-notes">Instructions for this product (optional)</label><textarea id="st-notes" rows="2" maxlength="1000" data-item-notes placeholder="Pantone references, thread colours, label text…"></textarea></div></div>
      <div class="summary" data-summary></div>
      <p class="hint">The preview is a visual guide, not a manufacturing proof. Final colours, logo size, placement and production details are confirmed by Cravattino before production.</p>
      <div class="step-nav"><button type="button" class="btn btn-ghost" data-goto="logo">Edit</button><button type="button" class="btn" data-add-collection>Save to collection</button></div>
    </div>
  </section>
</div>
<section class="wrap collection" aria-labelledby="coll-h">
  <div class="section-head row"><div><p class="eyebrow">Design inquiry</p><h2 id="coll-h">Your collection</h2></div><button type="button" class="btn btn-ghost btn-small" data-new-design>+ Configure another product</button></div>
  <div data-collection class="collection-list"><p class="muted">No products saved yet. Configure a product above and choose “Save to collection”.</p></div>
  <form class="quote-form studio-send" data-inquiry-form data-kind="customization" novalidate hidden>
    <h2>Send your design inquiry</h2>
    <input type="hidden" name="ts" value="${formToken}">
    ${contactFields({ prefix: 's' })}
    ${turnstileKey ? html`<div class="cf-turnstile" data-sitekey="${turnstileKey}"></div>` : ''}
    <button class="btn btn-block" type="submit" data-submit>SEND INQUIRY</button>
    <p class="form-status" role="status" aria-live="polite"></p>
  </form>
</section>
<div class="modal" data-confirm hidden role="dialog" aria-modal="true" aria-labelledby="confirm-h"><div class="modal-card"><h2 id="confirm-h">Inquiry received</h2><p>Thank you for choosing Cravattino. Your inquiry has been successfully received. Our team will review your requirements and contact you shortly.</p><p class="ref">Reference: <strong data-ref></strong></p><a class="btn" href="/">Return home</a></div></div>
<script type="application/json" id="studio-data">${jsonScript({ preset, products })}</script>`;
  return layout({ title: 'Customize your own', path: '/customize', body, csrf, active: 'customization', scripts: ['/js/studio.js'], bodyClass: 'studio-page', description: 'Design your own branded neckties, shirts, belts and accessories. Upload your logo, preview it live and send one inquiry.' });
}

export function contentPage({ csrf, path, title, eyebrow, body: content, active }) {
  const body = html`<section class="page-head"><div class="wrap">${breadcrumbs([['Home', '/'], [title]])}${eyebrow ? html`<p class="eyebrow">${eyebrow}</p>` : ''}<h1>${title}</h1></div></section><div class="wrap prose">${content}</div>`;
  return layout({ title, path, body, csrf, active: active || path });
}

export function aboutBody() {
  return html`<div class="split split-top"><div>
<p class="lede">Cravattino supplies men's neckwear, formalwear, accessories and customized corporate products, offering individuals and businesses a comprehensive range of products and branding solutions.</p>
<p>We work with retailers, businesses and individual customers — supplying shops directly and delivering orders placed online. Our range covers neckties and bow ties, formal and casual shirts, belts, accessories, gift sets and a children's collection.</p>
<h2>What we do</h2>
<ul class="tick-list"><li>Individual product orders and gifts</li><li>Bulk and wholesale supply for retailers and distributors</li><li>Corporate uniforms coordinated by industry</li><li>Customization — woven, printed and embroidered logos, engraved buckles, branded labels and packaging, produced in-house or with manufacturing partners</li></ul>
<h2>How we work</h2><p>Pricing is quotation-based. Tell us what you need — through the catalogue, the customization studio or a direct inquiry — and we review availability, minimum quantities and production requirements before sending a quotation.</p>
</div><div class="about-mark">${logo({ size: 320, cls: 'logo logo-about' })}<p class="eyebrow">Style. Identity. Distinction.</p></div></div>`;
}

export function contactBody({ formToken, turnstileKey }) {
  const b = config.business;
  return html`<div class="split split-top"><div>
<p class="lede">Questions about a product, an order or a corporate project? Send us a message and our team will reply.</p>
<dl class="contact-list">${b.phone ? html`<div><dt>Phone</dt><dd><a href="tel:${b.phone.replace(/\s/g, '')}">${b.phone}</a></dd></div>` : ''}${b.whatsapp ? html`<div><dt>WhatsApp</dt><dd>${b.whatsapp}</dd></div>` : ''}${b.email ? html`<div><dt>Email</dt><dd><a href="mailto:${b.email}">${b.email}</a></dd></div>` : ''}<div><dt>Location</dt><dd>${b.address}</dd></div></dl>
<p>For product or corporate quotations, the <a href="/quote">quotation page</a> lets you include products, quantities and artwork in one request.</p></div>
<form class="quote-form" data-inquiry-form data-kind="general" novalidate><h2>Send a message</h2><input type="hidden" name="ts" value="${formToken}">${contactFields({ prefix: 'c' })}${turnstileKey ? html`<div class="cf-turnstile" data-sitekey="${turnstileKey}"></div>` : ''}<button class="btn btn-block" type="submit" data-submit>Send message</button><p class="form-status" role="status" aria-live="polite"></p></form></div>
<div class="modal" data-confirm hidden role="dialog" aria-modal="true" aria-labelledby="confirm-h"><div class="modal-card"><h2 id="confirm-h">Message received</h2><p>Thank you for choosing Cravattino. Your inquiry has been successfully received. Our team will review your requirements and contact you shortly.</p><p class="ref">Reference: <strong data-ref></strong></p><a class="btn" href="/">Return home</a></div></div>`;
}

export function faqBody() {
  const qa = [
    ['pricing', 'How does pricing work?', 'Cravattino uses quotation-based pricing. Add products to your quotation basket or configure them in the studio and send an inquiry. We review supplier availability, costs, minimum order quantities and production requirements, then send you a quotation. Prices are not displayed publicly because they depend on quantity, materials and customization.'],
    ['moq', 'Is there a minimum order quantity (MOQ)?', 'Standard products can usually be ordered individually or in bulk. Customized products — woven or printed ties, embroidered shirts, engraved buckles — normally have minimum quantities that depend on the product and the decoration method. The exact minimum is stated in your quotation.'],
    ['customization', 'Which customization methods are available?', 'Woven logos, printed designs, embroidered logos, engraved buckles, custom logo plates, custom fabric, branded labels and personalized packaging. Some options depend on our manufacturing partners; the studio marks these as “subject to supplier confirmation”.'],
    ['artwork', 'What artwork should I upload?', 'A PNG with a transparent background gives the best preview and production result. JPG, WebP and SVG are accepted in the studio; PDF and vector files can be attached on the quotation page. Files up to 10 MB.'],
    ['preview', 'Is the studio preview exactly what I will receive?', 'No. The preview is a visual guide for colours and logo placement. Final colours, logo size, placement and production details are confirmed with you — for branded products, usually with a digital proof — before production.'],
    ['timing', 'How long does production take?', 'Lead times depend on the product, quantity and customization method. They are stated in your quotation.'],
    ['shipping', 'Do you deliver?', 'Yes. Delivery options and costs depend on the destination and are confirmed with your quotation. Include your delivery destination in the inquiry.'],
    ['business', 'Do you work with businesses and resellers?', 'Yes — hotels, restaurants, banks, airlines, retailers, offices, security companies, event organizers, distributors and resellers. See corporate solutions or request a corporate quotation.'],
    ['data', 'What happens to my details and logo?', 'They are stored securely and used only to handle your inquiry. Your artwork is never published and is accessible only to authorized Cravattino staff. See the privacy policy.'],
  ];
  return html`<div class="faq">${qa.map(([id, q, a]) => html`<details id="${id}"><summary>${q}</summary><p>${a}</p></details>`)}</div><p>Still have a question? <a href="/contact">Contact us</a>.</p>`;
}

export function privacyBody() {
  return html`<p class="notice">This policy describes how this website handles personal data. Have it reviewed by a legal adviser before launch so it reflects your obligations in every country where you sell.</p>
<h2>What we collect</h2><p>When you send an inquiry we collect your first name, surname, phone number, email address and, if you provide them, your company, country, delivery destination and notes, together with the products, quantities, customization choices and any artwork you upload. We also keep a pseudonymised (hashed) network identifier and technical logs to protect the site against abuse.</p>
<h2>Why we use it</h2><p>To review your request, prepare and send a quotation, process any resulting order, and contact you about it. We do not sell your data or use your artwork for any other purpose.</p>
<h2>Cookies</h2><p>We use two strictly necessary cookies: one that links your uploads to your browser so only you can preview them, and, for staff only, a secure login session. We do not use advertising or tracking cookies. Your quotation basket and studio collection are stored in your own browser until you submit them.</p>
<h2>Who can see it</h2><p>Only authorized Cravattino staff. Inquiry notifications are delivered to Cravattino's private Telegram account; where production requires it, relevant artwork and specifications are shared with the manufacturing partner making your order.</p>
<h2>How long we keep it</h2><p>Inquiries and artwork are kept for up to ${Math.round(config.retentionDays / 365)} years so we can handle re-orders and our legal obligations, then deleted. You can ask us to delete them sooner.</p>
<h2>Your rights</h2><p>You can ask to access, correct or delete your data by <a href="/contact">contacting us</a> and quoting your inquiry reference.</p>
<h2>Security</h2><p>Data is transmitted over HTTPS, stored with restricted access, and artwork is kept outside the public website. Staff accounts require multi-factor authentication.</p>`;
}

export function termsBody() {
  return html`<p class="notice">These terms describe how quotations and orders work on this website. Have them reviewed by a legal adviser before launch.</p>
<h2>Quotations</h2><p>Submitting an inquiry does not create an order or obligation. Cravattino replies with a quotation stating products, quantities, prices, minimum order quantities, lead times and validity. Prices and availability are confirmed only in a written quotation.</p>
<h2>Orders</h2><p>An order is formed only when you confirm a quotation and Cravattino accepts it, subject to any payment terms stated in the quotation.</p>
<h2>Customized products</h2><p>Previews in the customization studio are visual guidance, not manufacturing proofs. Branded products go into production only after you approve the final specification or proof. Small variations in colour, weave and placement between screen, proof and finished product are normal. Customized products are made to order and cannot normally be returned unless faulty.</p>
<h2>Your artwork</h2><p>By uploading artwork you confirm that you own it or are authorized to use it for the requested products. Cravattino uses it only to prepare your quotation and produce your order.</p>
<h2>Product information</h2><p>We aim to describe products accurately. Listings marked as samples are indicative until confirmed in a quotation.</p>`;
}
