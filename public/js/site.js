import { basket, count } from './basket.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function updateCount() {
  const n = count();
  for (const el of $$('[data-quote-count]')) { el.textContent = n; el.hidden = n === 0; }
}

document.addEventListener('DOMContentLoaded', () => {
  updateCount();
  document.addEventListener('basket:change', updateCount);
  window.addEventListener('storage', updateCount);

  const toggle = $('.nav-toggle');
  toggle?.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  for (const li of $$('.has-mega')) {
    const a = li.querySelector(':scope > a');
    a.addEventListener('click', (e) => {
      const small = window.matchMedia('(max-width: 1024px)').matches;
      if (small && !li.classList.contains('open')) { e.preventDefault(); $$('.has-mega.open').forEach(x => x !== li && x.classList.remove('open')); li.classList.add('open'); }
    });
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $$('.has-mega.open').forEach(x => x.classList.remove('open')); document.activeElement?.closest?.('.mega')?.parentElement?.querySelector('a')?.focus(); } });

  for (const el of $$('[data-autosubmit]')) el.addEventListener('change', () => el.form.requestSubmit ? el.form.requestSubmit() : el.form.submit());

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-quick-add]');
    if (!btn) return;
    try {
      const p = JSON.parse(btn.dataset.quickAdd);
      basket.add({ id: p.id, name: p.name, slug: p.slug, img: p.img, quantity: 1, colour: '', size: '', notes: '' });
      btn.textContent = 'Added to quotation';
      setTimeout(() => { btn.textContent = 'Add to quotation'; }, 2200);
    } catch {  }
  });

  const form = $('[data-add-form]');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const p = JSON.parse(form.dataset.product);
    const fd = new FormData(form);
    const qty = parseInt(fd.get('quantity'), 10);
    const status = form.querySelector('.form-status');
    if (!Number.isInteger(qty) || qty < 1 || qty > 100000) { status.className = 'form-status err'; status.textContent = 'Enter a quantity between 1 and 100,000.'; return; }
    basket.add({ id: p.id, name: p.name, slug: p.slug, img: p.img, quantity: qty, colour: fd.get('colour') || '', size: fd.get('size') || '', notes: (fd.get('notes') || '').slice(0, 500) });
    status.className = 'form-status ok';
    status.innerHTML = '';
    status.append('Added to your quotation. ');
    const a = document.createElement('a'); a.href = '/quote'; a.textContent = 'Review and send'; status.append(a);
  });

  for (const b of $$('.pdp-thumbs button')) b.addEventListener('click', () => {
    $('#pdp-main').src = b.dataset.src;
    $$('.pdp-thumbs button').forEach(x => x.removeAttribute('aria-current'));
    b.setAttribute('aria-current', 'true');
  });
});
