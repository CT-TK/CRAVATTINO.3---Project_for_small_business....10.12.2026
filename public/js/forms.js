import { csrf, uuid } from './basket.js';

const NAME = /^[\p{L}\p{M}][\p{L}\p{M}' .-]{0,59}$/u;
const EMAIL = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,180}\.[A-Za-z]{2,24}$/;

export function readContact(form) {
  const fd = new FormData(form);
  const g = (k) => String(fd.get(k) || '').trim();
  return { firstName: g('firstName'), lastName: g('lastName'), phone: g('phone'), email: g('email'), company: g('company'), country: g('country'), destination: g('destination'), notes: g('notes'), consent: fd.get('consent') === 'on' };
}

export function clientErrors(c) {
  const e = {};
  if (!NAME.test(c.firstName)) e.firstName = 'Please enter your first name.';
  if (!NAME.test(c.lastName)) e.lastName = 'Please enter your surname.';
  const phone = c.phone.replace(/[\s().-]/g, '').replace(/^00/, '+');
  if (!/^\+[1-9]\d{6,14}$/.test(phone)) e.phone = 'Please enter a phone number including the country code, e.g. +961 3 123 456.';
  if (!EMAIL.test(c.email)) e.email = 'Please enter a valid email address.';
  if (!c.consent) e.consent = 'Please confirm that Cravattino may contact you about this inquiry.';
  return e;
}

document.addEventListener('input', (e) => {
  const f = e.target.closest?.('.field'); if (!f || !f.classList.contains('invalid')) return;
  f.classList.remove('invalid'); const p = f.querySelector('.field-error'); if (p) p.textContent = '';
});
document.addEventListener('change', (e) => { if (e.target.name === 'consent' && e.target.checked) { const p = e.target.form?.querySelector('.field-error[data-for="consent"]'); if (p) p.textContent = ''; } });

export function showErrors(form, errors) {
  for (const p of form.querySelectorAll('.field-error[data-for]')) { p.textContent = ''; p.closest('.field')?.classList.remove('invalid'); }
  let first = null;
  for (const [k, msg] of Object.entries(errors || {})) {
    const p = form.querySelector(`.field-error[data-for="${CSS.escape(k)}"]`);
    if (p) { p.textContent = msg; p.closest('.field')?.classList.add('invalid'); first ||= p.closest('.field')?.querySelector('input,select,textarea') || p; }
  }
  first?.focus?.();
  return first;
}

export async function uploadFile(file) {
  if (file.size > 10 * 1024 * 1024) throw new Error('File is too large (maximum 10 MB).');
  const fd = new FormData(); fd.append('file', file);
  const res = await fetch('/api/uploads', { method: 'POST', body: fd, headers: { 'x-csrf-token': csrf() }, credentials: 'same-origin' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Upload failed. Please try again.');
  return data;
}

export async function submitInquiry(form, payload) {
  const btn = form.querySelector('[data-submit]');
  const status = form.querySelector('.form-status');
  status.className = 'form-status'; status.textContent = '';
  form.dataset.key ||= uuid();
  btn.disabled = true; const label = btn.textContent; btn.textContent = 'Sending…';
  try {
    const body = { ...payload, idempotencyKey: form.dataset.key, ts: form.querySelector('[name=ts]')?.value, website: form.querySelector('[name=website]')?.value || '', turnstileToken: form.querySelector('[name="cf-turnstile-response"]')?.value };
    const res = await fetch('/api/inquiries', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrf() }, body: JSON.stringify(body), credentials: 'same-origin' });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok && data.reference) { delete form.dataset.key; return data; }
    if (data.errors) { showErrors(form, data.errors); status.className = 'form-status err'; status.textContent = Object.values(data.errors)[0] || 'Please check the highlighted fields.'; }
    else { status.className = 'form-status err'; status.textContent = data.error || 'Your inquiry could not be sent. Please try again.'; }
    return null;
  } catch {
    status.className = 'form-status err'; status.textContent = 'Connection problem — your inquiry was not sent yet. Check your connection and press the button again.';
    return null;
  } finally { btn.disabled = false; btn.textContent = label; }
}

export function confirm(reference) {
  const m = document.querySelector('[data-confirm]');
  m.querySelector('[data-ref]').textContent = reference;
  m.hidden = false;
  m.querySelector('a,button')?.focus();
}
