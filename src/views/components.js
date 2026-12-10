import { html, raw } from '../html.js';

const SWATCH = {
  navy: '#1d2a44', 'midnight navy': '#141c2e', burgundy: '#6e1f2b', black: '#141518', 'silver grey': '#9a9ea6', silver: '#c9ccd1', grey: '#7a7f88', charcoal: '#3a3d43',
  white: '#f7f7f5', 'sky blue': '#b8cbe0', 'light blue': '#cddcec', pink: '#e9c9cf', 'forest green': '#2f4a3a', green: '#2f4a3a', olive: '#59603d', sand: '#c9b896',
  brown: '#4a3020', 'dark brown': '#3a2618', tan: '#9a6a40', khaki: '#b5a47e', indigo: '#3c5677', ivory: '#f1ead9', 'gold tone': '#c8a24a', gunmetal: '#4a4d52',
};
export function swatchHex(name) {
  const n = String(name).toLowerCase().trim();
  if (SWATCH[n]) return [SWATCH[n]];
  const parts = n.split('/').map(s => SWATCH[s.trim()]).filter(Boolean);
  return parts.length ? parts : null;
}
export function swatches(colours, max = 5) {
  const list = colours.map(c => [c, swatchHex(c)]).filter(([, h]) => h).slice(0, max);
  if (!list.length) return '';
  return html`<span class="swatches" aria-label="Available colours: ${colours.join(', ')}">${list.map(([n, h]) => raw(`<svg viewBox="0 0 16 16" width="14" height="14" role="img" aria-label="${n.replace(/[<>&"]/g, '')}"><circle cx="8" cy="8" r="7" fill="${h[0]}" stroke="#00000026"/>${h[1] ? `<path d="M8 1a7 7 0 0 1 0 14z" fill="${h[1]}"/>` : ''}</svg>`))}${colours.length > max ? html`<span class="more">+${colours.length - max}</span>` : ''}</span>`;
}

export function productImageUrl(p, size = 'card') {
  if (p.image) return `/media/products/${size === 'card' ? p.image.replace(/\.webp$/, '-640.webp') : p.image}`;
  return `/img/p/${encodeURIComponent(p.slug)}.svg`;
}

export function productCard(p) {
  return html`<article class="card">
  <a class="card-media" href="/p/${p.slug}" tabindex="-1" aria-hidden="true"><img src="${productImageUrl(p)}" alt="" width="600" height="600" loading="lazy" decoding="async"></a>
  <div class="card-body">
    <p class="card-cat">${p.cat_name || p.dept_name}</p>
    <h3 class="card-title"><a href="/p/${p.slug}">${p.name}</a></h3>
    <div class="card-meta">${swatches(p.colours)}${p.style ? html`<span class="card-style">${p.style}</span>` : ''}</div>
    <div class="card-foot">${p.customizable ? html`<span class="tag tag-custom">Customizable</span>` : html`<span class="tag">Standard</span>`}
      <button class="link-btn" type="button" data-quick-add='${JSON.stringify({ id: p.id, name: p.name, slug: p.slug, img: productImageUrl(p) })}'>Add to quotation</button></div>
  </div>
</article>`;
}

export function pager(page, pages, makeHref) {
  if (pages <= 1) return '';
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…');
  return html`<nav class="pager" aria-label="Pagination">${page > 1 ? html`<a href="${makeHref(page - 1)}" rel="prev">← Previous</a>` : ''}${nums.map(n => n === '…' ? html`<span>…</span>` : n === page ? html`<span aria-current="page" class="current">${n}</span>` : html`<a href="${makeHref(n)}">${n}</a>`)}${page < pages ? html`<a href="${makeHref(page + 1)}" rel="next">Next →</a>` : ''}</nav>`;
}

export function contactFields({ corporate = false, prefix = 'f' } = {}) {
  const id = (n) => `${prefix}-${n}`;
  return html`<div class="field-grid">
  <div class="field"><label for="${id('first')}">First name <span aria-hidden="true">*</span></label><input id="${id('first')}" name="firstName" autocomplete="given-name" required maxlength="60"><p class="field-error" data-for="firstName"></p></div>
  <div class="field"><label for="${id('last')}">Surname <span aria-hidden="true">*</span></label><input id="${id('last')}" name="lastName" autocomplete="family-name" required maxlength="60"><p class="field-error" data-for="lastName"></p></div>
  <div class="field"><label for="${id('phone')}">Phone (with country code) <span aria-hidden="true">*</span></label><input id="${id('phone')}" name="phone" type="tel" autocomplete="tel" required placeholder="+961 3 123 456" maxlength="40" inputmode="tel"><p class="field-error" data-for="phone"></p></div>
  <div class="field"><label for="${id('email')}">Email <span aria-hidden="true">*</span></label><input id="${id('email')}" name="email" type="email" autocomplete="email" required maxlength="254"><p class="field-error" data-for="email"></p></div>
  <div class="field"><label for="${id('company')}">Company name${corporate ? '' : ' (optional)'}</label><input id="${id('company')}" name="company" autocomplete="organization" maxlength="120"></div>
  <div class="field"><label for="${id('country')}">Country (optional)</label><input id="${id('country')}" name="country" autocomplete="country-name" maxlength="80"></div>
  <div class="field field-wide"><label for="${id('dest')}">Delivery destination (optional)</label><input id="${id('dest')}" name="destination" maxlength="160" placeholder="City / region"></div>
  <div class="field field-wide"><label for="${id('notes')}">Additional notes (optional)</label><textarea id="${id('notes')}" name="notes" rows="4" maxlength="3000" placeholder="Deadlines, quantities per size, Pantone references, delivery requirements…"></textarea></div>
  <div class="field field-wide hp" aria-hidden="true"><label for="${id('website')}">Leave this empty</label><input id="${id('website')}" name="website" tabindex="-1" autocomplete="off"></div>
  <label class="check field-wide"><input type="checkbox" name="consent" required> <span>I agree that Cravattino may store these details and contact me about this inquiry, as described in the <a href="/privacy" target="_blank" rel="noopener">privacy policy</a>.</span></label>
  <p class="field-error field-wide" data-for="consent"></p>
</div>`;
}
