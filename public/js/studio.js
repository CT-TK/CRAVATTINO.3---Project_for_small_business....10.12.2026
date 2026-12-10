import { PRODUCTS, PATTERNS, METAL_FINISHES, renderProduct, describeConfig, normalizeConfig, availableZones, patternSwatch } from './render.js';
import { collection } from './basket.js';
import { readContact, clientErrors, showErrors, uploadFile, submitInquiry, confirm } from './forms.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const data = JSON.parse($('#studio-data')?.textContent || '{}');
const PALETTE = ['#16213a', '#1d2a44', '#123a5c', '#3c5677', '#b8cbe0', '#f4f4f2', '#ffffff', '#c9ccd1', '#7a7f88', '#2b2f36', '#111318', '#7a1f33', '#a3242f', '#c8a24a', '#2f4a3a', '#59603d', '#3a2618', '#8a5a35', '#c2b08e', '#e9c9cf'];

let state = null;
state = fresh('necktie');
let editing = null;

function fresh(type) {
  const d = PRODUCTS[type];
  return { type, productId: null, colors: { ...d.defaults }, pattern: 'solid', variants: Object.fromEntries(Object.entries(d.variants).map(([k, v]) => [k, Object.keys(v.options)[0]])), metal: d.metal ? d.defaultMetal : null, logo: state?.logo ? { ...state.logo, placement: null } : null, view: 'front', quantity: 1, size: '', notes: '' };
}
const cfg = () => normalizeConfig({ type: state.type, colors: state.colors, pattern: state.pattern, variants: state.variants, metal: state.metal, view: state.view === 'detail' ? 'front' : state.view, logo: state.logo && state.logo.href ? { ...state.logo } : null });

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (v == null || v === false) continue; if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v); }
  for (const k of kids) if (k != null) n.append(k);
  return n;
}

function renderPreview() {
  const c = cfg();
  const def = PRODUCTS[c.type];
  const zone = c.logo && def.zones[c.logo.placement];
  if (state.view === 'detail' && !(zone && !zone.repeat)) state.view = 'front';
  if (zone && state.view !== 'detail' && zone.view !== state.view) state.view = zone.view;
  const showView = state.view === 'detail' ? (zone?.view || 'front') : state.view;
  $('[data-preview]').innerHTML = renderProduct({ ...c, view: showView }, { uid: 'st', guides: true, detail: state.view === 'detail', title: `${def.label} preview` });
  const views = [...def.views]; if (zone && !zone.repeat) views.push('detail');
  const seg = $('[data-views]'); seg.replaceChildren();
  for (const v of views) seg.append(el('button', { type: 'button', role: 'radio', 'aria-checked': String(state.view === v), onclick: () => { state.view = v; renderPreview(); } }, { front: 'Front', back: 'Back', detail: 'Logo close-up' }[v]));
}

function goto(step) {
  for (const s of $$('[data-step]')) s.hidden = s.dataset.step !== step;
  $$('[data-step-btn]').forEach(b => b.dataset.stepBtn === step ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  if (step === 'review') renderSummary();
  if (step === 'logo') renderLogoControls();
  const panel = $('.studio-panel'); if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderTypes() {
  for (const b of $$('[data-type]')) b.setAttribute('aria-pressed', String(b.dataset.type === state.type));
  const sel = $('[data-base-product]'); sel.replaceChildren(el('option', { value: '' }, 'Generic — Cravattino will advise'));
  for (const p of (data.products || []).filter(p => p.type === state.type)) sel.append(el('option', { value: String(p.id), selected: state.productId === p.id }, p.name));
}
function chooseType(type) {
  if (!PRODUCTS[type]) return;
  const logo = state.logo;
  state = fresh(type); state.logo = logo ? { ...logo, placement: availableZones(type, state.variants)[0] || null } : null;
  renderAll();
}
function chooseBase(id) {
  const p = (data.products || []).find(x => x.id === id);
  state.productId = p ? p.id : null;
  if (p?.render?.type === state.type) {
    const r = normalizeConfig(p.render);
    state.colors = { ...r.colors }; state.pattern = r.pattern; state.variants = { ...r.variants }; if (r.metal) state.metal = r.metal;
  }
  renderAll();
}

function colourControl(key, label) {
  const wrap = el('div', { class: 'ctl' });
  const val = el('span', { class: 'val' }, state.colors[key].toUpperCase());
  wrap.append(el('div', { class: 'ctl-head' }, el('span', {}, label), val));
  const row = el('div', { class: 'swatch-row', role: 'group', 'aria-label': label });
  const set = (hex) => { state.colors[key] = hex.toLowerCase(); val.textContent = hex.toUpperCase(); picker.value = hex; text.value = hex.toUpperCase(); row.querySelectorAll('.sw-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.hex === state.colors[key]))); renderPreview(); };
  for (const hex of PALETTE) {
    const b = el('button', { type: 'button', class: 'sw-btn', 'data-hex': hex, 'aria-pressed': String(hex === state.colors[key]), 'aria-label': `${label}: ${hex}`, onclick: () => set(hex) });
    b.style.background = hex; row.append(b);
  }
  const picker = el('input', { type: 'color', value: state.colors[key], 'aria-label': `${label}: custom colour` });
  picker.addEventListener('input', () => set(picker.value));
  const text = el('input', { type: 'text', value: state.colors[key].toUpperCase(), maxlength: '7', 'aria-label': `${label}: HEX code`, spellcheck: 'false' });
  text.addEventListener('change', () => { let v = text.value.trim(); if (!v.startsWith('#')) v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) set(v); else text.value = state.colors[key].toUpperCase(); });
  row.append(el('span', { class: 'hex-input' }, picker, text));
  wrap.append(row);
  return wrap;
}
function optGroup(label, options, current, onPick, valLabel) {
  const wrap = el('div', { class: 'ctl' });
  wrap.append(el('div', { class: 'ctl-head' }, el('span', {}, label), el('span', { class: 'val' }, valLabel || '')));
  const row = el('div', { class: 'opt-row', role: 'group', 'aria-label': label });
  for (const [k, l] of options) row.append(el('button', { type: 'button', class: 'opt', 'aria-pressed': String(k === current), onclick: () => onPick(k) }, l));
  wrap.append(row); return wrap;
}
function renderDesign() {
  const def = PRODUCTS[state.type];
  const cc = $('[data-color-controls]'); cc.replaceChildren(...Object.entries(def.colors).map(([k, l]) => colourControl(k, l)));
  const mc = $('[data-metal-controls]'); mc.replaceChildren();
  if (def.metal) mc.append(optGroup(def.metalLabel, Object.entries(METAL_FINISHES).map(([k, v]) => [k, v.label]), state.metal, (k) => { state.metal = k; renderDesign(); renderPreview(); }));
  const pc = $('[data-pattern-controls]'); pc.replaceChildren();
  if (def.patterns.length > 1) {
    const wrap = el('div', { class: 'ctl' }, el('div', { class: 'ctl-head' }, el('span', {}, 'Pattern'), el('span', { class: 'val' }, PATTERNS[state.pattern])));
    const row = el('div', { class: 'swatch-row', role: 'group', 'aria-label': 'Pattern' });
    const base = state.colors.main || state.colors.tie || '#1d2a44', ink = state.colors.pattern || state.colors.tiepattern || state.colors.secondary || '#c9ccd1';
    for (const p of def.patterns) { const b = el('button', { type: 'button', class: 'pattern-btn', 'aria-pressed': String(p === state.pattern), 'aria-label': PATTERNS[p], title: PATTERNS[p], onclick: () => { state.pattern = p; renderDesign(); renderPreview(); } }); b.innerHTML = patternSwatch(p, base, ink, 'pp'); row.append(b); }
    wrap.append(row); pc.append(wrap);
  }
  const vc = $('[data-variant-controls]'); vc.replaceChildren();
  for (const [k, v] of Object.entries(def.variants)) vc.append(optGroup(v.label, Object.entries(v.options), state.variants[k], (opt) => {
    state.variants[k] = opt;
    if (state.logo && !availableZones(state.type, state.variants).includes(state.logo.placement)) state.logo.placement = availableZones(state.type, state.variants)[0] || null;
    renderDesign(); renderPreview();
  }));
}

function renderLogoControls() {
  const has = Boolean(state.logo?.href);
  $('[data-logo-empty]').hidden = has; $('[data-logo-loaded]').hidden = !has; $('[data-logo-controls]').hidden = !has;
  if (!has) return;
  $('[data-logo-thumb]').src = state.logo.href;
  $('[data-logo-name]').textContent = state.logo.name || 'Your logo';
  $('[data-logo-meta]').textContent = `${state.logo.width}×${state.logo.height}px · ${state.logo.transparent ? 'transparent background' : 'no transparency detected'}`;
  const def = PRODUCTS[state.type];
  const zones = availableZones(state.type, state.variants);
  if (!zones.includes(state.logo.placement)) state.logo.placement = zones[0];
  const pl = $('[data-placements]'); pl.replaceChildren();
  for (const z of zones) {
    const zd = def.zones[z];
    pl.append(el('button', { type: 'button', class: 'opt', 'aria-pressed': String(z === state.logo.placement), onclick: () => { state.logo.placement = z; state.logo.dx = 0; state.logo.dy = 0; renderLogoControls(); renderPreview(); } }, zd.label, zd.confirm ? el('span', { class: 'tag-confirm' }, 'Subject to supplier confirmation') : null));
  }
  const zd = def.zones[state.logo.placement];
  $('[data-logo-scale]').value = Math.round(state.logo.scale * 100);
  $('[data-scale-val]').textContent = `${Math.round(state.logo.scale * 100)}%`;
  $('[data-nudge]').hidden = Boolean(zd?.repeat);
  $('[data-placement-note]').textContent = zd ? `Method: ${zd.method}.${zd.confirm ? ' This placement depends on our manufacturing partner and will be confirmed with your quotation.' : ''}` : '';
}
async function handleFile(file) {
  const err = $('[data-logo-error]'); err.textContent = '';
  if (!file) return;
  if (!/\.(png|jpe?g|webp|svg)$/i.test(file.name)) { err.textContent = 'Please upload a PNG (preferred), JPG, WebP or SVG file. PDF files can be attached on the quotation page.'; return; }
  const dz = $('[data-dropzone]'); dz.classList.add('busy');
  try {
    const r = await uploadFile(file);
    if (!r.previewUrl) throw new Error('This file cannot be previewed. Please upload a PNG, JPG, WebP or SVG.');
    state.logo = { token: r.token, href: r.previewUrl, aspect: r.width / r.height, width: r.width, height: r.height, transparent: r.transparent, name: file.name.slice(0, 80), placement: availableZones(state.type, state.variants)[0], scale: 0.85, dx: 0, dy: 0 };
    if (r.advice) err.textContent = r.advice;
    renderLogoControls(); renderPreview();
  } catch (e) { err.textContent = e.message; }
  finally { dz.classList.remove('busy'); $('[data-logo-input]').value = ''; }
}

function renderSummary() {
  const c = cfg();
  const host = $('[data-summary]'); host.replaceChildren();
  const dl = el('dl');
  for (const [k, v] of describeConfig(c)) {
    const dd = el('dd');
    if (/^#[0-9A-F]{6}$/i.test(v)) { const chip = el('span', { class: 'chipcol' }); chip.style.background = v; dd.append(chip); }
    dd.append(v);
    dl.append(el('div', { class: 'row' }, el('dt', {}, k), dd));
  }
  if (state.logo?.href) { const img = el('img', { class: 'logo-mini', src: state.logo.href, alt: 'Logo preview' }); dl.append(el('div', { class: 'row' }, el('dt', {}, 'Logo preview'), el('dd', {}, img))); }
  const base = (data.products || []).find(p => p.id === state.productId);
  dl.append(el('div', { class: 'row' }, el('dt', {}, 'Base product'), el('dd', {}, base ? base.name : 'Generic — Cravattino will advise')));
  host.append(dl);
  $('[data-add-collection]').textContent = editing != null ? 'Update in collection' : 'Save to collection';
}

function saveToCollection() {
  const qty = parseInt($('[data-qty]').value, 10);
  if (!Number.isInteger(qty) || qty < 1 || qty > 100000) { $('[data-qty]').focus(); $('[data-qty]').setCustomValidity('Enter a quantity between 1 and 100,000.'); $('[data-qty]').reportValidity(); return; }
  $('[data-qty]').setCustomValidity('');
  const c = cfg();
  const item = { label: PRODUCTS[c.type].label, productId: state.productId, quantity: qty, size: $('[data-size]').value.trim().slice(0, 40), notes: $('[data-item-notes]').value.trim().slice(0, 1000),
    config: { ...c, view: 'front', logo: c.logo ? { ...c.logo, token: state.logo.token, name: state.logo.name, width: state.logo.width, height: state.logo.height, transparent: state.logo.transparent } : null } };
  const items = collection.items();
  if (editing != null && items[editing]) items[editing] = item; else items.push(item);
  collection.save(items); editing = null;
  renderCollection();
  $('#coll-h').scrollIntoView({ behavior: 'smooth' });
}
function loadDesign(i) {
  const d = collection.items()[i]; if (!d) return;
  const c = normalizeConfig(d.config);
  state = { type: c.type, productId: d.productId, colors: { ...c.colors }, pattern: c.pattern, variants: { ...c.variants }, metal: c.metal, view: 'front', quantity: d.quantity, size: d.size || '', notes: d.notes || '',
    logo: d.config.logo ? { ...d.config.logo, href: d.config.logo.href } : null };
  editing = i;
  $('[data-qty]').value = d.quantity; $('[data-size]').value = d.size || ''; $('[data-item-notes]').value = d.notes || '';
  renderAll(); goto('design');
  $('.studio').scrollIntoView({ behavior: 'smooth' });
}
function renderCollection() {
  const items = collection.items();
  const host = $('[data-collection]'); host.replaceChildren();
  $('.studio-send').hidden = items.length === 0;
  if (!items.length) { host.append(el('p', { class: 'muted' }, 'No products saved yet. Configure a product above and choose “Save to collection”.')); return; }
  items.forEach((d, i) => {
    const thumb = el('div', { class: 'thumb' }); thumb.innerHTML = renderProduct(d.config, { uid: `c${i}` });
    const lines = describeConfig(d.config).filter(([k]) => !/size$/i.test(k)).slice(1, 4).map(([k, v]) => `${k}: ${v}`).join(' · ');
    host.append(el('article', { class: `coll-item${editing === i ? ' editing' : ''}` }, thumb, el('h3', {}, `${d.label} × ${d.quantity}`), el('p', {}, lines), d.notes ? el('p', {}, d.notes) : null,
      el('div', { class: 'coll-actions' },
        el('button', { type: 'button', class: 'link-btn', onclick: () => loadDesign(i) }, 'Edit'),
        el('button', { type: 'button', class: 'link-btn', onclick: () => { const it = collection.items(); it.splice(i + 1, 0, structuredClone(it[i])); collection.save(it); renderCollection(); } }, 'Duplicate'),
        el('button', { type: 'button', class: 'link-btn', onclick: () => { const it = collection.items(); it.splice(i, 1); collection.save(it); if (editing === i) editing = null; renderCollection(); } }, 'Remove'))));
  });
}

function renderAll() { renderTypes(); renderDesign(); renderLogoControls(); renderPreview(); }

document.addEventListener('DOMContentLoaded', () => {
  if (!$('[data-studio]')) return;
  if (data.preset?.type) { state = fresh(data.preset.type); if (data.preset.productId) { renderAll(); chooseBase(data.preset.productId); } }
  renderAll(); renderCollection();
  $$('[data-type]').forEach(b => b.addEventListener('click', () => chooseType(b.dataset.type)));
  $('[data-base-product]').addEventListener('change', (e) => chooseBase(Number(e.target.value) || null));
  $$('[data-goto]').forEach(b => b.addEventListener('click', () => goto(b.dataset.goto)));
  $$('[data-step-btn]').forEach(b => b.addEventListener('click', () => goto(b.dataset.stepBtn)));
  const input = $('[data-logo-input]'), dz = $('[data-dropzone]');
  input.addEventListener('change', () => handleFile(input.files[0]));
  dz.addEventListener('click', (e) => { if (!e.target.closest('button,label,input')) input.click(); });
  dz.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === dz) { e.preventDefault(); input.click(); } });
  ['dragenter', 'dragover'].forEach(t => dz.addEventListener(t, (e) => { e.preventDefault(); dz.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach(t => dz.addEventListener(t, (e) => { e.preventDefault(); dz.classList.remove('drag'); }));
  dz.addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0]));
  $('[data-logo-remove]').addEventListener('click', () => { state.logo = null; renderLogoControls(); renderPreview(); });
  $('[data-logo-scale]').addEventListener('input', (e) => { if (!state.logo) return; state.logo.scale = Number(e.target.value) / 100; $('[data-scale-val]').textContent = `${e.target.value}%`; renderPreview(); });
  $$('[data-nudge-dir]').forEach(b => b.addEventListener('click', () => {
    if (!state.logo) return;
    const d = b.dataset.nudgeDir, s = 0.2;
    if (d === 'reset') { state.logo.dx = 0; state.logo.dy = 0; }
    state.logo.dx = Math.max(-1, Math.min(1, (state.logo.dx || 0) + (d === 'left' ? -s : d === 'right' ? s : 0)));
    state.logo.dy = Math.max(-1, Math.min(1, (state.logo.dy || 0) + (d === 'up' ? -s : d === 'down' ? s : 0)));
    renderPreview();
  }));
  $('[data-add-collection]').addEventListener('click', saveToCollection);
  $('[data-new-design]').addEventListener('click', () => { editing = null; state = fresh(state.type); $('[data-qty]').value = 1; $('[data-size]').value = ''; $('[data-item-notes]').value = ''; renderAll(); goto('product'); $('.studio').scrollIntoView({ behavior: 'smooth' }); });

  const form = $('.studio-send');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const contact = readContact(form);
    const errs = clientErrors(contact);
    if (Object.keys(errs).length) { showErrors(form, errs); return; }
    showErrors(form, {});
    contact.customerType = contact.company ? 'business' : 'individual';
    const items = collection.items().map(d => ({ productId: d.productId || null, quantity: d.quantity, size: d.size, notes: d.notes, customized: true, config: d.config }));
    if (!items.length) return;
    const r = await submitInquiry(form, { kind: 'customization', contact, items });
    if (r) { collection.clear(); form.reset(); renderCollection(); confirm(r.reference); }
  });
});
