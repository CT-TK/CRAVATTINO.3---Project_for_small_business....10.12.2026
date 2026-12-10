const KEY = 'cv_quote_v1', CKEY = 'cv_collection_v1';
const mem = {};
function read(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : []; } catch { return mem[k] || []; } }
function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { mem[k] = v; } document.dispatchEvent(new CustomEvent('basket:change')); }

export const basket = {
  items: () => read(KEY),
  add(item) {
    const items = read(KEY);
    const same = items.find(i => i.id === item.id && i.colour === item.colour && i.size === item.size && !i.notes && !item.notes);
    if (same) same.quantity = Math.min(100000, same.quantity + item.quantity); else items.push({ ...item, key: crypto.randomUUID?.() || String(Date.now() + Math.random()) });
    write(KEY, items);
  },
  update(key, patch) { write(KEY, read(KEY).map(i => i.key === key ? { ...i, ...patch } : i)); },
  remove(key) { write(KEY, read(KEY).filter(i => i.key !== key)); },
  clear() { write(KEY, []); },
};
export const collection = {
  items: () => read(CKEY),
  save(items) { write(CKEY, items); },
  clear() { write(CKEY, []); },
};
export function count() { return basket.items().length + collection.items().length; }
export function csrf() { return document.querySelector('meta[name="csrf-token"]')?.content || ''; }
export function uuid() { return crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); }
