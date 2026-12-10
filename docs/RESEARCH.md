# Cravattino — Research & References

Research was done before the visual direction was fixed. References are used for **inspiration and functional benchmarks only** — no branding, layouts, copy or imagery were copied.

## A. Product research (what informed the catalogue and studio options)

| Topic | Finding | Where it is used |
|---|---|---|
| Tie widths | Width is the main way ties are segmented. Common groupings: skinny ≈ 2", slim ≈ 2.5", narrow ≈ 3", standard 3.25–3.5", extra-wide 3.75"+ (TieMart, The Tie Bar size guides). Uniform ties are often ~3". Drake's calls its 8–8.5 cm tie its core width (The Rake). | Classic / Modern neckties taxonomy; studio "Blade width" option (standard ≈ 8 cm, slim ≈ 6 cm, skinny ≈ 5 cm) — labelled "approx." |
| Premium constructions | Grenadine is an open gauze-like weave suited to formal wear; seven-fold ties are folded from one piece of silk (Oliver Wicks, Trendhim). | Premium Neckties: Silk / Seven-fold / Grenadine |
| Custom logo ties | Typical B2B flows: upload logo, choose a pattern template, choose colours, receive a digital mockup; single centred logo near the tip, small upper logo, or repeated pattern (Knotty Tie, TieMart, Bows-N-Ties). MOQs vary widely (none for dye-sublimated polyester; 30–50+ for woven/silk). | Necktie logo zones (lower / upper / repeat / back label); MOQ handled per quotation; "digital proof before production" in terms |
| Ratchet / automatic belts | Track (ratchet) mechanism instead of holes, ~¼" micro-adjustment, cut-to-fit strap; 30–35 mm is standard for dress, 38–40 mm for casual. | Belt studio widths (30 / 35 / 40 mm), "Automatic / ratchet" buckle type, product specs |
| Shirt configurators | Proper Cloth, Charles Tyrwhitt and J.Hilburn let customers pick collar, cuff, contrast collar/cuff fabric, button colour, monogram position — options grouped by garment part. | Shirt colour channels (main / collar / cuff / button), collar & sleeve variants |
| Uniforms & scarves | Hospitality / airline suppliers sell coordinated tie + scarf sets; airlines use a signature scarf for brand identity (Work Uniform Company, Aquaholic, Studio 104). | Uniforms by industry; scarf as customizable product |

## B. Website design references

| Reference | Useful pattern | Why relevant | Adaptation for Cravattino |
|---|---|---|---|
| Drake's — https://www.drakes.com (via Mr Porter, The Armoury listings) | Product-first neckwear presentation, consistent flat-lay photography | Neckwear specialist | Consistent illustration/photo ground (#f3f1ec), large product imagery |
| E. Marinella — https://www.emarinella.eu | Heritage storytelling, restrained typography | Italian neckwear heritage matches "Cravattino" | Bodoni Moda display face; quiet layouts |
| Charvet — (luxury tie/shirt house) | Very restrained palette; product carries the page | Premium positioning | No gradients/clutter; one signature motif only |
| The Tie Bar — https://www.thetiebar.com/custom | Separate "custom" B2B path inside a retail site | Same dual B2C/B2B model | "For businesses" bar + Corporate page + Studio |
| Work Uniform Company — https://workuniformcompany.co.uk/collections/ties-scarves | Products grouped by industry use | B2B uniform journey | Uniforms organised by industry (#hotels, #airlines…) |
| Studio 104 — https://www.studio-104.com | Sector pages, process explanation | Corporate uniform programmes | "From inquiry to delivery" process; sector grid |
| Geiger branded clothing — https://uk.geiger.com/branded-clothing/ | Corporate branding services framed around brand consistency | Corporate branding | Corporate Solutions copy structure (bulk / branding / manufacturing / gifts) |

## C. Customization platform research

| Platform | Features observed | Adopted |
|---|---|---|
| Tie Solution configurator — https://www.tiesolution.org/en/design-ties-we-take-care-of-it/ | Logo upload + brand colours, designer sketch, non-binding offer, MOQ 50 | Quotation-based flow; "subject to confirmation" messaging |
| Contrado custom ties — https://contrado.com/custom-ties | Live preview ("3D previews"), print both sides | Live layered SVG preview, front/back views |
| Knotty Tie — https://www.knottytie.com/products/custom-topographic-1-logo-tie | Pattern templates + logo + colour choice, notes to designer | Pattern picker + colour channels + per-item instructions |
| TieMart custom logo ties — https://tiemart.com/pages/custom-logo-ties | Free digital mockup before purchase | Server-rendered preview attached to every inquiry |
| Proper Cloth — https://propercloth.com/design-a-shirt | Options grouped by part (collar, cuff, buttons), "garment image will not reflect all customizations" disclaimer | Per-part colours; preview disclaimer |
| Charles Tyrwhitt — https://www.charlestyrwhitt.com/us/custom/build-your-shirt | Step-by-step builder with editable summary | 4-step studio with editable review & collection |

Best practical features implemented: product-specific options only; predefined logo zones (not free placement — keeps every design producible); size slider within zone bounds; close-up view; multi-product collection submitted as one inquiry.

## D. Notification integration — Telegram vs WhatsApp

| Criterion | Telegram Bot API | WhatsApp Cloud API |
|---|---|---|
| Cost | Free; no per-message charge (Telegram Bot FAQ; paid only for >30 msg/s broadcasts) | Meta charges per delivered template message; since 1 Oct 2026 service replies are also billable beyond a free tier (Meta pricing docs, Sleekflow, Twilio notices) |
| Setup | Message @BotFather → token; get your chat ID. Minutes. | Meta Business account, business verification, phone number registration, approved message templates. Days. |
| Sending to the owner | Bot can message a private chat or group at any time | Business-initiated messages must use pre-approved templates outside a 24 h window |
| Files | sendPhoto / sendDocument, up to 50 MB via cloud API | Media supported, template restrictions apply |
| Reliability | Simple HTTPS API, documented flood limits | Reliable but more moving parts (templates, tokens that expire) |
| Complexity | Very low | Medium–high |

**Recommendation:** Telegram for launch (implemented). The notification layer is an outbox with channel field, so WhatsApp or email can be added later without changing the inquiry flow.

## E. Product imagery

The workspace cannot download web images, and copying supplier photos without a licence is not acceptable. Instead every product currently shows a **consistent vector illustration** generated from the same renderer as the studio (same light ground, lighting, shadow). Each product page says it is an illustration. When Cravattino uploads real photography in the admin (Products → Photography), it replaces the illustration automatically. Recommended: authorised supplier photography or a single studio shoot on a consistent light-grey ground.
