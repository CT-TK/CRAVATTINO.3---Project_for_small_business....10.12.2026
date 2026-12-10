export const METAL_FINISHES = {
  silver:   { label: 'Polished silver', stops: ['#f4f5f7', '#b9bcc2', '#e9eaec', '#8d9097'] },
  gold:     { label: 'Gold tone',       stops: ['#f6e3a6', '#c8a24a', '#f1d98e', '#8a6a22'] },
  gunmetal: { label: 'Gunmetal',        stops: ['#8a8e95', '#4a4d52', '#6f737a', '#2c2e31'] },
  black:    { label: 'Matte black',     stops: ['#3a3a3c', '#1d1d1f', '#2c2c2e', '#111112'] },
  brass:    { label: 'Antique brass',   stops: ['#d9bd8a', '#a8834d', '#c9a874', '#6e5330'] },
  rose:     { label: 'Rose gold',       stops: ['#f2cdbd', '#c48f7a', '#e7b8a4', '#8f5e4c'] },
};

export const PATTERNS = {
  solid: 'Solid', stripes: 'Regimental stripe', dots: 'Polka dot', geometric: 'Geometric',
  floral: 'Floral', paisley: 'Paisley', plaid: 'Plaid', herringbone: 'Herringbone',
};

export const PRODUCTS = {
  necktie: {
    label: 'Necktie', group: 'Neckwear',
    colors: { main: 'Main fabric', secondary: 'Secondary colour', pattern: 'Pattern colour' },
    defaults: { main: '#1d2a44', secondary: '#8a1f2d', pattern: '#c9ccd1' },
    patterns: ['solid', 'stripes', 'dots', 'geometric', 'floral', 'paisley', 'plaid', 'herringbone'],
    variants: { width: { label: 'Blade width', options: { standard: 'Standard (approx. 8 cm)', slim: 'Slim (approx. 6 cm)', skinny: 'Skinny (approx. 5 cm)' } } },
    zones: {
      lower:  { label: 'Lower tie (single logo)', view: 'front', x: 300, y: 428, w: 66, h: 60, method: 'Woven or embroidered' },
      upper:  { label: 'Upper tie (small logo)',  view: 'front', x: 300, y: 205, w: 30, h: 28, method: 'Embroidered' },
      repeat: { label: 'Repeated logo pattern',   view: 'front', repeat: true, w: 34, h: 30, method: 'Woven or printed' },
      label:  { label: 'Back label',              view: 'back',  x: 300, y: 330, w: 52, h: 34, method: 'Branded woven label' },
    },
    methods: ['Woven logo', 'Printed design', 'Embroidered logo', 'Branded label'],
    views: ['front', 'back'],
  },
  bowtie: {
    label: 'Bow tie', group: 'Neckwear',
    colors: { main: 'Main colour', secondary: 'Secondary colour (knot)', pattern: 'Pattern colour' },
    defaults: { main: '#111318', secondary: '#111318', pattern: '#c9ccd1' },
    patterns: ['solid', 'stripes', 'dots', 'geometric', 'floral', 'paisley', 'plaid'],
    variants: { shape: { label: 'Shape', options: { butterfly: 'Butterfly', diamond: 'Diamond point', batwing: 'Slim / batwing' } },
                fastening: { label: 'Construction', options: { pretied: 'Pre-tied, adjustable', selftie: 'Self-tie' } } },
    zones: {
      wing:   { label: 'Wing (small logo)',     view: 'front', x: 408, y: 300, w: 46, h: 40, method: 'Embroidered', confirm: true },
      repeat: { label: 'Repeated logo pattern', view: 'front', repeat: true, w: 30, h: 26, method: 'Woven or printed' },
    },
    methods: ['Woven logo', 'Printed design', 'Embroidered logo'],
    views: ['front'],
  },
  shirt: {
    label: 'Shirt', group: 'Shirts',
    colors: { main: 'Shirt colour', collar: 'Collar colour', cuff: 'Cuff colour', button: 'Button colour' },
    defaults: { main: '#f4f4f2', collar: '#f4f4f2', cuff: '#f4f4f2', button: '#e9e6df' },
    patterns: ['solid', 'stripes', 'plaid', 'herringbone'],
    variants: {
      collar: { label: 'Collar', options: { spread: 'Spread', cutaway: 'Cutaway', buttondown: 'Button-down', mandarin: 'Mandarin' } },
      sleeve: { label: 'Sleeve', options: { long: 'Long sleeve', short: 'Short sleeve' } },
    },
    zones: {
      leftchest:  { label: 'Left chest',  view: 'front', x: 372, y: 238, w: 58, h: 42, method: 'Embroidered logo' },
      rightchest: { label: 'Right chest', view: 'front', x: 228, y: 238, w: 58, h: 42, method: 'Embroidered logo', confirm: true },
      sleeve:     { label: 'Sleeve',      view: 'front', x: 112, y: 232, w: 34, h: 30, method: 'Embroidered logo', confirm: true, longOnly: false },
      backyoke:   { label: 'Back yoke',   view: 'back',  x: 300, y: 168, w: 120, h: 54, method: 'Printed or embroidered', confirm: true },
    },
    methods: ['Embroidered logo', 'Printed design', 'Branded label', 'Custom fabric'],
    views: ['front', 'back'],
  },
  belt: {
    label: 'Belt', group: 'Belts',
    colors: { leather: 'Leather colour', stitch: 'Stitching colour' },
    defaults: { leather: '#2a1c14', stitch: '#c8b49a' },
    metal: true, metalLabel: 'Buckle finish', defaultMetal: 'silver',
    patterns: ['solid'],
    variants: {
      buckle: { label: 'Buckle type', options: { frame: 'Frame & prong', plate: 'Plate buckle', automatic: 'Automatic / ratchet' } },
      width: { label: 'Strap width', options: { w30: 'Dress (approx. 30 mm)', w35: 'Classic (approx. 35 mm)', w40: 'Casual (approx. 40 mm)' } },
    },
    zones: {
      buckle: { label: 'Buckle engraving', view: 'front', x: 168, y: 300, w: 58, h: 40, method: 'Laser engraving', engrave: true, needsBuckle: ['plate', 'automatic'] },
      plate:  { label: 'Logo plate',       view: 'front', x: 168, y: 300, w: 64, h: 44, method: 'Custom logo plate', plate: true, needsBuckle: ['plate'] },
      strap:  { label: 'Embossed strap tip', view: 'front', x: 470, y: 300, w: 60, h: 26, method: 'Heat embossing', engrave: true, confirm: true },
    },
    methods: ['Engraved buckle', 'Custom logo plate', 'Embossing'],
    views: ['front'], frame: 1.12,
  },
  buckle: {
    label: 'Belt buckle', group: 'Belts',
    colors: {}, defaults: {}, metal: true, metalLabel: 'Metal finish', defaultMetal: 'silver',
    patterns: ['solid'],
    variants: { shape: { label: 'Shape', options: { rect: 'Rectangular plate', rounded: 'Rounded plate', oval: 'Oval plate' } } },
    zones: { face: { label: 'Buckle face', view: 'front', x: 300, y: 300, w: 220, h: 120, method: 'Laser engraving or logo plate', engrave: true } },
    methods: ['Engraved buckle', 'Custom logo plate'],
    views: ['front'],
  },
  pocketsquare: {
    label: 'Pocket square', group: 'Accessories',
    colors: { main: 'Main colour', secondary: 'Hem / border colour', pattern: 'Pattern colour' },
    defaults: { main: '#f2efe8', secondary: '#1d2a44', pattern: '#1d2a44' },
    patterns: ['solid', 'dots', 'geometric', 'floral', 'paisley', 'plaid'],
    variants: {},
    zones: {
      corner: { label: 'Corner branding', view: 'front', x: 392, y: 392, w: 64, h: 54, method: 'Embroidered or printed' },
      repeat: { label: 'Repeated pattern', view: 'front', repeat: true, w: 40, h: 34, method: 'Printed' },
    },
    methods: ['Printed design', 'Embroidered logo', 'Custom fabric'],
    views: ['front'],
  },
  scarf: {
    label: 'Scarf', group: 'Accessories',
    colors: { main: 'Main colour', secondary: 'Border colour', pattern: 'Pattern colour' },
    defaults: { main: '#1d2a44', secondary: '#b9bcc2', pattern: '#b9bcc2' },
    patterns: ['solid', 'stripes', 'dots', 'geometric', 'floral', 'paisley'],
    variants: { size: { label: 'Format', options: { square: 'Square neckerchief', long: 'Long scarf' } } },
    zones: {
      corner: { label: 'Corner branding', view: 'front', x: 400, y: 400, w: 70, h: 58, method: 'Printed or embroidered' },
      center: { label: 'Centre motif',    view: 'front', x: 300, y: 300, w: 120, h: 100, method: 'Printed design' },
      repeat: { label: 'Repeated pattern', view: 'front', repeat: true, w: 40, h: 34, method: 'Printed' },
    },
    methods: ['Printed design', 'Embroidered logo', 'Custom fabric'],
    views: ['front'],
  },
  cufflinks: {
    label: 'Cufflinks', group: 'Accessories',
    colors: { main: 'Face / enamel colour' },
    defaults: { main: '#1d2a44' },
    metal: true, metalLabel: 'Metal finish', defaultMetal: 'silver',
    patterns: ['solid'],
    variants: { shape: { label: 'Face shape', options: { round: 'Round', square: 'Square', oval: 'Oval' } } },
    zones: { face: { label: 'Cufflink face', view: 'front', x: 210, y: 270, w: 82, h: 82, method: 'Engraving or enamel print', both: true } },
    methods: ['Engraved', 'Printed enamel'],
    views: ['front'], frame: 1.2,
  },
  tieclip: {
    label: 'Tie bar', group: 'Accessories',
    colors: {}, defaults: {}, metal: true, metalLabel: 'Metal finish', defaultMetal: 'silver',
    patterns: ['solid'], variants: {},
    zones: { bar: { label: 'Bar engraving', view: 'front', x: 300, y: 300, w: 170, h: 30, method: 'Laser engraving', engrave: true } },
    methods: ['Engraved'],
    views: ['front'], frame: 1.45,
  },
  uniform: {
    label: 'Uniform set (shirt + tie)', group: 'Uniforms',
    colors: { main: 'Shirt colour', collar: 'Collar colour', button: 'Button colour', tie: 'Tie colour', tiepattern: 'Tie pattern colour' },
    defaults: { main: '#eef1f5', collar: '#eef1f5', button: '#e9e6df', tie: '#1d2a44', tiepattern: '#c9ccd1' },
    patterns: ['solid', 'stripes', 'dots', 'geometric'],
    patternTarget: 'tie',
    variants: { sleeve: { label: 'Sleeve', options: { long: 'Long sleeve', short: 'Short sleeve' } } },
    zones: {
      leftchest: { label: 'Shirt left chest', view: 'front', x: 380, y: 238, w: 54, h: 40, method: 'Embroidered logo' },
      tie:       { label: 'Tie (lower blade)', view: 'front', x: 300, y: 432, w: 40, h: 36, method: 'Woven or embroidered' },
    },
    methods: ['Embroidered logo', 'Woven logo', 'Branded label'],
    views: ['front'],
  },
  giftbox: {
    label: 'Gift box', group: 'Gift Sets',
    colors: { main: 'Box colour', secondary: 'Ribbon colour' },
    defaults: { main: '#111318', secondary: '#7a1e2c' },
    patterns: ['solid'],
    variants: { contents: { label: 'Contents', options: { tiesquare: 'Tie + pocket square', tiecuff: 'Tie + cufflinks', beltwallet: 'Belt + wallet' } } },
    zones: { lid: { label: 'Lid branding', view: 'front', x: 300, y: 214, w: 120, h: 60, method: 'Foil-stamped or printed packaging', confirm: true } },
    methods: ['Personalized packaging'],
    views: ['front'],
  },
};

const EXTRA_TYPES = ['ascot', 'suspenders', 'wallet', 'cardholder', 'lapelpin', 'apron', 'keychain', 'collarstays', 'studs', 'tiechain', 'boutonniere', 'tiepin'];

const HEX = /^#[0-9a-fA-F]{6}$/;
const SAFE_HREF = /^(data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+|\/api\/uploads\/[a-f0-9]{48}\/preview)$/;

export function isHex(v) { return typeof v === 'string' && HEX.test(v); }
function col(v, fallback) { return isHex(v) ? v.toLowerCase() : fallback; }
function num(v, min, max, d) { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; }
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  r = f(r); g = f(g); b = f(b);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function luminance(hex) { const n = parseInt(hex.slice(1), 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }

export function normalizeConfig(input = {}) {
  const type = Object.hasOwn(PRODUCTS, input.type) || EXTRA_TYPES.includes(input.type) ? input.type : 'necktie';
  const def = PRODUCTS[type] || { colors: {}, defaults: {}, patterns: ['solid'], variants: {}, zones: {}, views: ['front'] };
  const colors = {};
  for (const k of Object.keys(def.colors)) colors[k] = col(input.colors?.[k], def.defaults[k]);
  const pattern = def.patterns.includes(input.pattern) ? input.pattern : 'solid';
  const variants = {};
  for (const [k, v] of Object.entries(def.variants)) {
    const opts = Object.keys(v.options);
    variants[k] = opts.includes(input.variants?.[k]) ? input.variants[k] : opts[0];
  }
  const metal = def.metal ? (Object.hasOwn(METAL_FINISHES, input.metal) ? input.metal : def.defaultMetal) : null;
  let logo = null;
  if (input.logo && typeof input.logo === 'object') {
    const zones = availableZones(type, variants);
    const placement = zones.includes(input.logo.placement) ? input.logo.placement : zones[0];
    if (placement) {
      logo = {
        placement,
        scale: num(input.logo.scale, 0.4, 1, 0.85),
        dx: num(input.logo.dx, -1, 1, 0), dy: num(input.logo.dy, -1, 1, 0),
        aspect: num(input.logo.aspect, 0.05, 20, 1),
        href: typeof input.logo.href === 'string' && SAFE_HREF.test(input.logo.href) ? input.logo.href : null,
        token: typeof input.logo.token === 'string' && /^[a-f0-9]{48}$/.test(input.logo.token) ? input.logo.token : null,
      };
    }
  }
  const view = def.views.includes(input.view) ? input.view : 'front';
  return { type, colors, pattern, variants, metal, logo, view };
}

export function availableZones(type, variants = {}) {
  const def = PRODUCTS[type]; if (!def) return [];
  return Object.entries(def.zones).filter(([, z]) => !z.needsBuckle || z.needsBuckle.includes(variants.buckle)).map(([k]) => k);
}


function patternDef(id, kind, base, ink, scale = 1) {
  const s = (n) => +(n * scale).toFixed(2);
  switch (kind) {
    case 'stripes': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s(34)}" height="${s(34)}" patternTransform="rotate(-38)"><rect width="${s(34)}" height="${s(34)}" fill="${base}"/><rect y="0" width="${s(34)}" height="${s(7)}" fill="${ink}"/><rect y="${s(11)}" width="${s(34)}" height="${s(2.2)}" fill="${ink}" opacity=".75"/></pattern>`;
    case 'dots': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s(22)}" height="${s(22)}"><rect width="${s(22)}" height="${s(22)}" fill="${base}"/><circle cx="${s(5.5)}" cy="${s(5.5)}" r="${s(2.6)}" fill="${ink}"/><circle cx="${s(16.5)}" cy="${s(16.5)}" r="${s(2.6)}" fill="${ink}"/></pattern>`;
    case 'geometric': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s(26)}" height="${s(26)}"><rect width="${s(26)}" height="${s(26)}" fill="${base}"/><path d="M${s(13)} ${s(4)} L${s(22)} ${s(13)} L${s(13)} ${s(22)} L${s(4)} ${s(13)}Z" fill="none" stroke="${ink}" stroke-width="${s(1.6)}"/><rect x="${s(11.5)}" y="${s(11.5)}" width="${s(3)}" height="${s(3)}" fill="${ink}"/></pattern>`;
    case 'floral': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s(40)}" height="${s(40)}"><rect width="${s(40)}" height="${s(40)}" fill="${base}"/><g fill="${ink}" opacity=".9">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${s(12)}" cy="${s(7.5)}" rx="${s(2.6)}" ry="${s(4.6)}" transform="rotate(${a} ${s(12)} ${s(12)})"/>`).join('')}<circle cx="${s(12)}" cy="${s(12)}" r="${s(1.8)}" fill="${base}"/>${[0, 90, 180, 270].map(a => `<ellipse cx="${s(31)}" cy="${s(28)}" rx="${s(1.5)}" ry="${s(3)}" transform="rotate(${a} ${s(31)} ${s(31)})"/>`).join('')}</g></pattern>`;
    case 'paisley': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s(46)}" height="${s(46)}"><rect width="${s(46)}" height="${s(46)}" fill="${base}"/><g fill="none" stroke="${ink}" stroke-width="${s(1.4)}"><path d="M${s(12)} ${s(30)} C${s(2)} ${s(24)} ${s(6)} ${s(8)} ${s(18)} ${s(10)} C${s(26)} ${s(12)} ${s(26)} ${s(24)} ${s(18)} ${s(26)} C${s(14)} ${s(27)} ${s(13)} ${s(22)} ${s(16)} ${s(21)}"/><path d="M${s(36)} ${s(44)} C${s(28)} ${s(40)} ${s(30)} ${s(30)} ${s(38)} ${s(31)} C${s(44)} ${s(32)} ${s(44)} ${s(40)} ${s(39)} ${s(41)}"/></g><circle cx="${s(17)}" cy="${s(17)}" r="${s(2)}" fill="${ink}"/><circle cx="${s(34)}" cy="${s(10)}" r="${s(1.4)}" fill="${ink}"/></pattern>`;
    case 'plaid': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s(36)}" height="${s(36)}"><rect width="${s(36)}" height="${s(36)}" fill="${base}"/><g fill="${ink}"><rect x="${s(4)}" width="${s(6)}" height="${s(36)}" opacity=".35"/><rect y="${s(4)}" width="${s(36)}" height="${s(6)}" opacity=".35"/><rect x="${s(22)}" width="${s(1.4)}" height="${s(36)}" opacity=".7"/><rect y="${s(22)}" width="${s(36)}" height="${s(1.4)}" opacity=".7"/></g></pattern>`;
    case 'herringbone': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s(16)}" height="${s(16)}"><rect width="${s(16)}" height="${s(16)}" fill="${base}"/><path d="M0 ${s(16)} L${s(8)} 0 M${s(8)} 0 L${s(16)} ${s(16)}" stroke="${ink}" stroke-width="${s(1.1)}" opacity=".45"/></pattern>`;
    default: return '';
  }
}

function fillFor(uid, cfg, base, ink, scale) {
  if (cfg.pattern === 'solid') return { defs: '', fill: base };
  const id = `${uid}-pat`;
  return { defs: patternDef(id, cfg.pattern, base, ink, scale), fill: `url(#${id})` };
}

function metalGrad(id, finish, vertical = false) {
  const st = METAL_FINISHES[finish]?.stops || METAL_FINISHES.silver.stops;
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 1}">${st.map((c, i) => `<stop offset="${(i / (st.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
}

function commonDefs(uid) {
  return `<linearGradient id="${uid}-sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity=".10"/><stop offset=".55" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
<linearGradient id="${uid}-vsheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
<filter id="${uid}-shadow" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur in="SourceAlpha" stdDeviation="9"/><feOffset dy="10"/><feComponentTransfer><feFuncA type="linear" slope=".28"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="${uid}-engrave"><feColorMatrix type="matrix" values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 1 0"/><feComponentTransfer><feFuncR type="linear" slope=".45"/><feFuncG type="linear" slope=".45"/><feFuncB type="linear" slope=".45"/><feFuncA type="linear" slope=".72"/></feComponentTransfer></filter>
<filter id="${uid}-stitch"><feGaussianBlur in="SourceAlpha" stdDeviation=".6"/><feOffset dy=".8"/><feComponentTransfer><feFuncA type="linear" slope=".5"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
}

function logoImage(uid, cfg, zone, { clip } = {}) {
  const L = cfg.logo; if (!L || !L.href) return '';
  const boxW = zone.w * L.scale, boxH = zone.h * L.scale;
  let w = boxW, h = boxW / L.aspect;
  if (h > boxH) { h = boxH; w = boxH * L.aspect; }
  const filter = zone.engrave ? ` filter="url(#${uid}-engrave)"` : ` filter="url(#${uid}-stitch)"`;
  const clipAttr = clip ? ` clip-path="url(#${clip})"` : '';
  if (zone.repeat) {
    const tw = zone.w * 1.9, th = zone.h * 1.9;
    let rw = zone.w * L.scale, rh = rw / L.aspect; if (rh > zone.h * L.scale) { rh = zone.h * L.scale; rw = rh * L.aspect; }
    return `<defs><pattern id="${uid}-logo-rep" patternUnits="userSpaceOnUse" width="${tw.toFixed(1)}" height="${th.toFixed(1)}" patternTransform="rotate(-12)"><image href="${L.href}" x="${((tw - rw) / 2).toFixed(1)}" y="${((th - rh) / 2).toFixed(1)}" width="${rw.toFixed(1)}" height="${rh.toFixed(1)}" preserveAspectRatio="xMidYMid meet"/></pattern></defs><rect x="0" y="0" width="600" height="600" fill="url(#${uid}-logo-rep)"${clipAttr} opacity=".92"/>`;
  }
  const cx = zone.x + L.dx * zone.w * 0.3, cy = zone.y + L.dy * zone.h * 0.3;
  return `<image href="${L.href}" x="${(cx - w / 2).toFixed(1)}" y="${(cy - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="xMidYMid meet"${filter}${clipAttr}/>`;
}

function zoneOutline(zone) {
  if (zone.repeat) return '';
  return `<rect class="zone-guide" x="${zone.x - zone.w / 2}" y="${zone.y - zone.h / 2}" width="${zone.w}" height="${zone.h}" rx="3" fill="none" stroke="#9aa0a8" stroke-width="1" stroke-dasharray="4 3" opacity=".9"/>`;
}


function drawNecktie(uid, cfg, o) {
  const scaleX = { standard: 1, slim: 0.78, skinny: 0.64 }[cfg.variants.width || 'standard'] || 1;
  const main = cfg.colors.main, sec = cfg.colors.secondary, ink = cfg.colors.pattern;
  const fx = (x) => (300 + (x - 300) * scaleX).toFixed(1);
  const { defs, fill } = fillFor(uid, cfg, main, cfg.pattern === 'stripes' ? sec : ink, 1);
  if (cfg.view === 'back') {
    const blade = `M${fx(282)} 70 L${fx(318)} 70 L${fx(350)} 470 L300 530 L${fx(250)} 470 Z`;
    const tail = `M${fx(292)} 70 L${fx(308)} 70 L${fx(322)} 410 L300 438 L${fx(278)} 410 Z`;
    return `<defs>${defs}<clipPath id="${uid}-c"><path d="${blade}"/></clipPath></defs>
<g filter="url(#${uid}-shadow)"><path d="${blade}" fill="${fill}"/><path d="${blade}" fill="url(#${uid}-sheen)"/>
<path d="M${fx(268)} 455 L300 510 L${fx(332)} 455 Z" fill="${shade(main, -0.25)}" opacity=".9"/>
<path d="${tail}" fill="${shade(main, -0.12)}"/><path d="${tail}" fill="url(#${uid}-sheen)"/>
<rect x="${fx(276)}" y="300" width="${(48 * scaleX).toFixed(1)}" height="16" rx="2" fill="${shade(main, -0.32)}"/>
<path d="M300 72 L300 520" stroke="${shade(main, -0.4)}" stroke-width="1" stroke-dasharray="3 4" opacity=".55"/>
<rect x="274" y="312" width="52" height="36" rx="2" fill="#f3f1ec" stroke="#d6d2c8"/></g>
${o.overlay}`;
  }
  const blade = `M${fx(281)} 124 L${fx(319)} 124 L${fx(353)} 470 L300 532 L${fx(247)} 470 Z`;
  return `<defs>${defs}<clipPath id="${uid}-c"><path d="${blade}"/></clipPath></defs>
<g filter="url(#${uid}-shadow)">
<path d="${blade}" fill="${fill}"/><path d="${blade}" fill="url(#${uid}-sheen)"/>
<path d="M${fx(268)} 66 L${fx(332)} 66 L${fx(323)} 124 L${fx(277)} 124 Z" fill="${fill}"/>
<path d="M${fx(268)} 66 L${fx(332)} 66 L${fx(323)} 124 L${fx(277)} 124 Z" fill="url(#${uid}-vsheen)"/>
<path d="M${fx(277)} 124 L${fx(323)} 124 L${fx(318)} 138 L${fx(282)} 138Z" fill="#000" opacity=".14"/>
<path d="M300 140 L300 520" stroke="#000" stroke-opacity=".06" stroke-width="2"/></g>
${o.overlay}`;
}

function drawBowtie(uid, cfg, o) {
  const main = cfg.colors.main, knot = cfg.colors.secondary, ink = cfg.colors.pattern;
  const { defs, fill } = fillFor(uid, cfg, main, ink, 0.9);
  const shape = cfg.variants.shape;
  const hgt = shape === 'batwing' ? 44 : 88;
  const Rfixed = `M318 ${300 - hgt * 0.45} C360 ${300 - hgt} 420 ${300 - hgt * 1.1} 468 ${300 - hgt} ${shape === 'diamond' ? 'L472 262 L488 300 L472 338' : shape === 'batwing' ? 'L480 270 L480 330' : 'C492 220 504 270 488 300 C504 330 492 380 468 388'} C420 ${300 + hgt * 1.1} 360 ${300 + hgt} 318 ${300 + hgt * 0.45} Z`;
  const Lfixed = `M282 ${300 - hgt * 0.45} C240 ${300 - hgt} 180 ${300 - hgt * 1.1} 132 ${300 - hgt} ${shape === 'diamond' ? 'L128 262 L112 300 L128 338' : shape === 'batwing' ? 'L120 270 L120 330' : 'C108 220 96 270 112 300 C96 330 108 380 132 388'} C180 ${300 + hgt * 1.1} 240 ${300 + hgt} 282 ${300 + hgt * 0.45} Z`;
  return `<defs>${defs}<clipPath id="${uid}-c"><path d="${Lfixed}"/><path d="${Rfixed}"/></clipPath></defs>
<g filter="url(#${uid}-shadow)">
<path d="${Lfixed}" fill="${fill}"/><path d="${Rfixed}" fill="${fill}"/>
<path d="${Lfixed}" fill="url(#${uid}-vsheen)"/><path d="${Rfixed}" fill="url(#${uid}-vsheen)"/>
<path d="M282 ${300 - hgt * 0.45} Q250 300 282 ${300 + hgt * 0.45}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="3"/>
<path d="M318 ${300 - hgt * 0.45} Q350 300 318 ${300 + hgt * 0.45}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="3"/>
<rect x="276" y="${300 - hgt * 0.5}" width="48" height="${hgt}" rx="10" fill="${knot}"/>
<rect x="276" y="${300 - hgt * 0.5}" width="48" height="${hgt}" rx="10" fill="url(#${uid}-sheen)"/></g>
${o.overlay}`;
}

function shirtShape(cfg) {
  const short = cfg.variants.sleeve === 'short';
  const body = 'M200 120 L248 104 L300 128 L352 104 L400 120 L454 150 L458 540 L142 540 L146 150 Z';
  const sleeveL = short ? 'M200 120 L146 150 L92 262 L140 286 L176 214 Z' : 'M200 120 L146 150 L70 440 L118 456 L176 232 Z';
  const sleeveR = short ? 'M400 120 L454 150 L508 262 L460 286 L424 214 Z' : 'M400 120 L454 150 L530 440 L482 456 L424 232 Z';
  const cuffL = short ? 'M92 262 L140 286 L134 298 L86 274 Z' : 'M70 440 L118 456 L108 496 L60 480 Z';
  const cuffR = short ? 'M508 262 L460 286 L466 298 L514 274 Z' : 'M530 440 L482 456 L492 496 L540 480 Z';
  return { body, sleeveL, sleeveR, cuffL, cuffR, short };
}

function collarPath(style) {
  switch (style) {
    case 'mandarin': return { left: 'M248 104 L300 128 L300 112 L252 92 Z', right: 'M352 104 L300 128 L300 112 L348 92 Z', band: 'M252 92 Q300 80 348 92 L348 104 Q300 96 252 104 Z' };
    case 'cutaway': return { left: 'M300 128 L246 104 L214 150 L262 168 Z', right: 'M300 128 L354 104 L386 150 L338 168 Z', band: 'M248 104 Q300 86 352 104 L352 112 Q300 98 248 112 Z' };
    case 'buttondown': return { left: 'M300 128 L248 104 L240 176 L286 178 Z', right: 'M300 128 L352 104 L360 176 L314 178 Z', band: 'M248 104 Q300 86 352 104 L352 112 Q300 98 248 112 Z', bd: true };
    default: return { left: 'M300 128 L248 104 L228 168 L276 178 Z', right: 'M300 128 L352 104 L372 168 L324 178 Z', band: 'M248 104 Q300 86 352 104 L352 112 Q300 98 248 112 Z' };
  }
}

function drawShirt(uid, cfg, o, withTie = false) {
  const s = shirtShape(cfg);
  const main = cfg.colors.main, collar = cfg.colors.collar, cuff = cfg.colors.cuff || main, btn = cfg.colors.button;
  const ink = luminance(main) > 0.6 ? shade(main, -0.35) : shade(main, 0.35);
  const { defs, fill } = cfg.type === 'shirt' ? fillFor(uid, cfg, main, ink, 0.8) : { defs: '', fill: main };
  const line = shade(main, -0.28);
  if (cfg.view === 'back') {
    return `<defs>${defs}</defs><g filter="url(#${uid}-shadow)">
<path d="${s.sleeveL}" fill="${fill}"/><path d="${s.sleeveR}" fill="${fill}"/><path d="${s.body}" fill="${fill}"/>
<path d="${s.cuffL}" fill="${cuff}"/><path d="${s.cuffR}" fill="${cuff}"/>
<path d="${s.body}" fill="url(#${uid}-sheen)"/>
<path d="M146 150 Q300 214 454 150" fill="none" stroke="${line}" stroke-width="1.4"/>
<path d="M288 214 L300 236 L312 214" fill="none" stroke="${line}" stroke-width="1.2"/>
<path d="M248 104 Q300 88 352 104 L352 118 Q300 104 248 118 Z" fill="${collar}" stroke="${line}" stroke-width="1"/></g>${o.overlay}`;
  }
  const c = collarPath(cfg.variants.collar);
  const btnY = [196, 256, 316, 376, 436, 496];
  const tie = withTie ? (() => {
    const tf = fillFor(uid + 't', { pattern: cfg.pattern }, cfg.colors.tie, cfg.colors.tiepattern, 0.7);
    const blade = 'M287 142 L313 142 L336 420 L300 462 L264 420 Z';
    return { defs: tf.defs, svg: `<path d="M282 118 L318 118 L313 144 L287 144Z" fill="${tf.fill}"/><path d="${blade}" fill="${tf.fill}"/><path d="${blade}" fill="url(#${uid}-sheen)"/>`, blade };
  })() : null;
  return `<defs>${defs}${tie ? tie.defs : ''}${tie ? `<clipPath id="${uid}-tie"><path d="${tie.blade}"/></clipPath>` : ''}</defs>
<g filter="url(#${uid}-shadow)">
<path d="${s.sleeveL}" fill="${fill}"/><path d="${s.sleeveR}" fill="${fill}"/>
<path d="${s.sleeveL}" fill="url(#${uid}-vsheen)"/><path d="${s.sleeveR}" fill="url(#${uid}-vsheen)"/>
<path d="${s.body}" fill="${fill}"/><path d="${s.body}" fill="url(#${uid}-sheen)"/>
<path d="${s.cuffL}" fill="${cuff}" stroke="${line}" stroke-width="1"/><path d="${s.cuffR}" fill="${cuff}" stroke="${line}" stroke-width="1"/>
${s.short ? '' : `<circle cx="90" cy="474" r="3.2" fill="${btn}" stroke="${line}" stroke-width=".8"/><circle cx="510" cy="474" r="3.2" fill="${btn}" stroke="${line}" stroke-width=".8"/>`}
<path d="M290 128 L290 540 M310 128 L310 540" stroke="${line}" stroke-width="1"/>
${withTie ? '' : btnY.map(y => `<circle cx="300" cy="${y}" r="4.2" fill="${btn}" stroke="${line}" stroke-width=".9"/>`).join('')}
<path d="${c.band}" fill="${collar}" stroke="${line}" stroke-width="1"/>
${tie ? tie.svg : ''}
<path d="${c.left}" fill="${collar}" stroke="${line}" stroke-width="1.1"/><path d="${c.right}" fill="${collar}" stroke="${line}" stroke-width="1.1"/>
${c.bd ? `<circle cx="248" cy="170" r="3" fill="${btn}" stroke="${line}" stroke-width=".8"/><circle cx="352" cy="170" r="3" fill="${btn}" stroke="${line}" stroke-width=".8"/>` : ''}
${withTie ? '' : `<path d="M330 222 L414 222 L414 300 Q372 312 330 300 Z" fill="none" stroke="${line}" stroke-width="1" opacity=".55"/>`}
</g>${o.overlay}`;
}

function drawBelt(uid, cfg, o) {
  const leather = cfg.colors.leather, stitch = cfg.colors.stitch;
  const h = { w30: 34, w35: 40, w40: 46 }[cfg.variants.width] || 40;
  const y0 = 300 - h / 2;
  const buckle = cfg.variants.buckle;
  const mg = metalGrad(`${uid}-metal`, cfg.metal);
  let buckleSvg = '';
  if (buckle === 'frame') {
    buckleSvg = `<rect x="128" y="${y0 - 14}" width="82" height="${h + 28}" rx="10" fill="none" stroke="url(#${uid}-metal)" stroke-width="10"/><rect x="164" y="${y0 - 2}" width="10" height="${h + 4}" rx="3" fill="url(#${uid}-metal)"/><path d="M174 300 L232 300" stroke="url(#${uid}-metal)" stroke-width="5" stroke-linecap="round"/>`;
  } else if (buckle === 'plate') {
    buckleSvg = `<rect x="122" y="${y0 - 12}" width="92" height="${h + 24}" rx="7" fill="url(#${uid}-metal)"/><rect x="128" y="${y0 - 6}" width="80" height="${h + 12}" rx="5" fill="none" stroke="#fff" stroke-opacity=".35"/>`;
  } else {
    buckleSvg = `<rect x="118" y="${y0 - 10}" width="100" height="${h + 20}" rx="8" fill="url(#${uid}-metal)"/><rect x="200" y="${y0 - 4}" width="12" height="${h + 8}" rx="3" fill="#000" opacity=".25"/>`;
  }
  return `<defs>${mg}<clipPath id="${uid}-c"><rect x="120" y="${y0}" width="420" height="${h}"/></clipPath></defs>
<g filter="url(#${uid}-shadow)">
<path d="M150 ${y0} L530 ${y0} Q556 300 530 ${y0 + h} L150 ${y0 + h} Z" fill="${leather}"/>
<path d="M150 ${y0} L530 ${y0} Q556 300 530 ${y0 + h} L150 ${y0 + h} Z" fill="url(#${uid}-vsheen)"/>
<path d="M150 ${y0 + 5} L528 ${y0 + 5} M150 ${y0 + h - 5} L528 ${y0 + h - 5}" stroke="${stitch}" stroke-width="1.6" stroke-dasharray="5 4"/>
${buckle === 'frame' ? [330, 362, 394, 426, 458].map(x => `<circle cx="${x}" cy="300" r="3.4" fill="#000" opacity=".55"/>`).join('') : ''}
<rect x="238" y="${y0 - 3}" width="20" height="${h + 6}" rx="3" fill="${shade(leather, -0.15)}"/>
${buckleSvg}</g>${o.overlay}`;
}

function drawBuckle(uid, cfg, o) {
  const mg = metalGrad(`${uid}-metal`, cfg.metal);
  const shape = cfg.variants.shape;
  const face = shape === 'oval' ? '<ellipse cx="300" cy="300" rx="150" ry="98" fill="url(#B)"/>' : `<rect x="150" y="214" width="300" height="172" rx="${shape === 'rounded' ? 40 : 10}" fill="url(#B)"/>`;
  return `<defs>${mg}</defs><g filter="url(#${uid}-shadow)">${face.replace('url(#B)', `url(#${uid}-metal)`)}
${shape === 'oval' ? '<ellipse cx="300" cy="300" rx="138" ry="86" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>' : `<rect x="162" y="226" width="276" height="148" rx="${shape === 'rounded' ? 32 : 6}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>`}
</g>${o.overlay}`;
}

function drawSquare(uid, cfg, o, { size = 'square' } = {}) {
  const main = cfg.colors.main, sec = cfg.colors.secondary, ink = cfg.colors.pattern;
  const { defs, fill } = fillFor(uid, cfg, main, ink, 1);
  const r = size === 'long' ? { x: 90, y: 200, w: 420, h: 200 } : { x: 150, y: 150, w: 300, h: 300 };
  const sq = `M${r.x} ${r.y} H${r.x + r.w} V${r.y + r.h} H${r.x} Z`;
  return `<defs>${defs}<clipPath id="${uid}-c"><path d="${sq}"/></clipPath></defs>
<g filter="url(#${uid}-shadow)" transform="rotate(${cfg.type === 'pocketsquare' ? -4 : 0} 300 300)">
<path d="${sq}" fill="${fill}"/><path d="${sq}" fill="url(#${uid}-vsheen)"/>
<rect x="${r.x + 4}" y="${r.y + 4}" width="${r.w - 8}" height="${r.h - 8}" fill="none" stroke="${sec}" stroke-width="${cfg.type === 'scarf' ? 14 : 5}" opacity=".95"/>
${o.overlay}</g>`;
}

function drawCufflinks(uid, cfg, o) {
  const mg = metalGrad(`${uid}-metal`, cfg.metal);
  const shape = cfg.variants.shape;
  const face = (cx, cy) => shape === 'square'
    ? `<rect x="${cx - 50}" y="${cy - 50}" width="100" height="100" rx="10" fill="url(#${uid}-metal)"/><rect x="${cx - 40}" y="${cy - 40}" width="80" height="80" rx="6" fill="${cfg.colors.main}"/>`
    : shape === 'oval'
      ? `<ellipse cx="${cx}" cy="${cy}" rx="58" ry="44" fill="url(#${uid}-metal)"/><ellipse cx="${cx}" cy="${cy}" rx="47" ry="34" fill="${cfg.colors.main}"/>`
      : `<circle cx="${cx}" cy="${cy}" r="52" fill="url(#${uid}-metal)"/><circle cx="${cx}" cy="${cy}" r="41" fill="${cfg.colors.main}"/>`;
  return `<defs>${mg}</defs><g filter="url(#${uid}-shadow)">
${face(210, 270)}<path d="M210 322 L210 360" stroke="url(#${uid}-metal)" stroke-width="10"/><rect x="180" y="356" width="60" height="16" rx="8" fill="url(#${uid}-metal)"/>
${face(390, 330)}<path d="M390 382 L390 420" stroke="url(#${uid}-metal)" stroke-width="10"/><rect x="360" y="416" width="60" height="16" rx="8" fill="url(#${uid}-metal)"/>
</g>${o.overlay}`;
}

function drawTieclip(uid, cfg, o) {
  const mg = metalGrad(`${uid}-metal`, cfg.metal, true);
  return `<defs>${mg}</defs><g filter="url(#${uid}-shadow)">
<path d="M200 330 L420 330 Q436 330 436 316 L436 312" fill="none" stroke="url(#${uid}-metal)" stroke-width="6"/>
<rect x="196" y="282" width="216" height="36" rx="5" fill="url(#${uid}-metal)"/>
<rect x="200" y="286" width="208" height="8" rx="3" fill="#fff" opacity=".35"/></g>${o.overlay}`;
}

function drawGiftbox(uid, cfg, o) {
  const box = cfg.colors.main, rib = cfg.colors.secondary, c = cfg.variants.contents;
  const inner = c === 'beltwallet'
    ? `<circle cx="250" cy="418" r="58" fill="none" stroke="#2a1c14" stroke-width="22"/><rect x="214" y="404" width="40" height="28" rx="4" fill="#c9ccd1"/><rect x="330" y="376" width="110" height="80" rx="8" fill="#3a2a20"/>`
    : c === 'tiecuff'
      ? `<path d="M220 360 L260 360 L276 470 L240 486 L204 470 Z" fill="#1d2a44"/><circle cx="360" cy="410" r="24" fill="#c9ccd1"/><circle cx="420" cy="410" r="24" fill="#c9ccd1"/><circle cx="360" cy="410" r="17" fill="#1d2a44"/><circle cx="420" cy="410" r="17" fill="#1d2a44"/>`
      : `<path d="M220 360 L260 360 L276 470 L240 486 L204 470 Z" fill="#1d2a44"/><path d="M330 372 L430 372 L410 460 L350 460 Z" fill="#f2efe8"/><path d="M330 372 L380 420 L430 372" fill="none" stroke="#1d2a44" stroke-width="3"/>`;
  return `<g filter="url(#${uid}-shadow)">
<rect x="150" y="330" width="300" height="190" rx="6" fill="${shade(box, 0.06)}"/>
<rect x="162" y="342" width="276" height="166" rx="4" fill="${shade(box, -0.25)}"/>
${inner}
<g transform="rotate(-8 300 214)"><rect x="140" y="150" width="320" height="130" rx="6" fill="${box}"/><rect x="140" y="150" width="320" height="130" rx="6" fill="url(#${uid}-vsheen)"/>
<rect x="140" y="196" width="320" height="18" fill="${rib}" opacity=".0"/>${o.overlay}</g>
<rect x="150" y="410" width="300" height="16" fill="${rib}" opacity=".85"/></g>`;
}

function drawExtra(uid, type, cfg, o) {
  const m = cfg.colors?.main || '#1d2a44';
  const metal = `<defs>${metalGrad(`${uid}-metal`, cfg.metal || 'silver')}</defs>`;
  switch (type) {
    case 'ascot': return `<g filter="url(#${uid}-shadow)"><path d="M230 110 Q300 140 370 110 L360 170 Q300 190 240 170 Z" fill="${shade(m, -0.1)}"/><path d="M250 170 Q300 200 350 170 L396 470 Q300 520 204 470 Z" fill="${m}"/><path d="M250 170 Q300 200 350 170 L396 470 Q300 520 204 470 Z" fill="url(#${uid}-sheen)"/><path d="M300 190 Q290 330 300 500" stroke="#000" stroke-opacity=".15" stroke-width="3" fill="none"/></g>`;
    case 'suspenders': return `${metal}<g filter="url(#${uid}-shadow)" fill="none" stroke="${m}" stroke-width="22" stroke-linecap="round"><path d="M200 520 L292 260 L300 120"/><path d="M400 520 L308 260 L300 120"/></g><g fill="url(#${uid}-metal)"><rect x="180" y="500" width="44" height="34" rx="5"/><rect x="376" y="500" width="44" height="34" rx="5"/><rect x="286" y="244" width="28" height="34" rx="6"/></g>`;
    case 'wallet': return `<g filter="url(#${uid}-shadow)"><rect x="150" y="200" width="300" height="200" rx="16" fill="${m}"/><rect x="150" y="200" width="300" height="200" rx="16" fill="url(#${uid}-vsheen)"/><rect x="160" y="210" width="280" height="180" rx="12" fill="none" stroke="${shade(m, 0.35)}" stroke-dasharray="5 4" stroke-width="1.6"/><path d="M300 200 L300 400" stroke="#000" stroke-opacity=".25" stroke-width="2"/></g>`;
    case 'cardholder': return `<g filter="url(#${uid}-shadow)"><rect x="190" y="220" width="220" height="150" rx="12" fill="${m}"/><rect x="190" y="220" width="220" height="150" rx="12" fill="url(#${uid}-vsheen)"/><path d="M200 262 Q300 284 400 262" stroke="${shade(m, -0.3)}" stroke-width="2" fill="none"/><rect x="198" y="228" width="204" height="134" rx="9" fill="none" stroke="${shade(m, 0.35)}" stroke-dasharray="5 4" stroke-width="1.4"/></g>`;
    case 'lapelpin': return `${metal}<g filter="url(#${uid}-shadow)"><circle cx="300" cy="280" r="70" fill="url(#${uid}-metal)"/><circle cx="300" cy="280" r="56" fill="${m}"/><rect x="294" y="348" width="12" height="80" rx="5" fill="url(#${uid}-metal)"/></g>`;
    case 'apron': return `<g filter="url(#${uid}-shadow)"><path d="M230 120 L370 120 L380 220 L450 240 L440 520 L160 520 L150 240 L220 220 Z" fill="${m}"/><path d="M230 120 L370 120 L380 220 L450 240 L440 520 L160 520 L150 240 L220 220 Z" fill="url(#${uid}-sheen)"/><path d="M230 120 Q300 40 370 120" fill="none" stroke="${shade(m, -0.2)}" stroke-width="8"/><rect x="230" y="330" width="140" height="80" fill="none" stroke="${shade(m, 0.3)}" stroke-dasharray="5 4" stroke-width="2"/></g>`;
    case 'keychain': return `${metal}<g filter="url(#${uid}-shadow)"><circle cx="300" cy="190" r="48" fill="none" stroke="url(#${uid}-metal)" stroke-width="9"/><rect x="250" y="250" width="100" height="170" rx="20" fill="${m}"/><rect x="258" y="258" width="84" height="154" rx="14" fill="none" stroke="${shade(m, 0.35)}" stroke-dasharray="4 4"/></g>`;
    case 'collarstays': return `${metal}<g filter="url(#${uid}-shadow)" fill="url(#${uid}-metal)"><path d="M210 180 L250 180 L250 400 L230 440 L210 400Z"/><path d="M350 180 L390 180 L390 400 L370 440 L350 400Z"/></g>`;
    case 'studs': return `${metal}<g filter="url(#${uid}-shadow)">${[220, 300, 380].map(x => `<circle cx="${x}" cy="300" r="30" fill="url(#${uid}-metal)"/><circle cx="${x}" cy="300" r="20" fill="${m}"/>`).join('')}</g>`;
    case 'tiechain': return `${metal}<g filter="url(#${uid}-shadow)"><rect x="200" y="250" width="200" height="22" rx="5" fill="url(#${uid}-metal)"/><path d="M210 272 Q300 380 390 272" fill="none" stroke="url(#${uid}-metal)" stroke-width="5" stroke-dasharray="6 3"/></g>`;
    case 'tiepin': return `${metal}<g filter="url(#${uid}-shadow)"><circle cx="300" cy="230" r="26" fill="url(#${uid}-metal)"/><circle cx="300" cy="230" r="15" fill="${m}"/><rect x="296" y="254" width="8" height="170" rx="4" fill="url(#${uid}-metal)"/></g>`;
    case 'boutonniere': return `<g filter="url(#${uid}-shadow)"><path d="M300 330 L330 470" stroke="#4e6b45" stroke-width="8"/><path d="M312 390 Q360 370 372 410 Q330 420 312 390Z" fill="#5d7c52"/>${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="300" cy="250" rx="28" ry="56" fill="${m}" opacity=".9" transform="rotate(${a} 300 300)"/>`).join('')}<circle cx="300" cy="300" r="22" fill="${shade(m, -0.3)}"/></g>`;
    default: return '';
  }
}

export function renderProduct(rawCfg, opts = {}) {
  const cfg = normalizeConfig(rawCfg);
  const uid = (opts.uid || 'r').replace(/[^a-zA-Z0-9_-]/g, '') || 'r';
  const def = PRODUCTS[cfg.type];
  let overlay = '';
  let zone = null;
  if (def && cfg.logo) {
    zone = def.zones[cfg.logo.placement];
    if (zone && zone.view === cfg.view) {
      let clip = null;
      if (zone.repeat) clip = `${uid}-c`;
      if (cfg.type === 'uniform' && cfg.logo.placement === 'tie') clip = `${uid}-tie`;
      if (zone.plate) overlay += `<rect x="${zone.x - zone.w / 2 - 4}" y="${zone.y - zone.h / 2 - 4}" width="${zone.w + 8}" height="${zone.h + 8}" rx="4" fill="#f4f5f7" opacity=".55"/>`;
      overlay += logoImage(uid, cfg, zone, { clip });
      if (zone.both) overlay += logoImage(uid + 'b', cfg, { ...zone, x: 390, y: 330 }, {});
    }
    if (opts.guides && zone && zone.view === cfg.view && !cfg.logo.href) overlay += zoneOutline(zone);
  }
  if (opts.guides && def && cfg.logo === null && opts.showZone) {
    const z = def.zones[opts.showZone]; if (z && z.view === cfg.view) overlay += zoneOutline(z);
  }
  const o = { overlay };
  let body;
  switch (cfg.type) {
    case 'necktie': body = drawNecktie(uid, cfg, o); break;
    case 'bowtie': body = drawBowtie(uid, cfg, o); break;
    case 'shirt': body = drawShirt(uid, cfg, o); break;
    case 'uniform': body = drawShirt(uid, cfg, o, true); break;
    case 'belt': body = drawBelt(uid, cfg, o); break;
    case 'buckle': body = drawBuckle(uid, cfg, o); break;
    case 'pocketsquare': body = drawSquare(uid, cfg, o); break;
    case 'scarf': body = drawSquare(uid, cfg, o, { size: cfg.variants.size }); break;
    case 'cufflinks': body = drawCufflinks(uid, cfg, o); break;
    case 'tieclip': body = drawTieclip(uid, cfg, o); break;
    case 'giftbox': body = drawGiftbox(uid, cfg, o); break;
    default: body = drawExtra(uid, cfg.type, { colors: { main: col(rawCfg?.colors?.main, '#1d2a44') }, metal: rawCfg?.metal }, o);
  }
  const k = def?.frame || 1;
  if (k !== 1) body = `<g transform="translate(300 300) scale(${k}) translate(-300 -300)">${body}</g>`;
  let vb = '0 0 600 600';
  if (opts.detail && zone && !zone.repeat && zone.view === cfg.view) {
    const s = Math.max(zone.w, zone.h) * 2.4 * k;
    const zx = 300 + (zone.x - 300) * k, zy = 300 + (zone.y - 300) * k;
    vb = `${(zx - s / 2).toFixed(1)} ${(zy - s / 2).toFixed(1)} ${s.toFixed(1)} ${s.toFixed(1)}`;
  }
  const bg = isHex(opts.background) ? `<rect x="-600" y="-600" width="1800" height="1800" fill="${opts.background}"/>` : '';
  const size = Number.isFinite(opts.size) ? ` width="${opts.size}" height="${opts.size}"` : '';
  const title = opts.title ? `<title>${String(opts.title).replace(/[<>&"]/g, '')}</title>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${vb}"${size} role="img">${title}<defs>${commonDefs(uid)}</defs>${bg}${body}</svg>`;
}

export function describeConfig(rawCfg) {
  const cfg = normalizeConfig(rawCfg);
  const def = PRODUCTS[cfg.type];
  if (!def) return [];
  const lines = [['Product', def.label]];
  for (const [k, label] of Object.entries(def.colors)) lines.push([label, cfg.colors[k].toUpperCase()]);
  if (def.metal) lines.push([def.metalLabel, METAL_FINISHES[cfg.metal].label]);
  if (def.patterns.length > 1) lines.push(['Pattern', PATTERNS[cfg.pattern]]);
  for (const [k, v] of Object.entries(def.variants)) lines.push([v.label, v.options[cfg.variants[k]]]);
  if (cfg.logo) {
    const z = def.zones[cfg.logo.placement];
    lines.push(['Logo placement', `${z.label}${z.confirm ? ' (subject to supplier confirmation)' : ''}`]);
    lines.push(['Logo method', z.method]);
    lines.push(['Logo size', `${Math.round(cfg.logo.scale * 100)}% of zone`]);
  } else lines.push(['Logo', 'None']);
  return lines;
}

export function patternSwatch(kind, base = '#1d2a44', ink = '#c9ccd1', uid = 'ps') {
  const id = `${String(uid).replace(/[^a-zA-Z0-9_-]/g, '')}-${kind}`;
  const b = col(base, '#1d2a44'), i = col(ink, '#c9ccd1');
  const def = kind === 'solid' ? '' : patternDef(id, kind, b, i, 0.7);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 54 54" aria-hidden="true"><defs>${def}</defs><rect width="54" height="54" fill="${kind === 'solid' ? b : `url(#${id})`}"/></svg>`;
}
