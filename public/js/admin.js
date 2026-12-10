document.addEventListener('DOMContentLoaded', () => {
  for (const el of document.querySelectorAll('.sw[data-color]')) if (/^#[0-9a-f]{6}$/i.test(el.dataset.color)) el.style.background = el.dataset.color;
  for (const f of document.querySelectorAll('form[data-confirm-msg]')) f.addEventListener('submit', (e) => { if (!window.confirm(f.dataset.confirmMsg)) e.preventDefault(); });
});
