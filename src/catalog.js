import { getDb, parseJson } from './db.js';

export const INDUSTRIES = {
  hotels: { name: 'Hotels & Hospitality', items: ['Formal shirts', 'Neckties', 'Belts', 'Scarves', 'Coordinated accessories'] },
  restaurants: { name: 'Restaurants', items: ['Shirts', 'Aprons', 'Neckties', 'Uniforms', 'Accessories'] },
  banks: { name: 'Banks & Financial Institutions', items: ['Formal shirts', 'Corporate neckwear', 'Belts', 'Executive accessories'] },
  airlines: { name: 'Airlines', items: ['Shirts', 'Neckties', 'Scarves', 'Corporate accessories'] },
  retail: { name: 'Retail', items: ['Staff shirts', 'Belts', 'Branded accessories'] },
  offices: { name: 'Corporate Offices', items: ['Corporate shirts', 'Neckties', 'Formal accessories'] },
  security: { name: 'Security Companies', items: ['Uniform shirts', 'Belts', 'Accessories'] },
  events: { name: 'Events', items: ['Branded clothing', 'Accessories', 'Custom products'] },
  distributors: { name: 'Distributors & Resellers', items: ['Wholesale neckwear', 'Shirts', 'Belts', 'Accessories'] },
};

export const TAXONOMY = [
  ['neckwear', 'Neckwear', 'Ties, bow ties, ascots and cravats', [
    ['classic-neckties', 'Classic Neckties', ['Standard', 'Traditional', 'Wide']],
    ['modern-neckties', 'Modern Neckties', ['Slim', 'Skinny', 'Extra-slim']],
    ['premium-neckties', 'Premium Neckties', ['Silk', 'Seven-fold', 'Grenadine']],
    ['casual-neckties', 'Casual Neckties', ['Knitted', 'Cotton', 'Linen', 'Wool']],
    ['patterned-neckties', 'Patterned Neckties', ['Striped', 'Paisley', 'Floral', 'Geometric', 'Polka dot', 'Plaid']],
    ['bow-ties', 'Bow Ties', ['Self-tie', 'Pre-tied', 'Adjustable', 'Butterfly', 'Diamond point']],
    ['ascots-cravats', 'Ascots & Cravats', ['Traditional ascot', 'Formal cravat', 'Day cravat']],
    ['specialty-ties', 'Specialty Ties', ['Extra-long', "Children's", 'Western', 'Novelty']],
  ]],
  ['shirts', 'Shirts', 'Formal, business and casual shirting', [
    ['formal-shirts', 'Formal & Business Shirts', ['Formal', 'Business', 'Tuxedo', 'French-cuff']],
    ['casual-shirts', 'Casual Shirts', ['Oxford', 'Denim', 'Linen', 'Button-down']],
    ['collar-styles', 'Shirts by Collar', ['Spread collar', 'Cutaway collar', 'Mandarin collar', 'Button-down collar']],
    ['corporate-shirts', 'Corporate & Uniform Shirts', ['Corporate', 'Uniform', 'Long-sleeve', 'Short-sleeve']],
  ]],
  ['belts', 'Belts', 'Leather, automatic and uniform belts', [
    ['leather-belts', 'Leather Belts', ['Genuine leather', 'Full-grain leather', 'Suede', 'Reversible']],
    ['dress-belts', 'Formal & Business Belts', ['Formal', 'Business', 'Black/brown']],
    ['automatic-belts', 'Automatic & Ratchet Belts', ['Automatic', 'Ratchet', 'Easy-adjust', 'Cut-to-fit']],
    ['casual-belts', 'Casual Belts', ['Canvas', 'Braided', 'Elastic']],
    ['uniform-belts', 'Uniform Belts', ['Uniform']],
    ['buckles', 'Buckles', ['Interchangeable buckles']],
  ]],
  ['accessories', 'Accessories', 'The finishing details', [
    ['pocket-squares', 'Pocket Squares & Handkerchiefs', ['Pocket square', 'Handkerchief']],
    ['cufflinks-studs', 'Cufflinks & Shirt Studs', ['Cufflinks', 'Shirt studs']],
    ['tie-accessories', 'Tie Clips, Bars & Pins', ['Tie clip', 'Tie bar', 'Tie pin', 'Tie chain']],
    ['collar-stays', 'Collar Stays', ['Collar stays']],
    ['suspenders', 'Suspenders & Braces', ['Suspenders']],
    ['lapel', 'Lapel Pins & Boutonnieres', ['Lapel pin', 'Boutonniere']],
    ['scarves', "Men's Scarves", ['Scarf']],
    ['small-leather-goods', 'Wallets, Cardholders & Keychains', ['Wallet', 'Cardholder', 'Keychain']],
  ]],
  ['uniforms', 'Uniforms', 'Corporate uniforms and workwear by industry', [
    ['hospitality-uniforms', 'Hospitality Uniforms', ['Hotels', 'Restaurants']],
    ['corporate-uniforms', 'Corporate Uniforms', ['Banks', 'Offices', 'Airlines', 'Retail']],
    ['security-uniforms', 'Security & Event Uniforms', ['Security', 'Events']],
  ]],
  ['customization', 'Customization', 'Products available with your branding', [
    ['custom-neckwear', 'Custom Neckwear', ['Woven logo', 'Printed', 'Embroidered']],
    ['custom-shirts', 'Custom Shirts', ['Embroidered logo', 'Branded label']],
    ['custom-belts', 'Custom Belts & Buckles', ['Engraved buckle', 'Logo plate']],
    ['custom-accessories', 'Custom Accessories', ['Pocket squares', 'Scarves', 'Cufflinks']],
  ]],
  ['gift-sets', 'Gift Sets', 'Individual and corporate gifting', [
    ['tie-sets', 'Tie Gift Sets', ['Tie & pocket square', 'Tie & cufflinks', 'Shirt & tie']],
    ['bow-tie-sets', 'Bow Tie Gift Sets', ['Bow tie set']],
    ['leather-sets', 'Belt & Wallet Sets', ['Belt & wallet']],
    ['executive-sets', 'Executive & Corporate Gifts', ['Executive set', 'Corporate gift box', 'Custom package']],
  ]],
  ['childrens', "Children's Collection", 'Formalwear for boys', [
    ['boys-neckwear', "Boys' Neckties & Bow Ties", ['Necktie', 'Bow tie']],
    ['childrens-shirts', "Children's Shirts", ['Formal shirt']],
    ['childrens-accessories', "Children's Accessories", ['Suspenders', 'Belts', 'Formal accessories']],
  ]],
];

const S = (o) => o;
const NAVY = '#1d2a44', BURG = '#6e1f2b', SILVER = '#b9bcc2', BLACK = '#141518', WHITE = '#f4f4f2', SKY = '#b8cbe0', BROWN = '#3a2618', TAN = '#8a5a35', GREY = '#5b6068', GREEN = '#2f4a3a';
const SAMPLES = [
  S({ d: 'neckwear', c: 'classic-neckties', name: 'Classic Solid Necktie', style: 'Standard', pattern: 'Solid', colours: ['Navy', 'Burgundy', 'Black', 'Silver grey'], r: { type: 'necktie', colors: { main: NAVY } }, cust: 'necktie', feat: 1, ind: ['hotels', 'banks', 'offices', 'airlines'] }),
  S({ d: 'neckwear', c: 'classic-neckties', name: 'Wide Traditional Necktie', style: 'Wide', pattern: 'Solid', colours: ['Navy', 'Burgundy'], r: { type: 'necktie', colors: { main: BURG } }, cust: 'necktie' }),
  S({ d: 'neckwear', c: 'modern-neckties', name: 'Slim Modern Necktie', style: 'Slim', pattern: 'Solid', colours: ['Black', 'Navy', 'Charcoal'], r: { type: 'necktie', colors: { main: BLACK }, variants: { width: 'slim' } }, cust: 'necktie', feat: 1 }),
  S({ d: 'neckwear', c: 'modern-neckties', name: 'Skinny Necktie', style: 'Skinny', pattern: 'Solid', colours: ['Black', 'Navy'], r: { type: 'necktie', colors: { main: GREY }, variants: { width: 'skinny' } }, cust: 'necktie' }),
  S({ d: 'neckwear', c: 'premium-neckties', name: 'Silk Twill Necktie', style: 'Silk', material: 'Silk', pattern: 'Solid', colours: ['Navy', 'Burgundy', 'Forest green'], r: { type: 'necktie', colors: { main: GREEN } }, cust: 'necktie', feat: 1 }),
  S({ d: 'neckwear', c: 'premium-neckties', name: 'Seven-Fold Silk Necktie', style: 'Seven-fold', material: 'Silk', construction: 'Seven-fold', pattern: 'Solid', colours: ['Navy', 'Burgundy'], r: { type: 'necktie', colors: { main: BURG }, pattern: 'herringbone' } }),
  S({ d: 'neckwear', c: 'premium-neckties', name: 'Grenadine Necktie', style: 'Grenadine', construction: 'Grenadine weave', pattern: 'Textured', colours: ['Navy', 'Black'], r: { type: 'necktie', colors: { main: NAVY, pattern: '#2c3d60' }, pattern: 'herringbone' } }),
  S({ d: 'neckwear', c: 'casual-neckties', name: 'Knitted Necktie', style: 'Knitted', construction: 'Knitted', pattern: 'Solid', colours: ['Navy', 'Burgundy', 'Olive'], r: { type: 'necktie', colors: { main: '#4a5235' }, variants: { width: 'slim' }, pattern: 'herringbone' } }),
  S({ d: 'neckwear', c: 'casual-neckties', name: 'Linen Necktie', style: 'Linen', material: 'Linen', pattern: 'Solid', colours: ['Sand', 'Sky blue'], r: { type: 'necktie', colors: { main: '#c2b08e' } } }),
  S({ d: 'neckwear', c: 'casual-neckties', name: 'Wool Necktie', style: 'Wool', material: 'Wool', pattern: 'Solid', colours: ['Grey', 'Brown'], r: { type: 'necktie', colors: { main: '#6a5a4a', pattern: '#7c6c5c' }, pattern: 'herringbone' } }),
  S({ d: 'neckwear', c: 'patterned-neckties', name: 'Regimental Stripe Necktie', style: 'Striped', pattern: 'Striped', colours: ['Navy / burgundy', 'Navy / silver'], r: { type: 'necktie', colors: { main: NAVY, secondary: BURG }, pattern: 'stripes' }, cust: 'necktie', feat: 1, ind: ['banks', 'offices', 'hotels'] }),
  S({ d: 'neckwear', c: 'patterned-neckties', name: 'Paisley Necktie', style: 'Paisley', pattern: 'Paisley', colours: ['Navy', 'Burgundy'], r: { type: 'necktie', colors: { main: BURG, pattern: '#d9b8a0' }, pattern: 'paisley' } }),
  S({ d: 'neckwear', c: 'patterned-neckties', name: 'Floral Necktie', style: 'Floral', pattern: 'Floral', colours: ['Navy', 'Sky blue'], r: { type: 'necktie', colors: { main: NAVY, pattern: '#e7d9c4' }, pattern: 'floral' }, feat: 1 }),
  S({ d: 'neckwear', c: 'patterned-neckties', name: 'Geometric Necktie', style: 'Geometric', pattern: 'Geometric', colours: ['Navy', 'Charcoal'], r: { type: 'necktie', colors: { main: '#2b2f36', pattern: SILVER }, pattern: 'geometric' } }),
  S({ d: 'neckwear', c: 'patterned-neckties', name: 'Polka Dot Necktie', style: 'Polka dot', pattern: 'Polka dot', colours: ['Navy / white', 'Black / white'], r: { type: 'necktie', colors: { main: NAVY, pattern: '#eeeeee' }, pattern: 'dots' } }),
  S({ d: 'neckwear', c: 'patterned-neckties', name: 'Plaid Necktie', style: 'Plaid', pattern: 'Plaid', colours: ['Green', 'Navy'], r: { type: 'necktie', colors: { main: GREEN, pattern: '#c7b37a' }, pattern: 'plaid' } }),
  S({ d: 'neckwear', c: 'bow-ties', name: 'Self-Tie Bow Tie', style: 'Self-tie', pattern: 'Solid', colours: ['Black', 'Midnight navy', 'Burgundy'], r: { type: 'bowtie', colors: { main: BLACK, secondary: BLACK } }, cust: 'bowtie', feat: 1 }),
  S({ d: 'neckwear', c: 'bow-ties', name: 'Pre-Tied Adjustable Bow Tie', style: 'Pre-tied', pattern: 'Solid', colours: ['Black', 'Burgundy'], r: { type: 'bowtie', colors: { main: BURG, secondary: BURG } }, cust: 'bowtie', ind: ['restaurants', 'hotels', 'events'] }),
  S({ d: 'neckwear', c: 'bow-ties', name: 'Diamond Point Bow Tie', style: 'Diamond point', pattern: 'Polka dot', colours: ['Navy / white'], r: { type: 'bowtie', colors: { main: NAVY, secondary: NAVY, pattern: '#eeeeee' }, pattern: 'dots', variants: { shape: 'diamond' } }, cust: 'bowtie' }),
  S({ d: 'neckwear', c: 'ascots-cravats', name: 'Traditional Ascot', style: 'Traditional ascot', pattern: 'Solid', colours: ['Silver grey', 'Burgundy'], r: { type: 'ascot', colors: { main: '#8d9097' } } }),
  S({ d: 'neckwear', c: 'ascots-cravats', name: 'Day Cravat', style: 'Day cravat', pattern: 'Solid', colours: ['Navy', 'Burgundy'], r: { type: 'ascot', colors: { main: BURG } } }),
  S({ d: 'neckwear', c: 'specialty-ties', name: 'Extra-Long Necktie', style: 'Extra-long', pattern: 'Solid', colours: ['Navy', 'Black'], r: { type: 'necktie', colors: { main: NAVY } } }),
  S({ d: 'shirts', c: 'formal-shirts', name: 'Formal Spread-Collar Shirt', style: 'Formal', colours: ['White', 'Sky blue'], sizes: ['S', 'M', 'L', 'XL', 'XXL'], r: { type: 'shirt', colors: { main: WHITE, collar: WHITE, cuff: WHITE } }, cust: 'shirt', feat: 1, ind: ['hotels', 'banks', 'offices', 'airlines'], specs: { Fit: 'Regular / Slim', Collar: 'Spread', Sleeve: 'Long' } }),
  S({ d: 'shirts', c: 'formal-shirts', name: 'French-Cuff Dress Shirt', style: 'French-cuff', colours: ['White'], sizes: ['S', 'M', 'L', 'XL'], r: { type: 'shirt', colors: { main: '#f7f7f5' }, variants: { collar: 'cutaway' } }, cust: 'shirt', specs: { Collar: 'Cutaway', Cuff: 'French (double) cuff' } }),
  S({ d: 'shirts', c: 'formal-shirts', name: 'Tuxedo Shirt', style: 'Tuxedo', colours: ['White'], sizes: ['S', 'M', 'L', 'XL'], r: { type: 'shirt', colors: { main: '#fbfbf9' }, variants: { collar: 'spread' } }, specs: { Collar: 'Spread', Cuff: 'French (double) cuff' } }),
  S({ d: 'shirts', c: 'formal-shirts', name: 'Business Shirt', style: 'Business', colours: ['Sky blue', 'White', 'Pink'], sizes: ['S', 'M', 'L', 'XL', 'XXL'], r: { type: 'shirt', colors: { main: SKY, collar: SKY, cuff: SKY } }, cust: 'shirt', specs: { Collar: 'Spread', Sleeve: 'Long' } }),
  S({ d: 'shirts', c: 'casual-shirts', name: 'Oxford Button-Down Shirt', style: 'Oxford', colours: ['Light blue', 'White'], sizes: ['S', 'M', 'L', 'XL'], r: { type: 'shirt', colors: { main: '#cddcec', collar: '#cddcec', cuff: '#cddcec' }, variants: { collar: 'buttondown' } }, cust: 'shirt', specs: { Collar: 'Button-down' } }),
  S({ d: 'shirts', c: 'casual-shirts', name: 'Denim Shirt', style: 'Denim', material: 'Denim', colours: ['Indigo'], sizes: ['S', 'M', 'L', 'XL'], r: { type: 'shirt', colors: { main: '#3c5677', collar: '#3c5677', cuff: '#3c5677', button: '#d9d4c7' }, variants: { collar: 'buttondown' } } }),
  S({ d: 'shirts', c: 'casual-shirts', name: 'Linen Shirt', style: 'Linen', material: 'Linen', colours: ['White', 'Sand'], sizes: ['S', 'M', 'L', 'XL'], r: { type: 'shirt', colors: { main: '#ece3d2', collar: '#ece3d2', cuff: '#ece3d2' }, variants: { collar: 'mandarin' } } }),
  S({ d: 'shirts', c: 'collar-styles', name: 'Mandarin-Collar Shirt', style: 'Mandarin collar', colours: ['White', 'Black'], sizes: ['S', 'M', 'L', 'XL'], r: { type: 'shirt', colors: { main: '#202226', collar: '#202226', cuff: '#202226', button: '#202226' }, variants: { collar: 'mandarin' } }, cust: 'shirt', ind: ['restaurants', 'events'] }),
  S({ d: 'shirts', c: 'collar-styles', name: 'Cutaway-Collar Shirt', style: 'Cutaway collar', colours: ['White', 'Sky blue'], sizes: ['S', 'M', 'L', 'XL'], r: { type: 'shirt', colors: { main: '#eef3f8' }, variants: { collar: 'cutaway' } }, cust: 'shirt' }),
  S({ d: 'shirts', c: 'corporate-shirts', name: 'Corporate Uniform Shirt — Long Sleeve', style: 'Corporate', colours: ['White', 'Sky blue', 'Navy'], sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'], r: { type: 'shirt', colors: { main: '#e9eef5', collar: '#e9eef5', cuff: '#e9eef5' } }, cust: 'shirt', feat: 1, ind: ['hotels', 'banks', 'airlines', 'offices', 'retail', 'security'] }),
  S({ d: 'shirts', c: 'corporate-shirts', name: 'Uniform Shirt — Short Sleeve', style: 'Short-sleeve', colours: ['White', 'Sky blue', 'Grey'], sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'], r: { type: 'shirt', colors: { main: '#dfe6ee' }, variants: { sleeve: 'short' } }, cust: 'shirt', ind: ['retail', 'security', 'restaurants'] }),
  S({ d: 'belts', c: 'leather-belts', name: 'Full-Grain Leather Dress Belt', style: 'Full-grain leather', material: 'Full-grain leather', colours: ['Black', 'Dark brown'], sizes: ['85', '90', '95', '100', '105', '110', '115', '120'], r: { type: 'belt', colors: { leather: BROWN }, variants: { buckle: 'frame' } }, cust: 'belt', feat: 1, ind: ['banks', 'offices', 'hotels'] }),
  S({ d: 'belts', c: 'leather-belts', name: 'Reversible Leather Belt', style: 'Reversible', colours: ['Black / brown'], r: { type: 'belt', colors: { leather: BLACK }, variants: { buckle: 'frame' }, metal: 'gunmetal' } }),
  S({ d: 'belts', c: 'leather-belts', name: 'Suede Belt', style: 'Suede', material: 'Suede', colours: ['Tan', 'Brown'], r: { type: 'belt', colors: { leather: TAN, stitch: '#d8c3a3' }, variants: { buckle: 'frame' }, metal: 'brass' } }),
  S({ d: 'belts', c: 'dress-belts', name: 'Black Business Belt', style: 'Business', colours: ['Black'], r: { type: 'belt', colors: { leather: BLACK, stitch: '#3a3a3a' }, variants: { buckle: 'plate' } }, cust: 'belt' }),
  S({ d: 'belts', c: 'automatic-belts', name: 'Automatic Ratchet Belt', style: 'Automatic', construction: 'Track (ratchet) closure, cut-to-fit strap', colours: ['Black', 'Brown'], r: { type: 'belt', colors: { leather: BLACK }, variants: { buckle: 'automatic' } }, cust: 'belt', feat: 1, specs: { Closure: 'Ratchet track — no holes', Sizing: 'Cut-to-fit strap' } }),
  S({ d: 'belts', c: 'casual-belts', name: 'Braided Belt', style: 'Braided', colours: ['Tan', 'Navy'], r: { type: 'belt', colors: { leather: TAN, stitch: TAN }, variants: { buckle: 'frame', width: 'w40' }, metal: 'brass' } }),
  S({ d: 'belts', c: 'casual-belts', name: 'Canvas Belt', style: 'Canvas', material: 'Canvas', colours: ['Navy', 'Olive', 'Khaki'], r: { type: 'belt', colors: { leather: '#2f3d55', stitch: '#2f3d55' }, variants: { buckle: 'frame', width: 'w40' } } }),
  S({ d: 'belts', c: 'uniform-belts', name: 'Uniform Belt', style: 'Uniform', colours: ['Black'], r: { type: 'belt', colors: { leather: BLACK, stitch: '#2a2a2a' }, variants: { buckle: 'plate', width: 'w40' }, metal: 'silver' }, cust: 'belt', ind: ['security', 'airlines', 'hotels'] }),
  S({ d: 'belts', c: 'buckles', name: 'Interchangeable Plate Buckle', style: 'Interchangeable buckles', colours: ['Silver', 'Gold tone', 'Gunmetal'], r: { type: 'buckle', metal: 'silver' }, cust: 'buckle' }),
  S({ d: 'accessories', c: 'pocket-squares', name: 'Silk Pocket Square', style: 'Pocket square', material: 'Silk', colours: ['White', 'Navy', 'Burgundy'], r: { type: 'pocketsquare', colors: { main: '#f2efe8', secondary: NAVY } }, cust: 'pocketsquare', feat: 1 }),
  S({ d: 'accessories', c: 'pocket-squares', name: 'Paisley Pocket Square', style: 'Pocket square', pattern: 'Paisley', colours: ['Burgundy', 'Navy'], r: { type: 'pocketsquare', colors: { main: BURG, secondary: '#e7d9c4', pattern: '#e7d9c4' }, pattern: 'paisley' }, cust: 'pocketsquare' }),
  S({ d: 'accessories', c: 'pocket-squares', name: 'Cotton Handkerchief', style: 'Handkerchief', material: 'Cotton', colours: ['White'], r: { type: 'pocketsquare', colors: { main: '#fbfbf9', secondary: '#d8d6d0' } } }),
  S({ d: 'accessories', c: 'cufflinks-studs', name: 'Round Enamel Cufflinks', style: 'Cufflinks', colours: ['Navy / silver', 'Black / silver'], r: { type: 'cufflinks', colors: { main: NAVY } }, cust: 'cufflinks', feat: 1 }),
  S({ d: 'accessories', c: 'cufflinks-studs', name: 'Square Cufflinks', style: 'Cufflinks', colours: ['Black / gunmetal'], r: { type: 'cufflinks', colors: { main: BLACK }, variants: { shape: 'square' }, metal: 'gunmetal' }, cust: 'cufflinks' }),
  S({ d: 'accessories', c: 'cufflinks-studs', name: 'Shirt Stud Set', style: 'Shirt studs', colours: ['Black / silver'], r: { type: 'studs', colors: { main: BLACK } } }),
  S({ d: 'accessories', c: 'tie-accessories', name: 'Polished Tie Bar', style: 'Tie bar', colours: ['Silver', 'Gold tone'], r: { type: 'tieclip', metal: 'silver' }, cust: 'tieclip' }),
  S({ d: 'accessories', c: 'tie-accessories', name: 'Tie Pin', style: 'Tie pin', colours: ['Silver'], r: { type: 'tiepin', colors: { main: NAVY } } }),
  S({ d: 'accessories', c: 'tie-accessories', name: 'Tie Chain', style: 'Tie chain', colours: ['Silver'], r: { type: 'tiechain' } }),
  S({ d: 'accessories', c: 'collar-stays', name: 'Metal Collar Stays', style: 'Collar stays', colours: ['Silver'], r: { type: 'collarstays' } }),
  S({ d: 'accessories', c: 'suspenders', name: 'Y-Back Suspenders', style: 'Suspenders', colours: ['Black', 'Navy', 'Burgundy'], r: { type: 'suspenders', colors: { main: NAVY } } }),
  S({ d: 'accessories', c: 'lapel', name: 'Enamel Lapel Pin', style: 'Lapel pin', colours: ['Navy', 'Custom'], r: { type: 'lapelpin', colors: { main: NAVY } } }),
  S({ d: 'accessories', c: 'lapel', name: 'Fabric Boutonniere', style: 'Boutonniere', colours: ['Burgundy', 'Ivory'], r: { type: 'boutonniere', colors: { main: BURG } }, ind: ['events'] }),
  S({ d: 'accessories', c: 'scarves', name: "Men's Silk Scarf", style: 'Scarf', colours: ['Navy', 'Burgundy'], r: { type: 'scarf', colors: { main: NAVY, secondary: SILVER, pattern: SILVER }, pattern: 'geometric', variants: { size: 'long' } }, cust: 'scarf', ind: ['airlines', 'hotels'] }),
  S({ d: 'accessories', c: 'small-leather-goods', name: 'Leather Bifold Wallet', style: 'Wallet', colours: ['Black', 'Brown'], r: { type: 'wallet', colors: { main: BROWN } } }),
  S({ d: 'accessories', c: 'small-leather-goods', name: 'Leather Cardholder', style: 'Cardholder', colours: ['Black', 'Navy'], r: { type: 'cardholder', colors: { main: '#1f2530' } } }),
  S({ d: 'accessories', c: 'small-leather-goods', name: 'Leather Keychain', style: 'Keychain', colours: ['Black', 'Brown'], r: { type: 'keychain', colors: { main: BROWN } } }),
  S({ d: 'uniforms', c: 'hospitality-uniforms', name: 'Hotel Front-of-House Set', style: 'Hotels', colours: ['Navy / white'], r: { type: 'uniform', colors: { main: '#f1f3f6', tie: NAVY } }, cust: 'uniform', feat: 1, ind: ['hotels'], desc: 'A coordinated shirt and necktie set for reception and front-of-house teams, configured in your brand colours.' }),
  S({ d: 'uniforms', c: 'hospitality-uniforms', name: 'Restaurant Waiter Apron', style: 'Restaurants', colours: ['Black', 'Navy', 'Brown'], r: { type: 'apron', colors: { main: '#25272b' } }, ind: ['restaurants'] }),
  S({ d: 'uniforms', c: 'hospitality-uniforms', name: 'Restaurant Service Set', style: 'Restaurants', colours: ['Black / white'], r: { type: 'uniform', colors: { main: '#ffffff', tie: BLACK, tiepattern: '#444' } }, cust: 'uniform', ind: ['restaurants'] }),
  S({ d: 'uniforms', c: 'corporate-uniforms', name: 'Bank Executive Set', style: 'Banks', colours: ['Sky blue / navy'], r: { type: 'uniform', colors: { main: '#dbe6f2', collar: '#dbe6f2', tie: NAVY, tiepattern: SILVER }, pattern: 'stripes' }, cust: 'uniform', ind: ['banks', 'offices'] }),
  S({ d: 'uniforms', c: 'corporate-uniforms', name: 'Airline Crew Neckwear & Scarf Set', style: 'Airlines', colours: ['Custom'], r: { type: 'scarf', colors: { main: '#14365c', secondary: '#c8a24a', pattern: '#c8a24a' }, pattern: 'geometric' }, cust: 'scarf', ind: ['airlines'] }),
  S({ d: 'uniforms', c: 'corporate-uniforms', name: 'Retail Staff Shirt', style: 'Retail', colours: ['White', 'Black'], r: { type: 'shirt', colors: { main: '#2a2d33', collar: '#2a2d33', cuff: '#2a2d33', button: '#2a2d33' }, variants: { sleeve: 'short' } }, cust: 'shirt', ind: ['retail'] }),
  S({ d: 'uniforms', c: 'security-uniforms', name: 'Security Uniform Shirt', style: 'Security', colours: ['Black', 'Navy', 'White'], r: { type: 'shirt', colors: { main: '#20242c', collar: '#20242c', cuff: '#20242c', button: '#20242c' } }, cust: 'shirt', ind: ['security'] }),
  S({ d: 'uniforms', c: 'security-uniforms', name: 'Event Staff Bow Tie', style: 'Events', colours: ['Black', 'Custom'], r: { type: 'bowtie', colors: { main: BLACK, secondary: BLACK } }, cust: 'bowtie', ind: ['events'] }),
  S({ d: 'customization', c: 'custom-neckwear', name: 'Custom Logo Necktie', style: 'Woven logo', colours: ['Any brand colour'], r: { type: 'necktie', colors: { main: '#123a5c', secondary: '#c8a24a', pattern: '#c8a24a' }, pattern: 'stripes' }, cust: 'necktie', feat: 1, ind: ['hotels', 'banks', 'airlines', 'offices', 'events', 'distributors'], desc: 'Neckties made in your brand colours with your logo woven, printed or embroidered. Configure it in the studio and submit it for a quotation.' }),
  S({ d: 'customization', c: 'custom-neckwear', name: 'Custom Logo Bow Tie', style: 'Printed', colours: ['Any brand colour'], r: { type: 'bowtie', colors: { main: '#123a5c', secondary: '#123a5c', pattern: '#c8a24a' }, pattern: 'dots' }, cust: 'bowtie' }),
  S({ d: 'customization', c: 'custom-shirts', name: 'Embroidered Logo Shirt', style: 'Embroidered logo', colours: ['Any listed shirt colour'], r: { type: 'shirt', colors: { main: '#f4f4f2' } }, cust: 'shirt', feat: 1 }),
  S({ d: 'customization', c: 'custom-belts', name: 'Engraved Buckle Belt', style: 'Engraved buckle', colours: ['Black', 'Brown'], r: { type: 'belt', colors: { leather: BLACK }, variants: { buckle: 'plate' } }, cust: 'belt' }),
  S({ d: 'customization', c: 'custom-accessories', name: 'Branded Pocket Square', style: 'Pocket squares', colours: ['Any brand colour'], r: { type: 'pocketsquare', colors: { main: '#123a5c', secondary: '#c8a24a', pattern: '#c8a24a' }, pattern: 'dots' }, cust: 'pocketsquare' }),
  S({ d: 'customization', c: 'custom-accessories', name: 'Branded Silk Scarf', style: 'Scarves', colours: ['Any brand colour'], r: { type: 'scarf', colors: { main: '#123a5c', secondary: '#c8a24a', pattern: '#c8a24a' }, pattern: 'floral' }, cust: 'scarf' }),
  S({ d: 'customization', c: 'custom-accessories', name: 'Engraved Cufflinks', style: 'Cufflinks', colours: ['Silver', 'Gold tone'], r: { type: 'cufflinks', colors: { main: '#123a5c' }, metal: 'gold' }, cust: 'cufflinks' }),
  S({ d: 'gift-sets', c: 'tie-sets', name: 'Tie & Pocket Square Gift Set', style: 'Tie & pocket square', colours: ['Navy', 'Burgundy'], r: { type: 'giftbox', colors: { main: '#111318', secondary: BURG }, variants: { contents: 'tiesquare' } }, cust: 'giftbox', feat: 1 }),
  S({ d: 'gift-sets', c: 'tie-sets', name: 'Tie & Cufflink Gift Set', style: 'Tie & cufflinks', colours: ['Navy / silver'], r: { type: 'giftbox', colors: { main: '#1b2233', secondary: '#b9bcc2' }, variants: { contents: 'tiecuff' } }, cust: 'giftbox' }),
  S({ d: 'gift-sets', c: 'tie-sets', name: 'Shirt & Tie Gift Set', style: 'Shirt & tie', colours: ['White / navy'], r: { type: 'uniform', colors: { main: '#ffffff', tie: NAVY } } }),
  S({ d: 'gift-sets', c: 'bow-tie-sets', name: 'Bow Tie Gift Set', style: 'Bow tie set', colours: ['Black', 'Burgundy'], r: { type: 'bowtie', colors: { main: BURG, secondary: BURG } } }),
  S({ d: 'gift-sets', c: 'leather-sets', name: 'Belt & Wallet Gift Set', style: 'Belt & wallet', colours: ['Black', 'Brown'], r: { type: 'giftbox', colors: { main: '#2a1c14', secondary: '#c8a24a' }, variants: { contents: 'beltwallet' } }, cust: 'giftbox' }),
  S({ d: 'gift-sets', c: 'executive-sets', name: 'Corporate Branded Gift Box', style: 'Corporate gift box', colours: ['Custom'], r: { type: 'giftbox', colors: { main: '#123a5c', secondary: '#c8a24a' } }, cust: 'giftbox', feat: 1, ind: ['banks', 'offices', 'events', 'hotels'] }),
  S({ d: 'childrens', c: 'boys-neckwear', name: "Boys' Necktie", style: 'Necktie', colours: ['Navy', 'Burgundy'], r: { type: 'necktie', colors: { main: NAVY, secondary: BURG }, pattern: 'stripes', variants: { width: 'skinny' } } }),
  S({ d: 'childrens', c: 'boys-neckwear', name: "Boys' Pre-Tied Bow Tie", style: 'Bow tie', colours: ['Black', 'Navy'], r: { type: 'bowtie', colors: { main: NAVY, secondary: NAVY }, variants: { shape: 'batwing' } } }),
  S({ d: 'childrens', c: 'childrens-shirts', name: "Children's Formal Shirt", style: 'Formal shirt', colours: ['White'], sizes: ['4Y', '6Y', '8Y', '10Y', '12Y', '14Y'], r: { type: 'shirt', colors: { main: '#ffffff' } } }),
  S({ d: 'childrens', c: 'childrens-accessories', name: "Children's Suspenders", style: 'Suspenders', colours: ['Black', 'Navy'], r: { type: 'suspenders', colors: { main: BLACK } } }),
  S({ d: 'childrens', c: 'childrens-accessories', name: "Children's Belt", style: 'Belts', colours: ['Black', 'Brown'], r: { type: 'belt', colors: { leather: BROWN }, variants: { buckle: 'frame', width: 'w30' } } }),
];

const METHODS = {
  necktie: ['Woven logo', 'Printed design', 'Embroidered logo', 'Branded labels', 'Custom fabric'],
  bowtie: ['Woven logo', 'Printed design', 'Embroidered logo'],
  shirt: ['Embroidered logo', 'Printed design', 'Branded labels'],
  uniform: ['Embroidered logo', 'Woven logo', 'Branded labels'],
  belt: ['Engraved buckles', 'Custom logo plates'],
  buckle: ['Engraved buckles', 'Custom logo plates'],
  pocketsquare: ['Printed design', 'Embroidered logo', 'Custom fabric'],
  scarf: ['Printed design', 'Embroidered logo', 'Custom fabric'],
  cufflinks: ['Engraved', 'Printed enamel'],
  tieclip: ['Engraved'],
  giftbox: ['Personalized packaging'],
};

function slugify(s) { return s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
export { slugify };

function describe(p, catName) {
  if (p.desc) return p.desc;
  const base = `${p.name} from the Cravattino ${catName.toLowerCase()} range.`;
  const cust = p.cust ? ' Available for individual orders and for corporate customization with your logo or brand colours.' : ' Available for individual and bulk orders.';
  return base + cust + ' Exact fabric, dimensions and lead times are confirmed with your quotation.';
}

export function seedCatalog({ withSamples = true } = {}) {
  const db = getDb();
  const has = db.prepare('SELECT COUNT(*) n FROM departments').get().n;
  if (has) return false;
  const insD = db.prepare('INSERT INTO departments (slug, name, tagline, sort) VALUES (?,?,?,?)');
  const insC = db.prepare('INSERT INTO categories (department_id, slug, name, styles, sort) VALUES (?,?,?,?,?)');
  const insP = db.prepare(`INSERT INTO products (slug, sku, name, department_id, category_id, style, description, material, construction, pattern,
    colours, sizes, specs, customizable, customization_methods, studio_type, render, industries, status, is_sample, featured, sort)
    VALUES (@slug,@sku,@name,@department_id,@category_id,@style,@description,@material,@construction,@pattern,@colours,@sizes,@specs,@customizable,@methods,@studio_type,@render,@industries,'active',1,@featured,@sort)`);
  const tx = db.transaction(() => {
    const deptIds = {}, catIds = {};
    TAXONOMY.forEach(([slug, name, tagline, cats], i) => {
      const d = insD.run(slug, name, tagline, i).lastInsertRowid; deptIds[slug] = d;
      cats.forEach(([cs, cn, styles], j) => { catIds[`${slug}/${cs}`] = { id: insC.run(d, cs, cn, JSON.stringify(styles), j).lastInsertRowid, name: cn }; });
    });
    if (!withSamples) return;
    const counters = {};
    SAMPLES.forEach((p, i) => {
      const prefix = { neckwear: 'NW', shirts: 'SH', belts: 'BL', accessories: 'AC', uniforms: 'UN', customization: 'CU', 'gift-sets': 'GS', childrens: 'KD' }[p.d];
      counters[prefix] = (counters[prefix] || 0) + 1;
      const cat = catIds[`${p.d}/${p.c}`];
      insP.run({
        slug: slugify(p.name), sku: `CRV-${prefix}-${String(counters[prefix]).padStart(4, '0')}`, name: p.name,
        department_id: deptIds[p.d], category_id: cat.id, style: p.style || null, description: describe(p, cat.name),
        material: p.material || null, construction: p.construction || null, pattern: p.pattern || null,
        colours: JSON.stringify(p.colours || []), sizes: JSON.stringify(p.sizes || []), specs: JSON.stringify(p.specs || {}),
        customizable: p.cust ? 1 : 0, methods: JSON.stringify(p.cust ? METHODS[p.cust] || [] : []), studio_type: p.cust || null,
        render: JSON.stringify(p.r), industries: JSON.stringify(p.ind || []), featured: p.feat ? 1 : 0, sort: i,
      });
    });
  });
  tx();
  return true;
}

const PRODUCT_COLS = `p.*, d.slug AS dept_slug, d.name AS dept_name, c.slug AS cat_slug, c.name AS cat_name,
  (SELECT file FROM product_images i WHERE i.product_id = p.id ORDER BY sort, id LIMIT 1) AS image`;

export function hydrate(p) {
  if (!p) return p;
  for (const k of ['colours', 'sizes', 'customization_methods', 'industries', 'tags']) p[k] = parseJson(p[k], []);
  p.specs = parseJson(p.specs, {}); p.render = parseJson(p.render, {});
  return p;
}

export function departments() { return getDb().prepare('SELECT * FROM departments ORDER BY sort').all(); }
export function department(slug) { return getDb().prepare('SELECT * FROM departments WHERE slug = ?').get(slug); }
export function categoriesOf(deptId) {
  return getDb().prepare(`SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status='active') AS n FROM categories c WHERE department_id = ? ORDER BY sort`).all(deptId)
    .map(c => ({ ...c, styles: parseJson(c.styles, []) }));
}
export function navTree() {
  return departments().map(d => ({ ...d, categories: categoriesOf(d.id) }));
}

export const SORTS = { featured: 'p.featured DESC, p.sort', name: 'p.name COLLATE NOCASE', newest: 'p.created_at DESC, p.id DESC' };

export function listProducts(f = {}) {
  const where = ["p.status = 'active'"], args = [];
  if (f.departmentId) { where.push('p.department_id = ?'); args.push(f.departmentId); }
  if (f.categoryId) { where.push('p.category_id = ?'); args.push(f.categoryId); }
  if (f.style) { where.push('p.style = ?'); args.push(f.style); }
  if (f.customizable) { where.push('p.customizable = 1'); }
  if (f.colour) { where.push('EXISTS (SELECT 1 FROM json_each(p.colours) j WHERE lower(j.value) LIKE ?)'); args.push(`%${String(f.colour).toLowerCase()}%`); }
  if (f.material) { where.push('lower(p.material) = ?'); args.push(String(f.material).toLowerCase()); }
  if (f.pattern) { where.push('lower(p.pattern) = ?'); args.push(String(f.pattern).toLowerCase()); }
  if (f.size) { where.push('EXISTS (SELECT 1 FROM json_each(p.sizes) j WHERE j.value = ?)'); args.push(String(f.size)); }
  if (f.industry) { where.push('EXISTS (SELECT 1 FROM json_each(p.industries) j WHERE j.value = ?)'); args.push(f.industry); }
  if (f.q) {
    const terms = String(f.q).toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);
    for (const t of terms) {
      where.push(`(lower(p.name) LIKE ? ESCAPE '\\' OR lower(p.sku) LIKE ? ESCAPE '\\' OR lower(coalesce(p.style,'')) LIKE ? ESCAPE '\\' OR lower(coalesce(p.material,'')) LIKE ? ESCAPE '\\' OR lower(c.name) LIKE ? ESCAPE '\\' OR lower(d.name) LIKE ? ESCAPE '\\')`);
      const like = `%${t.replace(/[\\%_]/g, (m) => '\\' + m)}%`;
      args.push(like, like, like, like, like, like);
    }
  }
  const order = SORTS[f.sort] || SORTS.featured;
  const limit = Math.min(Math.max(Number(f.limit) || 24, 1), 96), page = Math.max(Number(f.page) || 1, 1);
  const base = `FROM products p JOIN departments d ON d.id = p.department_id LEFT JOIN categories c ON c.id = p.category_id WHERE ${where.join(' AND ')}`;
  const db = getDb();
  const total = db.prepare(`SELECT COUNT(*) n ${base}`).get(...args).n;
  const rows = db.prepare(`SELECT ${PRODUCT_COLS} ${base} ORDER BY ${order} LIMIT ? OFFSET ?`).all(...args, limit, (page - 1) * limit).map(hydrate);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

export function facets(scope = {}) {
  const where = ["p.status = 'active'"], args = [];
  if (scope.departmentId) { where.push('p.department_id = ?'); args.push(scope.departmentId); }
  if (scope.categoryId) { where.push('p.category_id = ?'); args.push(scope.categoryId); }
  const w = where.join(' AND ');
  const db = getDb();
  const col = (sql) => db.prepare(sql).all(...args).map(r => r.v).filter(Boolean);
  return {
    styles: col(`SELECT DISTINCT p.style v FROM products p WHERE ${w} ORDER BY v`),
    materials: col(`SELECT DISTINCT p.material v FROM products p WHERE ${w} ORDER BY v`),
    patterns: col(`SELECT DISTINCT p.pattern v FROM products p WHERE ${w} ORDER BY v`),
    colours: col(`SELECT DISTINCT trim(j.value) v FROM products p, json_each(p.colours) j WHERE ${w} ORDER BY v`).filter(c => !/custom|any /i.test(c)).slice(0, 24),
    sizes: col(`SELECT DISTINCT j.value v FROM products p, json_each(p.sizes) j WHERE ${w}`),
  };
}

export function productBySlug(slug) {
  const p = getDb().prepare(`SELECT ${PRODUCT_COLS} FROM products p JOIN departments d ON d.id = p.department_id LEFT JOIN categories c ON c.id = p.category_id WHERE p.slug = ? AND p.status = 'active'`).get(slug);
  if (!p) return null;
  hydrate(p);
  p.images = getDb().prepare('SELECT * FROM product_images WHERE product_id = ? ORDER BY sort, id').all(p.id);
  p.variants = getDb().prepare("SELECT id, sku, name, colour, size FROM product_variants WHERE product_id = ? AND status = 'active'").all(p.id);
  return p;
}
export function productById(id) {
  const p = getDb().prepare(`SELECT ${PRODUCT_COLS} FROM products p JOIN departments d ON d.id = p.department_id LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ?`).get(id);
  return hydrate(p);
}
export function related(p, n = 4) {
  return getDb().prepare(`SELECT ${PRODUCT_COLS} FROM products p JOIN departments d ON d.id = p.department_id LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.status='active' AND p.id != ? AND (p.category_id = ? OR p.department_id = ?) ORDER BY (p.category_id = ?) DESC, p.featured DESC, p.sort LIMIT ?`)
    .all(p.id, p.category_id, p.department_id, p.category_id, n).map(hydrate);
}
export function featured(n = 8) {
  return getDb().prepare(`SELECT ${PRODUCT_COLS} FROM products p JOIN departments d ON d.id = p.department_id LEFT JOIN categories c ON c.id = p.category_id WHERE p.status='active' AND p.featured = 1 ORDER BY p.sort LIMIT ?`).all(n).map(hydrate);
}
