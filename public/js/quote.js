import { basket, collection } from './basket.js';
import { renderProduct, describeConfig } from './render.js';
import { readContact, clientErrors, showErrors, uploadFile, submitInquiry, confirm } from './forms.js';

const $ = (s, r = document) => r.querySelector(s);

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) (k === 'class' ? (n.className = v) : n.setAttribute(k, v));
  for (const k of kids) n.append(k);
  return n;
}

function renderBasket() {
  const host = $('[data-basket]'); if (!host) return;
  host.replaceChildren();
  const items = basket.items(), designs = collection.items();
  if (!items.length && !designs.length) {
    host.append(el('p', { class: 'muted' }, 'Your basket is empty. Add products from the catalogue or the customization studio — or describe what you need in the notes and send the form.'));
    return;
  }
  for (const it of items) {
    const qty = el('input', { class: 'qty', type: 'number', min: '1', max: '100000', value: String(it.quantity), 'aria-label': `Quantity for ${it.name}` });
    qty.addEventListener('change', () => { const q = parseInt(qty.value, 10); if (q >= 1 && q <= 100000) basket.update(it.key, { quantity: q }); else qty.value = it.quantity; });
    const rm = el('button', { type: 'button', class: 'link-btn remove' }, 'Remove'); rm.addEventListener('click', () => { basket.remove(it.key); renderBasket(); });
    const img = el('img', { src: it.img, alt: '', width: '84', height: '84', loading: 'lazy' });
    const meta = [it.colour, it.size, it.notes].filter(Boolean).join(' · ');
    host.append(el('div', { class: 'basket-item' }, img, el('div', {}, el('h3', {}, it.name), meta ? el('p', { class: 'meta' }, meta) : '', qty), rm));
  }
  designs.forEach((d, i) => {
    const thumb = el('div', { class: 'thumb-svg' }); thumb.innerHTML = renderProduct(d.config, { uid: `b${i}`, background: '#f3f1ec' });
    const lines = describeConfig(d.config).slice(0, 3).map(([k, v]) => `${k}: ${v}`).join(' · ');
    const edit = el('a', { href: '/customize#collection', class: 'link-btn' }, 'Edit in studio');
    host.append(el('div', { class: 'basket-item' }, thumb, el('div', {}, el('h3', {}, `${d.label} (customized) × ${d.quantity}`), el('p', { class: 'meta' }, lines)), edit));
    thumb.style.width = '84px';
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderBasket();
  document.addEventListener('basket:change', () => {});
  const form = $('[data-inquiry-form]'); if (!form) return;
  const kind = form.dataset.kind;
  let artworkToken = null;
  const art = form.querySelector('[data-artwork-input]');
  art?.addEventListener('change', async () => {
    const err = form.querySelector('.field-error[data-for="artwork"]'); err.textContent = ''; artworkToken = null;
    const f = art.files[0]; if (!f) return;
    art.disabled = true;
    try { const r = await uploadFile(f); artworkToken = r.token; err.textContent = ''; art.closest('.field').querySelector('.hint').textContent = `Attached: ${f.name}${r.advice ? ' — ' + r.advice : ''}`; }
    catch (e) { err.textContent = e.message; art.value = ''; }
    finally { art.disabled = false; }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const contact = readContact(form);
    const errs = clientErrors(contact);
    if (Object.keys(errs).length) { showErrors(form, errs); return; }
    showErrors(form, {});
    const industry = form.querySelector('[name=industry]')?.value;
    if (industry) contact.notes = `Industry: ${industry}\n${contact.notes}`.trim();
    contact.customerType = contact.company || kind === 'corporate' ? 'business' : 'individual';
    const items = kind === 'general' ? [] : [
      ...basket.items().map(i => ({ productId: i.id, quantity: i.quantity, colour: i.colour, size: i.size, notes: i.notes })),
      ...collection.items().map(d => ({ productId: d.productId || null, quantity: d.quantity, size: d.size, notes: d.notes, customized: true, config: d.config })),
    ];
    if (kind !== 'general' && !items.length) {
      const s = form.querySelector('.form-status'); s.className = 'form-status err';
      s.textContent = 'Your quotation basket is empty. Add at least one product, or use the contact page for a general question.';
      return;
    }
    const r = await submitInquiry(form, { kind: kind === 'general' ? 'general' : kind, contact, items, artworkToken });
    if (r) {
      if (kind !== 'general') { basket.clear(); collection.clear(); }
      form.reset(); renderBasket(); confirm(r.reference);
    }
  });
});
