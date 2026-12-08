const mongoose = require('mongoose');
const AiHistory = require('../models/AiHistory');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const Supplier = require('../models/Supplier');
const PurchaseOrder = require('../models/PurchaseOrder');
const PurchaseRequest = require('../models/PurchaseRequest');
const ProductSupplier = require('../models/ProductSupplier');
const Settings = require('../models/Settings');
const geminiService = require('../services/gemini');

// ─── Category-Aware Visual Environment Mapping ─────────────────────────────────

const CATEGORY_ENVIRONMENTS = {
  'electronics': 'premium futuristic technology studio with holographic ambient lighting, dark matte surfaces, subtle blue neon accents, circuit board patterns',
  'headphones': 'premium audio studio with acoustic wave visualizations, dark ambient lighting, subtle purple and blue neon, sound wave effects',
  'audio': 'premium audio studio with acoustic wave visualizations, dark ambient lighting, subtle purple and blue neon, sound wave effects',
  'smartphones': 'sleek minimal technology showroom with subtle reflections, dark surfaces, premium ambient lighting, glass surfaces',
  'phones': 'sleek minimal technology showroom with subtle reflections, dark surfaces, premium ambient lighting, glass surfaces',
  'mobile': 'sleek minimal technology showroom with subtle reflections, dark surfaces, premium ambient lighting, glass surfaces',
  'laptops': 'modern professional workspace with clean lines, warm ambient lighting, productivity atmosphere, minimal desk setup',
  'computers': 'modern professional workspace with clean lines, warm ambient lighting, productivity atmosphere, minimal desk setup',
  'watches': 'premium luxury showcase with velvet surfaces, dramatic spotlight, elegant dark ambience, reflective watch stand',
  'wearables': 'premium lifestyle tech showcase with gradient lighting, fitness atmosphere, dynamic energy',
  'shoes': 'dynamic urban sports environment with motion blur, energetic lighting, concrete textures, athletic energy',
  'footwear': 'dynamic urban sports environment with motion blur, energetic lighting, concrete textures, athletic energy',
  'fashion': 'premium fashion editorial set with soft diffused lighting, neutral tones, runway ambience, fabric textures',
  'clothing': 'premium fashion editorial set with soft diffused lighting, neutral tones, runway ambience, fabric textures',
  'apparel': 'premium fashion editorial set with soft diffused lighting, neutral tones, runway ambience, fabric textures',
  'cosmetics': 'luxury beauty studio with rose gold accents, soft glowing lighting, elegant marble surfaces, floral elements',
  'beauty': 'luxury beauty studio with rose gold accents, soft glowing lighting, elegant marble surfaces, floral elements',
  'home appliance': 'modern premium home interior with clean design, warm natural lighting, contemporary kitchen or living room',
  'appliances': 'modern premium home interior with clean design, warm natural lighting, contemporary kitchen or living room',
  'furniture': 'contemporary interior design space with warm ambient lighting, natural wood textures, premium styling, cozy atmosphere',
  'accessories': 'premium lifestyle display with elegant surfaces, sophisticated lighting, luxury atmosphere, velvet accents',
  'sports': 'high-energy sports arena environment with dynamic lighting, motion effects, competitive atmosphere',
  'gaming': 'futuristic gaming setup with RGB lighting, dark environment, neon glow, tech atmosphere',
  'toys': 'colorful playful environment with bright lighting, fun atmosphere, cheerful composition',
  'grocery': 'fresh market display with natural lighting, wooden surfaces, organic feel, farm-to-table aesthetic',
  'food': 'premium food photography setting with warm lighting, rustic textures, appetite-inducing composition',
};

function getCategoryEnvironment(category) {
  if (!category) return CATEGORY_ENVIRONMENTS['electronics'];
  const lower = category.toLowerCase().trim();
  if (CATEGORY_ENVIRONMENTS[lower]) return CATEGORY_ENVIRONMENTS[lower];
  for (const [key, env] of Object.entries(CATEGORY_ENVIRONMENTS)) {
    if (lower.includes(key) || key.includes(lower)) return env;
  }
  return 'premium commercial product photography studio with dramatic lighting, clean dark background, professional composition, elegant surfaces';
}

// ─── Promotional Intent Patterns (Server-Side) ────────────────────────────────

function parsePromotionalIntentServer(prompt) {
  if (!prompt || typeof prompt !== 'string') return { campaignType: 'GENERAL' };

  const result = { campaignType: 'GENERAL' };

  // Percentage discounts
  let m = prompt.match(/(\d+)\s*%\s*(off|discount|sale)/i) || prompt.match(/flat\s*(\d+)\s*%\s*off/i) || prompt.match(/(\d+)\s*percent\s*(off|discount)/i);
  if (m) {
    result.campaignType = 'DISCOUNT';
    result.discountPercentage = parseInt(m[1], 10);
    return result;
  }

  // Flat amount discounts
  m = prompt.match(/[₹$]?\s*(\d[\d,]*)\s*(off|discount)/i) || prompt.match(/flat\s*[₹$]?\s*(\d[\d,]*)\s*off/i);
  if (m) {
    result.campaignType = 'FLAT_OFF';
    result.discountAmount = parseFloat(m[1].replace(/,/g, ''));
    return result;
  }

  // BOGO
  if (/buy\s*(one|1)\s*get\s*(one|1)/i.test(prompt) || /bogo/i.test(prompt)) {
    result.campaignType = 'BOGO';
    return result;
  }

  // Seasonal
  if (/summer\s*sale/i.test(prompt)) { result.campaignType = 'SEASONAL'; result.seasonTag = 'SUMMER'; return result; }
  if (/winter\s*sale/i.test(prompt)) { result.campaignType = 'SEASONAL'; result.seasonTag = 'WINTER'; return result; }
  if (/monsoon\s*sale/i.test(prompt)) { result.campaignType = 'SEASONAL'; result.seasonTag = 'MONSOON'; return result; }

  // Festive
  const festiveMatch = prompt.match(/diwali|holi|christmas|eid|navratri/i);
  if (festiveMatch) { result.campaignType = 'FESTIVE'; result.festivalName = festiveMatch[0].toUpperCase(); return result; }
  if (/festive?\s*(offer|sale|deal)/i.test(prompt)) { result.campaignType = 'FESTIVE'; return result; }

  // Other types
  if (/clearance/i.test(prompt)) { result.campaignType = 'CLEARANCE'; return result; }
  if (/new\s*(launch|arrival)/i.test(prompt)) { result.campaignType = 'LAUNCH'; return result; }
  if (/flash\s*sale/i.test(prompt)) { result.campaignType = 'FLASH'; return result; }
  if (/mega\s*(sale|deal)/i.test(prompt)) { result.campaignType = 'MEGA'; return result; }
  if (/best\s*deal|special\s*offer/i.test(prompt)) { result.campaignType = 'DEAL'; return result; }

  return result;
}

// ─── Studio Variations & Dynamic Visual Prompt Variability Engine ──────────────

const STUDIO_SCENE_VARIATIONS = [
  'floating pedestal',
  'illuminated circular arch',
  'geometric marble plinths',
  'reflective dark glass floor',
  'suspended light beams',
  'brutalist stone slab',
  'ambient smoke haze',
  'floating geometric elements'
];

const LIGHTING_STYLES = [
  'dramatic chiaroscuro spotlight',
  'soft diffused wrap-around box lighting',
  'moody rim lighting',
  'high-key clean brightness',
  'volumetric god rays',
  'cyber neon glow'
];

const CAMERA_ANGLES = [
  'heroic eye-level perspective',
  'dramatic low-angle shot',
  '45-degree studio elevation',
  'clean frontal presentation'
];

const ART_STYLE_PROMPTS = {
  'commercial studio product photography': [
    (cat) => `Clean minimalist commercial studio photography backdrop for ${cat}, pristine white circular podium, softbox diffusion, studio rim lighting, 8k, modern advertising aesthetic, no text, no product`,
    (cat) => `High-contrast dramatic studio photography set for ${cat}, sharp directional key light, crisp blue rim backlight, dark graphite textured floor, empty center, no text, no product`,
    (cat) => `Modern architectural studio stage for ${cat}, clean geometric concrete plinths, subtle horizontal light beam, soft daylight fill, high-end retail lookbook, no text, no product`,
    (cat) => `Ethereal floating commercial showcase for ${cat}, luminous circular levitation glow, soft particle dust, suspended in clean studio space, 8k commercial render, no text, no product`,
  ],
  'neon cyberpunk luxury advertisement': [
    (cat) => `Cyberpunk neon futuristic dark backdrop for ${cat}, glowing cyan and magenta laser lights, wet reflective dark pavement floor, volumetric haze, synthwave tech aesthetic, no text, no product`,
    (cat) => `Holographic sci-fi technology staging for ${cat}, cyan digital grid matrix, glowing floating HUD targeting rings, dark obsidian pedestal, futuristic tech showroom, no text, no product`,
    (cat) => `Tokyo night neon street aesthetic for ${cat}, vibrant hot magenta and electric violet neon reflections, dark wet asphalt, misty atmospheric haze, cinematic cyberpunk luxury, no text, no product`,
    (cat) => `High-tech underground laboratory showcase for ${cat}, glowing cyan reactor ring, brushed titanium circular pedestal, electric sparks and circuit traces, Unreal Engine 5 render, no text, no product`,
  ],
  'minimalist luxury brand poster': [
    (cat) => `Ultra-minimalist architectural luxury editorial set for ${cat}, warm travertine stone, soft muted gold and beige daylight, fine art shadow play, high-fashion aesthetic, no text, no product`,
    (cat) => `High-fashion boutique travertine plinth for ${cat}, warm Mediterranean morning sunlight slicing across textured stone, delicate shadow silhouettes, Paris atelier luxury, no text, no product`,
    (cat) => `Bespoke luxury jewelry atelier showcase for ${cat}, golden arch halo, dark crushed velvet backdrop, soft champagne glow, fine gold dust particles, museum collection staging, no text, no product`,
    (cat) => `Vogue editorial minimalism luxury staging for ${cat}, Italian Carrara marble pedestal, fine gold leaf rim reflection, soft studio diffused spotlight, timeless elegance, no text, no product`,
  ],
  '3D hyperrealistic product render': [
    (cat) => `Hyperrealistic 3D CGI octane render stage for ${cat}, chrome and frosted glass geometric pedestals, iridescent ambient reflections, Unreal Engine 5 raytraced aesthetic, no text, no product`,
    (cat) => `Futuristic 3D chromatic aberration stage for ${cat}, floating polished chrome metallic rings, iridescent glass prism refractions, dark twilight void, 8k octane render, no text, no product`,
    (cat) => `Brutalist 3D CGI floating monolith platform for ${cat}, dark obsidian bevels, dual-tone violet and cyan rim light, specular reflections, product visualization CGI, no text, no product`,
    (cat) => `Ultra-modern 3D product showcase for ${cat}, luminous floating holographic capsule plinth, iridescent pearl finish, studio softbox ambient fill, Unreal Engine 5 render, no text, no product`,
  ],
  'vibrant pop retail poster': [
    (cat) => `Vibrant retro pop art commercial backdrop for ${cat}, bold saturated color blocking, bright yellow and coral gradients, Memphis geometric design elements, punchy retail aesthetic, no text, no product`,
    (cat) => `Comic book pop art dynamic burst for ${cat}, bold red and yellow radial sunburst rays, halftone dot textures, high-energy promotional sale staging, punchy modern retail, no text, no product`,
    (cat) => `Bold contemporary graphic pop art set for ${cat}, candy pink and lemon yellow diagonal motion stripes, hard drop shadows, punchy commercial advertising layout, no text, no product`,
    (cat) => `Playful pop art retail showcase for ${cat}, oversized colorful polka dots, vibrant coral and purple color clash, floating geometric confetti, punchy trendy storefront, no text, no product`,
  ],
  'golden hour warm lifestyle': [
    (cat) => `Cinematic golden hour warm sunlight backdrop for ${cat}, natural organic terracotta and linen, warm afternoon sunbeams, soft lens flare, premium lifestyle catalog aesthetic, no text, no product`,
    (cat) => `Dreamy warm sunset lighting set for ${cat}, floating golden dust bokeh particles, warm amber halo backlight, organic clay textures, luxury lifestyle magazine spread, no text, no product`,
    (cat) => `Tuscan sunset villa courtyard for ${cat}, warm stucco arch silhouette, late afternoon golden sun casting warm glow, natural terracotta plinth, organic lifestyle luxury, no text, no product`,
    (cat) => `Deep twilight golden hour transition for ${cat}, gradient from warm amber to rose dusk, soft atmospheric mist, polished warm stone pedestal, dramatic sunset glow, no text, no product`,
  ],
};

function buildVariedVisualPrompt(category, imageStyle, designVariation = 0) {
  const catTag = category ? category.toLowerCase().trim().slice(0, 24) : 'retail product';
  const list = ART_STYLE_PROMPTS[imageStyle] || ART_STYLE_PROMPTS['commercial studio product photography'];
  const idx = Math.max(0, Math.min(Number(designVariation) || 0, (list ? list.length - 1 : 0)));
  const builder = Array.isArray(list) ? list[idx] : list;
  let prompt = builder
    ? builder(catTag)
    : `Commercial ${catTag} backdrop, cinematic studio lighting, minimalist podium, empty center copy space, no text, no product, 8k retail photography.`;

  // Enforce prompt stays punchy, concise and strictly under 245 characters
  if (prompt.length > 245) {
    prompt = prompt.slice(0, 245).trim();
  }

  const scene = STUDIO_SCENE_VARIATIONS[idx % STUDIO_SCENE_VARIATIONS.length] || 'curated studio environment';
  const lighting = LIGHTING_STYLES[idx % LIGHTING_STYLES.length] || 'precision studio lighting';
  const angle = CAMERA_ANGLES[idx % CAMERA_ANGLES.length] || 'heroic eye-level perspective';
  return { prompt, scene, lighting, angle };
}

// ─── Fast Visual Fallback Backdrop Generator ───────────────────────────────────

function generateFallbackBackdrop(category, layoutStyle) {
  const PALETTES = {
    electronics: {
      gradient: 'linear-gradient(135deg, #090d16 0%, #0f172a 45%, #1e1b4b 100%)',
      accentGlow: 'radial-gradient(circle at 50% 40%, rgba(59, 130, 246, 0.25) 0%, transparent 65%)',
      primaryColor: '#3b82f6',
      ambientColor: '#1d4ed8'
    },
    headphones: {
      gradient: 'linear-gradient(135deg, #0d0b18 0%, #17102e 50%, #2e1065 100%)',
      accentGlow: 'radial-gradient(circle at 50% 35%, rgba(139, 92, 246, 0.25) 0%, transparent 65%)',
      primaryColor: '#8b5cf6',
      ambientColor: '#6d28d9'
    },
    audio: {
      gradient: 'linear-gradient(135deg, #0d0b18 0%, #17102e 50%, #2e1065 100%)',
      accentGlow: 'radial-gradient(circle at 50% 35%, rgba(139, 92, 246, 0.25) 0%, transparent 65%)',
      primaryColor: '#8b5cf6',
      ambientColor: '#6d28d9'
    },
    smartphones: {
      gradient: 'linear-gradient(135deg, #08121e 0%, #0c2033 50%, #164e63 100%)',
      accentGlow: 'radial-gradient(circle at 50% 30%, rgba(6, 182, 212, 0.22) 0%, transparent 60%)',
      primaryColor: '#06b6d4',
      ambientColor: '#0891b2'
    },
    phones: {
      gradient: 'linear-gradient(135deg, #08121e 0%, #0c2033 50%, #164e63 100%)',
      accentGlow: 'radial-gradient(circle at 50% 30%, rgba(6, 182, 212, 0.22) 0%, transparent 60%)',
      primaryColor: '#06b6d4',
      ambientColor: '#0891b2'
    },
    watches: {
      gradient: 'linear-gradient(135deg, #181206 0%, #291e0a 50%, #451a03 100%)',
      accentGlow: 'radial-gradient(circle at 50% 35%, rgba(245, 158, 11, 0.22) 0%, transparent 60%)',
      primaryColor: '#f59e0b',
      ambientColor: '#d97706'
    },
    wearables: {
      gradient: 'linear-gradient(135deg, #09131c 0%, #0e2433 50%, #083344 100%)',
      accentGlow: 'radial-gradient(circle at 50% 35%, rgba(6, 182, 212, 0.25) 0%, transparent 65%)',
      primaryColor: '#06b6d4',
      ambientColor: '#0891b2'
    },
    shoes: {
      gradient: 'linear-gradient(135deg, #1a0808 0%, #2d0e0e 50%, #450a0a 100%)',
      accentGlow: 'radial-gradient(circle at 50% 40%, rgba(239, 68, 68, 0.22) 0%, transparent 60%)',
      primaryColor: '#ef4444',
      ambientColor: '#dc2626'
    },
    footwear: {
      gradient: 'linear-gradient(135deg, #1a0808 0%, #2d0e0e 50%, #450a0a 100%)',
      accentGlow: 'radial-gradient(circle at 50% 40%, rgba(239, 68, 68, 0.22) 0%, transparent 60%)',
      primaryColor: '#ef4444',
      ambientColor: '#dc2626'
    },
    fashion: {
      gradient: 'linear-gradient(135deg, #180914 0%, #2e0e24 50%, #4a044e 100%)',
      accentGlow: 'radial-gradient(circle at 50% 35%, rgba(236, 72, 153, 0.22) 0%, transparent 60%)',
      primaryColor: '#ec4899',
      ambientColor: '#db2777'
    },
    clothing: {
      gradient: 'linear-gradient(135deg, #180914 0%, #2e0e24 50%, #4a044e 100%)',
      accentGlow: 'radial-gradient(circle at 50% 35%, rgba(236, 72, 153, 0.22) 0%, transparent 60%)',
      primaryColor: '#ec4899',
      ambientColor: '#db2777'
    },
    cosmetics: {
      gradient: 'linear-gradient(135deg, #190910 0%, #300d1c 50%, #4c0519 100%)',
      accentGlow: 'radial-gradient(circle at 50% 35%, rgba(244, 63, 94, 0.22) 0%, transparent 60%)',
      primaryColor: '#f43f5e',
      ambientColor: '#e11d48'
    },
    beauty: {
      gradient: 'linear-gradient(135deg, #190910 0%, #300d1c 50%, #4c0519 100%)',
      accentGlow: 'radial-gradient(circle at 50% 35%, rgba(244, 63, 94, 0.22) 0%, transparent 60%)',
      primaryColor: '#f43f5e',
      ambientColor: '#e11d48'
    },
    gaming: {
      gradient: 'linear-gradient(135deg, #090914 0%, #150d2a 50%, #3b0764 100%)',
      accentGlow: 'radial-gradient(circle at 50% 40%, rgba(168, 85, 247, 0.3) 0%, transparent 70%)',
      primaryColor: '#a855f7',
      ambientColor: '#7e22ce'
    },
    general: {
      gradient: 'linear-gradient(135deg, #0b0f19 0%, #111827 50%, #1f2937 100%)',
      accentGlow: 'radial-gradient(circle at 50% 35%, rgba(245, 158, 11, 0.2) 0%, transparent 65%)',
      primaryColor: '#f59e0b',
      ambientColor: '#d97706'
    }
  };

  const key = Object.keys(PALETTES).find(k => (category || '').toLowerCase().includes(k)) || 'general';
  const palette = PALETTES[key];

  return {
    type: 'css-backdrop',
    gradient: palette.gradient,
    accentGlow: palette.accentGlow,
    primaryColor: palette.primaryColor,
    ambientColor: palette.ambientColor,
    pattern: 'radial-vignette',
    layoutStyle: layoutStyle || 'hero-center',
    css: `background: ${palette.accentGlow}, ${palette.gradient};`
  };
}

// ─── Robust & Diverse Copy Fallback Generator ──────────────────────────────────

function generateDiverseFallbackCopy(campaignType, category, productDoc, promptText) {
  const HEADLINES_MAP = {
    DISCOUNT: ['GRAND SALE', 'MEGA DISCOUNT', 'EXCLUSIVE SAVINGS', 'PRICE DROP', 'LIMITED TIME SALE', 'SPECIAL OFFER'],
    FLAT_OFF: ['BIG SAVINGS', 'FLAT OFF DEAL', 'INSTANT CASH OFF', 'SPECIAL PRICE CUT', 'UNBEATABLE VALUE'],
    BOGO: ['BUY 1 GET 1 FREE', 'DOUBLE THE VALUE', 'TWO FOR ONE DEAL', 'BOGO SPECIAL', 'TWICE THE JOY'],
    SEASONAL: ['SEASONAL SPECIAL', 'LIMITED SEASON SALE', 'SEASON HIGHLIGHT', 'FRESH PICKS SALE'],
    FESTIVE: ['FESTIVE CELEBRATION', 'FESTIVAL SPECIAL', 'CELEBRATE & SAVE', 'FESTIVE BONANZA', 'MEGA CELEBRATION'],
    CLEARANCE: ['CLEARANCE SALE', 'LAST CHANCE SAVINGS', 'FINAL STOCK BLOWOUT', 'INVENTORY CLEARANCE'],
    LAUNCH: ['NEW ARRIVAL', 'JUST LAUNCHED', 'INTRODUCING THE BEST', 'FRESH COLLECTION', 'NEXT-GEN RELEASE'],
    DEAL: ['DEAL OF THE DAY', 'SPECIAL OFFER', 'HOT DEAL ALERT', 'TOP VALUE PICK'],
    MEGA: ['MEGA SALE EVENT', 'SUPER BLOCKBUSTER DEAL', 'MEGA VALUE DAYS', 'COLOSSAL SAVINGS'],
    FLASH: ['FLASH SALE', 'LIGHTNING DEAL', 'LIMITED TIME RUSH', 'HURRY LIMITED OFFER'],
    GENERAL: ['SPECIAL OFFER', 'PREMIUM SELECTION', 'EDITOR’S CHOICE', 'EXCLUSIVE SPOTLIGHT', 'TOP RATED PICK']
  };

  const SUBHEADLINES_MAP = {
    DISCOUNT: [
      'Unmatched quality now at an unbeatable price.',
      'Score massive savings on top-tier essentials today.',
      'Upgrade your lifestyle for significantly less.',
      'Premium performance meets incredible price drops.'
    ],
    FLAT_OFF: [
      'Direct instant discount applied at checkout.',
      'Huge cash savings on our highest-rated items.',
      'Premium engineering with direct price cuts.'
    ],
    BOGO: [
      'Double your joy without doubling the cost.',
      'Get twice the value on this exclusive offer.',
      'Buy one for you, get one free today.'
    ],
    SEASONAL: [
      'Curated essentials designed for the perfect season.',
      'Step into the new season in effortless comfort.',
      'Handpicked seasonal favorites now on special.'
    ],
    FESTIVE: [
      'Brighten up your celebrations with pure luxury.',
      'Celebrate special moments with premium gifts.',
      'Elevate your festive traditions with top picks.'
    ],
    CLEARANCE: [
      'Final remaining inventory at historically low prices.',
      'Grab top-rated items before they sell out completely.',
      'Once they are gone, they are gone for good.'
    ],
    LAUNCH: [
      'Next-generation design engineered for modern life.',
      'Experience our most advanced release yet.',
      'Crafted with perfection, ready for you today.'
    ],
    FLASH: [
      'Prices this low will not last long – act quickly.',
      'A limited-time flash event for smart shoppers.',
      'Fastest fingers get the biggest discounts.'
    ],
    GENERAL: [
      'Engineered for excellence and designed to impress.',
      'Premium craftsmanship with unbeatable everyday value.',
      'The perfect combination of style, comfort and power.',
      'Experience superior quality crafted for discerning tastes.'
    ]
  };

  const CTAS = ['SHOP NOW', 'GRAB DEAL', 'CLAIM OFFER', 'BUY TODAY', 'EXPLORE NOW', 'GET YOURS'];

  const CATEGORY_BENEFITS = {
    electronics: ['High Performance Tech', '1-Year Warranty Included', 'Ultra-Reliable Connectivity', 'Energy Efficient Design', 'Intelligent Power Control'],
    headphones: ['Immersive Spatial Audio', 'Extended Battery Life', 'Active Noise Reduction', 'Ergonomic Comfort Fit', 'Crystal Clear Mics'],
    audio: ['High-Fidelity Audio', 'Deep Dynamic Bass', 'Seamless Wireless Pairing', 'Ultra-Low Latency', 'Premium Acoustic Tuning'],
    smartphones: ['Vivid OLED Display', 'Pro Camera System', 'All-Day Rapid Charging', 'Ultra-Fast Performance', 'Sleek Ceramic Glass'],
    phones: ['Vivid OLED Display', 'Pro Camera System', 'All-Day Rapid Charging', 'Ultra-Fast Performance', 'Sleek Ceramic Glass'],
    laptops: ['High-Speed Processing', 'Crisp Retina-Grade Display', 'Ultra-Slim Portability', 'All-Day Battery Power', 'Backlit Precision Keyboard'],
    watches: ['Precision Craftsmanship', 'Water-Resistant Build', 'Scratch-Proof Crystal', 'Timeless Luxury Design', 'Comfortable Genuine Strap'],
    wearables: ['Accurate Health Tracking', 'Real-Time Smart Sync', 'Water & Sweat Resistant', 'Multi-Day Battery Life', 'Lightweight Sport Fit'],
    shoes: ['Max Cushioning & Support', 'Breathable Mesh Upper', 'High-Traction Grip', 'Shock-Absorbing Sole', 'Featherlight Feel'],
    footwear: ['Max Cushioning & Support', 'Breathable Mesh Upper', 'High-Traction Grip', 'Shock-Absorbing Sole', 'Featherlight Feel'],
    fashion: ['Premium Breathable Fabric', 'Tailored Modern Fit', 'Fade-Resistant Colors', 'Effortless Daily Elegance', 'Silky Soft Texture'],
    clothing: ['Premium Breathable Fabric', 'Tailored Modern Fit', 'Fade-Resistant Colors', 'Effortless Daily Elegance', 'Silky Soft Texture'],
    cosmetics: ['Dermatologist Approved', 'All-Day Natural Radiance', 'Cruelty-Free Ingredients', 'Featherlight Non-Greasy', 'Hydrating Formula'],
    beauty: ['Dermatologist Approved', 'All-Day Natural Radiance', 'Cruelty-Free Ingredients', 'Featherlight Non-Greasy', 'Hydrating Formula'],
    appliances: ['Whisper-Quiet Motor', 'Smart Eco-Saver Mode', 'Heavy-Duty Stainless Build', 'Quick Intuitive Controls', 'Durable Warranty'],
    furniture: ['Solid Sturdy Construction', 'Ergonomic Posture Support', 'Premium Stain-Resistant Finish', 'Modern Minimalist Aesthetic', 'Easy Assembly'],
    gaming: ['Ultra-Low Latency', 'Vibrant Custom RGB', 'Tournament Grade Sensors', 'Heavy-Duty Switch Rating', 'Ergonomic Grip'],
    grocery: ['100% Farm Fresh Quality', 'Natural & Unadulterated', 'Guaranteed Pure & Safe', 'Hygienically Packed', 'Pantry Essential'],
    food: ['Authentic Natural Taste', 'Zero Artificial Preservatives', 'Carefully Sourced Fresh', 'Rich Nutrient Profile', 'Gourmet Flavor'],
    general: ['100% Genuine Certified', 'Fast Priority Dispatch', 'Hassle-Free Returns', 'Customer Top-Rated', 'Rigorous Quality Checks']
  };

  const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffleAndPick = (arr, count) => {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  };

  const headlineList = HEADLINES_MAP[campaignType] || HEADLINES_MAP.GENERAL;
  const subheadlineList = SUBHEADLINES_MAP[campaignType] || SUBHEADLINES_MAP.GENERAL;

  const headline = pickRandom(headlineList);
  const subheadline = pickRandom(subheadlineList);
  const cta = pickRandom(CTAS);

  let benefits = [];
  const desc = productDoc?.description || '';
  if (desc && desc.length > 10) {
    const parts = desc.split(/[\n•\r;|]/)
      .map(s => s.trim())
      .filter(s => s.length >= 4 && s.length <= 40);
    if (parts.length >= 2) {
      benefits = shuffleAndPick(parts, Math.min(3, parts.length));
    }
  }

  if (benefits.length < 2) {
    const catKey = Object.keys(CATEGORY_BENEFITS).find(k => (category || '').toLowerCase().includes(k)) || 'general';
    const catList = CATEGORY_BENEFITS[catKey] || CATEGORY_BENEFITS.general;
    benefits = shuffleAndPick(catList, 3);
  }

  return { headline, subheadline, cta, benefits };
}

// ─── Generate Advertisement (New Primary Endpoint) ─────────────────────────────

exports.generateAdvertisement = async (req, res) => {
  try {
    const {
      productName,
      category,
      extraNotes,
      aspectStyle,
      aspectRatio,
      imageStyle,
      designVariation,
      productId,
      products: requestedProducts,
      productIds: requestedProductIds,
      mode: requestedMode,
      campaign: requestedCampaign,
      layout,
      layoutStyle: requestedLayoutStyle,
      dbImageUrl: clientDbImageUrl,
      imageUrl: clientImageUrl,
    } = req.body;
    const promptText = extraNotes ? extraNotes.trim() : '';

    const SINGLE_LAYOUTS = ['hero-center', 'modern-split', 'minimal-luxury', 'bold-promo', 'cyber-glass'];
    const DUAL_LAYOUTS = [
      'dual_spotlight',
      'side_by_side_combo',
      'premium_festival_bundle',
      'split_editorial',
      'product_combo_spotlight',
    ];
    const VALID_LAYOUTS = [...SINGLE_LAYOUTS, ...DUAL_LAYOUTS];

    // Normalize product selection list (supports `products`, `productIds`, or legacy single `productId`/`productName`)
    const inputItems = [];
    if (Array.isArray(requestedProducts) && requestedProducts.length > 0) {
      for (const item of requestedProducts) {
        if (typeof item === 'string') {
          inputItems.push({ productId: item });
        } else if (item && typeof item === 'object') {
          inputItems.push({
            productId: item.productId || item._id || item.id || null,
            productName: item.name || item.title || item.productName || null,
          });
        }
      }
    } else if (Array.isArray(requestedProductIds) && requestedProductIds.length > 0) {
      for (const id of requestedProductIds) {
        inputItems.push({ productId: id });
      }
    } else if (productId || productName) {
      inputItems.push({ productId: productId || null, productName: productName || null });
    }

    const inferredMode =
      requestedMode ||
      (inputItems.length === 2 ? 'dual' : inputItems.length > 2 ? 'multiple' : 'single');
    const isMultiMode = inferredMode === 'dual' || inferredMode === 'multiple' || inputItems.length > 1;

    if (inferredMode === 'dual' && inputItems.length < 2) {
      return res.status(400).json({ message: 'Please select 2 products for Dual Product mode.' });
    }
    if (inferredMode === 'multiple' && (inputItems.length < 2 || inputItems.length > 5)) {
      return res.status(400).json({ message: 'Please select between 2 and 5 products for Multiple Products mode.' });
    }

    // Check duplicate product IDs in multi-product mode
    const seenIds = new Set();
    for (const item of inputItems) {
      if (item.productId) {
        const key = String(item.productId);
        if (isMultiMode && seenIds.has(key)) {
          return res.status(400).json({ message: 'Duplicate products cannot be selected in the same combo.' });
        }
        seenIds.add(key);
      }
    }

    // 1. Fetch real Product details from MongoDB database (source of truth)
    const dbReady = mongoose.connection && mongoose.connection.readyState === 1;
    const productDocs = [];

    if (dbReady) {
      for (const item of inputItems) {
        let doc = null;
        try {
          if (item.productId && mongoose.isValidObjectId(item.productId)) {
            doc = await Product.findById(item.productId);
          }
          if (!doc && item.productName) {
            doc =
              (await Product.findOne({ title: item.productName })) ||
              (await Product.findOne({ name: item.productName }));
          }
        } catch (dbErr) {
          console.warn('MongoDB product lookup error:', dbErr.message);
        }

        if (!doc && isMultiMode) {
          return res.status(404).json({
            message: `Product "${item.productName || item.productId || 'Unknown'}" was not found in the database.`,
          });
        }
        if (doc) productDocs.push(doc);
      }

      // Legacy fallback: infer product from prompt if single mode and none found yet
      if (!isMultiMode && productDocs.length === 0 && promptText) {
        const words = promptText.split(/\s+/).filter((w) => w.length > 3);
        for (const word of words) {
          const doc =
            (await Product.findOne({ title: new RegExp(word, 'i') })) ||
            (await Product.findOne({ name: new RegExp(word, 'i') }));
          if (doc) {
            productDocs.push(doc);
            break;
          }
        }
      }
    }

    // Check duplicate resolved docs
    if (isMultiMode && productDocs.length > 1) {
      const docIds = new Set(productDocs.map((d) => String(d._id)));
      if (docIds.size < productDocs.length) {
        return res.status(400).json({ message: 'Duplicate products cannot be selected in the same combo.' });
      }
    }

    // Validate stock and product images for multi-product mode
    if (isMultiMode) {
      for (const doc of productDocs) {
        const name = doc.title || doc.name || 'Product';
        const stock =
          doc.currentStock !== undefined && doc.currentStock !== null
            ? doc.currentStock
            : doc.stockQuantity || 0;
        if (stock <= 0) {
          return res.status(400).json({
            message: `"${name}" is currently out of stock and cannot be used in a promotional combo.`,
            outOfStockProductId: doc._id,
          });
        }
        const img =
          doc.mainImage ||
          (doc.images && doc.images.length > 0 ? doc.images[0] : null) ||
          doc.imageUrl ||
          null;
        if (!img) {
          return res.status(400).json({
            message: `Product "${name}" is missing a product image. Please upload an image for this product before generating a multi-product poster.`,
            missingImageProductId: doc._id,
            missingImageProductName: name,
          });
        }
      }
    }

    // Validate and set layoutStyle
    const rawLayout = requestedLayoutStyle || layout;
    const normalizedLayout = rawLayout ? rawLayout.toLowerCase().trim() : '';
    let finalLayoutStyle;
    if (isMultiMode) {
      finalLayoutStyle = DUAL_LAYOUTS.includes(normalizedLayout) ? normalizedLayout : 'dual_spotlight';
    } else {
      finalLayoutStyle = VALID_LAYOUTS.includes(normalizedLayout) ? normalizedLayout : 'hero-center';
    }

    const primaryDoc = productDocs[0] || null;
    const finalProductName = isMultiMode
      ? productDocs.map((d) => d.title || d.name).join(' + ')
      : primaryDoc
      ? primaryDoc.title || primaryDoc.name
      : productName || 'Product';
    const productCategory = primaryDoc
      ? primaryDoc.categoryName || primaryDoc.category || category || 'General'
      : category || 'General';
    const brand = primaryDoc ? primaryDoc.brand || '' : '';
    const productDesc = isMultiMode
      ? productDocs
          .map((d) => `${d.title || d.name}: ${d.description || d.categoryName || d.category || ''}`)
          .join(' | ')
      : primaryDoc
      ? primaryDoc.description || ''
      : '';

    const clientPassedImage = clientDbImageUrl || clientImageUrl || req.body.image || null;
    const dbImageUrl = primaryDoc
      ? primaryDoc.mainImage ||
        (primaryDoc.images && primaryDoc.images.length > 0 ? primaryDoc.images[0] : null) ||
        primaryDoc.imageUrl ||
        clientPassedImage ||
        null
      : clientPassedImage || null;

    // 2. Determine discount & campaign intent (structured campaign overrides prompt if explicitly provided)
    const intent = parsePromotionalIntentServer(promptText);
    const structuredDiscountType = requestedCampaign?.discountType
      ? String(requestedCampaign.discountType).toLowerCase()
      : null;
    const structuredDiscountVal =
      requestedCampaign?.discountValue !== undefined && requestedCampaign?.discountValue !== null
        ? Number(requestedCampaign.discountValue)
        : null;

    let activeDiscountType = 'none';
    let discountPercentage = null;
    let discountAmount = null;

    if (structuredDiscountType === 'percentage' && structuredDiscountVal > 0) {
      if (structuredDiscountVal < 0 || structuredDiscountVal >= 100) {
        return res.status(400).json({ message: 'Invalid discount percentage. Must be between 1% and 99%.' });
      }
      activeDiscountType = 'percentage';
      discountPercentage = structuredDiscountVal;
      intent.campaignType = 'DISCOUNT';
    } else if (structuredDiscountType === 'flat' && structuredDiscountVal > 0) {
      if (structuredDiscountVal < 0) {
        return res.status(400).json({ message: 'Discount amount cannot be negative.' });
      }
      activeDiscountType = 'flat';
      discountAmount = structuredDiscountVal;
      intent.campaignType = 'FLAT_OFF';
    } else if (structuredDiscountType === 'bogo') {
      activeDiscountType = 'bogo';
      intent.campaignType = 'BOGO';
    } else if (intent.campaignType === 'DISCOUNT' && intent.discountPercentage) {
      if (intent.discountPercentage < 0 || intent.discountPercentage >= 100) {
        return res.status(400).json({ message: 'Invalid discount percentage. Must be between 1% and 99%.' });
      }
      activeDiscountType = 'percentage';
      discountPercentage = intent.discountPercentage;
    } else if (intent.campaignType === 'FLAT_OFF' && intent.discountAmount) {
      activeDiscountType = 'flat';
      discountAmount = intent.discountAmount;
    } else if (intent.campaignType === 'BOGO') {
      activeDiscountType = 'bogo';
    }

    // 3. Calculate pricing programmatically from DB prices (source of truth)
    const resolvedProducts = productDocs.map((doc) => {
      const pPrice = Number(doc.sellingPrice || doc.price || 0);
      const pMrp = Number(doc.mrp || pPrice || 0);
      const pStock =
        doc.currentStock !== undefined && doc.currentStock !== null
          ? doc.currentStock
          : doc.stockQuantity || 0;
      const pImage =
        doc.mainImage ||
        (doc.images && doc.images.length > 0 ? doc.images[0] : null) ||
        doc.imageUrl ||
        null;
      let pDiscounted = null;
      if (activeDiscountType === 'percentage' && discountPercentage && pPrice > 0) {
        pDiscounted = Math.round(pPrice * (1 - discountPercentage / 100) * 100) / 100;
      }
      return {
        productId: String(doc._id),
        name: doc.title || doc.name || 'Product',
        brand: doc.brand || '',
        category: doc.categoryName || doc.category || 'General',
        originalPrice: pPrice,
        mrp: pMrp,
        discountedPrice: pDiscounted,
        stock: pStock,
        dbImageUrl: pImage,
        imageUrl: pImage,
      };
    });

    const originalPrice = isMultiMode
      ? resolvedProducts.reduce((sum, p) => sum + p.originalPrice, 0)
      : primaryDoc
      ? Number(primaryDoc.sellingPrice || primaryDoc.price || 0)
      : 0;

    let discountedPrice = null;
    let offerText = null;
    let savingsAmount = 0;

    if (activeDiscountType === 'percentage' && discountPercentage && originalPrice > 0) {
      savingsAmount = Math.round(originalPrice * (discountPercentage / 100) * 100) / 100;
      discountedPrice = Math.max(0, Math.round((originalPrice - savingsAmount) * 100) / 100);
      offerText = `${discountPercentage}% OFF`;
    } else if (activeDiscountType === 'flat' && discountAmount && originalPrice > 0) {
      if (discountAmount >= originalPrice) {
        return res.status(400).json({
          message: 'Invalid discount: flat discount amount cannot equal or exceed the total product price.',
        });
      }
      savingsAmount = Math.round(discountAmount * 100) / 100;
      discountedPrice = Math.max(0, Math.round((originalPrice - discountAmount) * 100) / 100);
      offerText = `FLAT ₹${discountAmount.toLocaleString('en-IN')} OFF`;
      discountPercentage = Math.round((discountAmount / originalPrice) * 100);
    } else if (activeDiscountType === 'bogo') {
      offerText = 'BUY 1 GET 1 FREE';
    }

    const comboPricing = {
      originalComboPrice: Math.round(originalPrice * 100) / 100,
      discountType: activeDiscountType,
      discountValue: activeDiscountType === 'percentage' ? discountPercentage : discountAmount || 0,
      discountPercentage,
      discountAmount: savingsAmount,
      finalComboPrice: discountedPrice != null ? discountedPrice : Math.round(originalPrice * 100) / 100,
      savingsAmount,
    };

    // 4. Use Gemini to extract copy (supports single and multi-product combo)
    let benefits = [];
    let headline = '';
    let subheadline = '';
    let cta = '';

    const productSummaryForAi = isMultiMode
      ? resolvedProducts
          .map((p, idx) => `Product ${idx + 1}: ${p.name} (${p.brand || 'Generic'}, ${p.category}, ₹${p.originalPrice})`)
          .join('\n')
      : `Product Name: ${finalProductName}\nBrand: ${brand || 'N/A'}\nCategory: ${productCategory}\nPrice: ₹${originalPrice}\nDescription: ${productDesc || 'Not available'}`;

    const geminiPrompt = `You are a retail marketing AI assistant. Given the following ${isMultiMode ? 'combo products' : 'product'} and user prompt, generate advertisement copy. Return ONLY a JSON object with no other text.

${productSummaryForAi}
${isMultiMode ? `Combo Original Price: ₹${comboPricing.originalComboPrice}\nCombo Final Price: ₹${comboPricing.finalComboPrice}` : ''}
${requestedCampaign?.name ? `Campaign Name: ${requestedCampaign.name}` : ''}
${requestedCampaign?.targetAudience ? `Target Audience: ${requestedCampaign.targetAudience}` : ''}
User Request: ${promptText || 'Create an advertisement'}
Campaign Type: ${intent.campaignType}
${discountPercentage ? `Discount: ${discountPercentage}%` : ''}

Return JSON with these fields:
- "headline": A strong 2-4 word campaign headline (e.g., ${isMultiMode ? '"THE ULTIMATE TECH COMBO", "FESTIVAL COMBO OFFER"' : '"GRAND SALE", "MEGA DEAL"'}). Keep it SHORT.
- "subheadline": A catchy marketing tagline, 4-8 words max.
- "cta": A call-to-action text, 2-4 words (e.g., ${isMultiMode ? '"SHOP THE COMBO NOW", "GRAB THE BUNDLE"' : '"SHOP NOW", "BUY NOW"'}).
- "benefits": An array of 2-4 short benefits/features (2-4 words max each). Never invent specific specs.

Return ONLY the JSON object, no markdown, no backticks.`;

    const geminiResponse = await geminiService.generateAdCopy(geminiPrompt);
    const geminiResult = geminiResponse.ok ? geminiResponse.data : null;
    if (geminiResult) {
      headline = (geminiResult.headline || '').trim();
      subheadline = (geminiResult.subheadline || '').trim();
      cta = (geminiResult.cta || '').trim();
      benefits = Array.isArray(geminiResult.benefits)
        ? geminiResult.benefits.map(b => String(b).trim()).filter(Boolean).slice(0, 4)
        : [];
    }

    const fallbackCopy = generateDiverseFallbackCopy(intent.campaignType, productCategory, primaryDoc, promptText);
    if (!headline) {
      headline = isMultiMode
        ? (requestedCampaign?.name ? requestedCampaign.name.toUpperCase().slice(0, 32) : 'ULTIMATE COMBO OFFER')
        : fallbackCopy.headline;
    }
    if (!subheadline) {
      subheadline = isMultiMode
        ? `Bundle ${resolvedProducts.map((p) => p.name.split(' ').slice(0, 2).join(' ')).join(' + ')} & Save Big`
        : fallbackCopy.subheadline;
    }
    if (!cta) {
      cta = isMultiMode ? 'SHOP THE COMBO NOW' : fallbackCopy.cta;
    }
    if (!benefits || benefits.length === 0) {
      benefits = fallbackCopy.benefits;
    }

    // 5. Get promotional label
    const PROMO_LABELS = {
      DISCOUNT: isMultiMode ? 'COMBO DEAL' : 'LIMITED TIME OFFER',
      FLAT_OFF: 'EXCLUSIVE DEAL',
      BOGO: 'DOUBLE VALUE',
      SEASONAL: 'SEASONAL SPECIAL',
      FESTIVE: 'FESTIVAL SPECIAL',
      CLEARANCE: 'LAST CHANCE',
      LAUNCH: 'JUST ARRIVED',
      DEAL: 'BEST VALUE',
      MEGA: 'MEGA DEAL',
      FLASH: 'FLASH DEAL',
      GENERAL: isMultiMode ? 'CURATED COMBO' : 'FEATURED',
    };
    const promotionalLabel = PROMO_LABELS[intent.campaignType] || 'FEATURED';

    // 6. Build AI visual prompt
    const currentDesignVariation = Number(designVariation) || 0;
    const { prompt: aiVisualPrompt, scene: sceneVariation, lighting: lightingStyle, angle: cameraAngle } =
      buildVariedVisualPrompt(productCategory, imageStyle, currentDesignVariation);

    const seed = Math.floor(Math.random() * 900000) + 100000;
    const posterImageUrl = null;
    const fallbackBackdrop = generateFallbackBackdrop(productCategory, finalLayoutStyle);

    // 9. Fetch store settings
    let storeInfo = null;
    try {
      if (dbReady) {
        const settings = await Settings.findOne();
        if (settings) {
          storeInfo = {
            shopName: settings.shopName || null,
            email: settings.email || null,
            phone: settings.phone || null,
            tagline: settings.tagline || null,
          };
          Object.keys(storeInfo).forEach(k => { if (!storeInfo[k]) delete storeInfo[k]; });
          if (Object.keys(storeInfo).length === 0) storeInfo = null;
        }
      }
    } catch (e) {
      console.warn('Could not fetch store settings:', e.message);
    }

    const resolvedAspect = aspectStyle || (aspectRatio === '9:16' ? 'story' : aspectRatio === '16:9' ? 'landscape' : 'square');

    // 10. Build the full advertisement data model
    const advertisementData = {
      isMultiProduct: isMultiMode,
      productMode: inferredMode,
      products: resolvedProducts,
      comboPricing,
      campaign: requestedCampaign || null,

      // Primary / backward-compatible product info
      productName: finalProductName,
      brand: brand || null,
      category: productCategory,
      productDesc,
      dbImageUrl,

      // Pricing
      originalPrice,
      discountPercentage,
      discountAmount,
      discountedPrice,

      // Campaign
      campaignType: intent.campaignType,
      headline: headline.toUpperCase(),
      subheadline,
      offerText,
      promotionalLabel: promotionalLabel.toUpperCase(),
      cta: cta.toUpperCase(),
      benefits,

      // Visual
      posterImageUrl,
      aspectStyle: resolvedAspect,
      imageStyle: imageStyle || 'commercial studio product photography',
      designVariation: currentDesignVariation,
      aiVisualPrompt,
      sceneVariation,
      lightingStyle,
      cameraAngle,
      fallbackBackdrop,

      // Layout
      layoutStyle: finalLayoutStyle,
      layout: finalLayoutStyle,

      // Store info
      storeInfo,

      // Meta
      seed,
      generatedAt: new Date().toISOString(),
    };

    // 11. Save to history (non-blocking)
    try {
      if (dbReady) {
        await AiHistory.create({
          module: 'ADVERTISEMENT_GENERATOR',
          promptInput: `Generate ${inferredMode} advertisement for ${finalProductName}. Prompt: ${promptText}`,
          aiResponse: advertisementData,
          tokensUsed: geminiResult ? 300 : 50,
        });
      }
    } catch (histErr) {
      console.warn('AiHistory logging skipped:', histErr.message);
    }

    res.json(advertisementData);
  } catch (error) {
    console.error('Advertisement generation error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Generate AI Marketing Image (Legacy — kept for backward compatibility)
exports.generateCaption = async (req, res) => {
  try {
    const { productName, extraNotes, aspectStyle, imageStyle } = req.body;
    const promptText = extraNotes ? extraNotes.trim() : '';

    // 1. Fetch real Product details from MongoDB database
    let productDoc = null;
    if (productName) {
      productDoc = await Product.findOne({ title: productName }) || await Product.findOne({ name: productName });
    }
    if (!productDoc && promptText) {
      const words = promptText.split(/\s+/).filter((w) => w.length > 3);
      for (const word of words) {
        productDoc = await Product.findOne({ title: new RegExp(word, 'i') }) || await Product.findOne({ name: new RegExp(word, 'i') });
        if (productDoc) break;
      }
    }

    const finalProductName = productDoc ? (productDoc.title || productDoc.name) : (productName || 'Product');
    const category = productDoc ? (productDoc.categoryName || productDoc.category || 'General') : 'General';
    const price = productDoc ? (productDoc.sellingPrice || productDoc.price) : null;
    const productDesc = productDoc ? (productDoc.description || '') : '';
    const dbImageUrl = (productDoc && productDoc.images && productDoc.images.length > 0) ? productDoc.images[0] : (productDoc ? productDoc.imageUrl : null);

    // 2. Build detailed AI prompt recognizing the product & its image context
    const styleModifier = imageStyle || 'commercial studio product photography';
    const imagePromptText = promptText
      ? `high quality professional ${styleModifier} advertising poster for ${finalProductName}, ${promptText}, ${category}, ${price ? 'price tag ₹' + price : ''}, 8k resolution studio product photography, dramatic lighting, promotional advertisement poster`
      : `high quality professional ${styleModifier} advertising poster for ${finalProductName}, ${category}, ${price ? 'price tag ₹' + price : ''}, 8k resolution studio product photography, modern retail marketing banner`;

    // 3. Use built-in procedural templates (no external image service)
    const posterImageUrl = null;

    const result = {
      posterImageUrl,
      dbImageUrl,
      imagePrompt: imagePromptText,
      productName: finalProductName,
      category,
      price,
      productDesc,
      aspectStyle: aspectStyle || 'square',
    };

    await AiHistory.create({
      module: 'IMAGE_GENERATOR',
      promptInput: `Generate AI Image for ${finalProductName}. Prompt: ${promptText}`,
      aiResponse: result,
      tokensUsed: 200,
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// AI INSIGHTS ENGINE – Structured, Persistent, Actionable ML Platform
// ═══════════════════════════════════════════════════════════════════════════════

const AiInsight = require('../models/AiInsight');
const Campaign = require('../models/Campaign');
const Customer = require('../models/Customer');
const Festival = require('../models/Festival');
const MLModel = require('../models/MLModel');
const MLPrediction = require('../models/MLPrediction');
const { runFullIntelligenceAnalysis, initModelRegistry } = require('../ml/aiOrchestrator');
const { forecastSales } = require('../ml/salesForecaster');
const { forecastProductDemand } = require('../ml/demandForecaster');
const { forecastCampaign } = require('../ml/campaignForecaster');
const { mineAssociationRules } = require('../ml/associationMining');
const { performCustomerSegmentation } = require('../ml/rfmSegmentation');
const { detectAnomalies } = require('../ml/anomalyDetection');
const { calculateSmartReplenishments, analyzeSuppliersIntelligence } = require('../ml/replenishmentEngine');
const { evaluatePredictions } = require('../ml/evaluationEngine');
const { getDataHealthAndReadiness } = require('../ml/dataPipeline');

// ─── Generate Structured AI Insights via ML Pipeline ──────────────────────────
exports.generateInsights = async (req, res) => {
  try {
    const result = await runFullIntelligenceAnalysis();
    res.json({
      success: true,
      summary: `Generated ${result.totalInsightsGenerated} real ML insights and ${result.totalPredictionsStored} predictions.`,
      totalInsights: result.totalInsightsGenerated,
      count: result.totalInsightsGenerated,
      data: result.insights,
      insights: result.insights,
      notificationsSent: result.notificationsSent,
    });
  } catch (error) {
    console.error('Error generating ML insights:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Get Active Insights (with filters & grouping) ─────────────────────────────
exports.getInsights = async (req, res) => {
  try {
    const { type, category, status, priority, search } = req.query;
    const filter = {};

    if (type) filter.insightType = type;
    if (category && category !== 'ALL') {
      filter.$or = [{ insightType: category }, { category: category }];
    }
    if (status && status !== 'ALL') {
      filter.status = status;
    } else {
      filter.status = { $in: ['NEW', 'ACKNOWLEDGED', 'ACTED_ON'] };
    }
    if (priority && priority !== 'ALL') {
      filter.priority = priority;
    }

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { productName: { $regex: q, $options: 'i' } },
      ];
    }

    let insights = await AiInsight.find(filter).sort({ createdAt: -1 }).limit(100).lean();

    // If no insights exist, run analysis automatically once
    if (insights.length === 0 && (!status || status === 'ALL')) {
      await runFullIntelligenceAnalysis();
      insights = await AiInsight.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    }

    // Group by category/type
    const grouped = {};
    for (const ins of insights) {
      const catKey = ins.category || ins.insightType || 'GENERAL';
      if (!grouped[catKey]) grouped[catKey] = [];
      grouped[catKey].push(ins);
    }

    res.json({
      success: true,
      total: insights.length,
      count: insights.length,
      data: insights,
      insights,
      grouped,
    });
  } catch (error) {
    console.error('Error fetching insights:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Get Single Insight by ID ──────────────────────────────────────────────────
exports.getInsightById = async (req, res) => {
  try {
    const id = req.params.id;
    const insight = (id.startsWith('INS-') || id.startsWith('INV-'))
      ? await AiInsight.findOne({ insightId: id })
      : await AiInsight.findById(id);

    if (!insight) return res.status(404).json({ success: false, message: 'Insight not found' });
    res.json({ success: true, data: insight });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Get Insights by Category ──────────────────────────────────────────────────
exports.getInsightsByCategory = async (req, res) => {
  try {
    const cat = req.params.category.toUpperCase();
    const insights = await AiInsight.find({
      $or: [{ insightType: cat }, { category: cat }],
      status: { $in: ['NEW', 'ACKNOWLEDGED'] },
    }).sort({ createdAt: -1 }).lean();

    res.json({ success: true, total: insights.length, data: insights, insights });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Update Insight Status ──────────────────────────────────────────────────────
exports.updateInsightStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const id = req.params.id;
    const query = (id.startsWith('INS-') || id.startsWith('INV-')) ? { insightId: id } : { _id: id };

    const insight = await AiInsight.findOneAndUpdate(
      query,
      {
        status,
        ...(status === 'ACTED_ON' ? { actedOnAt: new Date() } : {}),
        ...(status === 'RESOLVED' ? { resolvedAt: new Date() } : {}),
      },
      { returnDocument: 'after' }
    );
    if (!insight) return res.status(404).json({ success: false, message: 'Insight not found' });
    res.json({ success: true, data: insight });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Execute Closed-Loop Action ─────────────────────────────────────────────────
exports.executeInsightAction = async (req, res) => {
  try {
    const id = req.params.id;
    const query = (id.startsWith('INS-') || id.startsWith('INV-')) ? { insightId: id } : { _id: id };
    const insight = await AiInsight.findOne(query);
    if (!insight) return res.status(404).json({ success: false, message: 'Insight not found' });

    let result = {};

    // 1. Purchase Request or Purchase Order Creation
    if (insight.actionType === 'CREATE_PURCHASE_REQUEST' || insight.actionType === 'CREATE_PURCHASE_ORDER' || insight.recommendedAction === 'CREATE_PURCHASE_ORDER') {
      const product = insight.productId ? await Product.findById(insight.productId) : null;
      const reorderQty = insight.supportingMetrics?.recommendedOrderQty || product?.reorderQuantity || 30;
      const supplierId = product?.preferredSupplierId || product?.primarySupplierId || null;
      const supplier = supplierId ? await Supplier.findById(supplierId) : null;

      // Create pre-filled PO
      const poNumber = `PO-AI-${Date.now().toString().slice(-6)}`;
      const unitCost = product?.costPrice || product?.supplierCostPrice || 1000;
      const totalCost = reorderQty * unitCost;

      const po = await PurchaseOrder.create({
        purchaseOrderNumber: poNumber,
        poNumber,
        supplierId: supplier?._id || null,
        supplierName: supplier?.companyName || supplier?.name || product?.primarySupplierName || 'Preferred Supplier',
        items: [{
          productId: insight.productId,
          productName: insight.productName || product?.title || product?.name || 'Item',
          quantity: reorderQty,
          orderedQuantity: reorderQty,
          unitCost,
          costPrice: unitCost,
          totalCost,
        }],
        totalAmount: totalCost,
        totalCost,
        priority: insight.priority === 'CRITICAL' ? 'Urgent' : 'High',
        status: 'Ordered',
        supplierNotes: `Generated from AI Insight: ${insight.title} (Shortage: ${insight.supportingMetrics?.projectedShortage || 0} units)`,
        expectedDeliveryDate: new Date(Date.now() + (product?.leadTimeDays || 3) * 24 * 60 * 60 * 1000),
      });

      insight.status = 'ACTED_ON';
      insight.actedOnAt = new Date();
      insight.resultingEntityId = po._id;
      insight.resultingEntityType = 'PurchaseOrder';
      await insight.save();

      result = { type: 'PurchaseOrder', entity: po, message: `Successfully raised Purchase Order #${poNumber}` };
    } else if (insight.actionType === 'CREATE_PROMOTION' || insight.actionType === 'CREATE_CAMPAIGN') {
      const campaign = await Campaign.create({
        campaignId: `CMP-AI-${Date.now().toString().slice(-6)}`,
        campaignName: `AI Campaign: ${insight.productName || insight.title}`,
        campaignType: 'PRODUCT_PROMO',
        productIds: insight.productId ? [insight.productId] : [],
        categoryIds: insight.categoryId ? [insight.categoryId] : [],
        description: insight.recommendation || insight.description,
        status: 'DRAFT',
        sourceInsightId: insight._id,
      });

      insight.status = 'ACTED_ON';
      insight.actedOnAt = new Date();
      insight.resultingEntityId = campaign._id;
      insight.resultingEntityType = 'Campaign';
      await insight.save();

      result = { type: 'Campaign', entity: campaign, message: `Created draft campaign for ${insight.productName || 'promotion'}` };
    } else {
      insight.status = 'ACKNOWLEDGED';
      await insight.save();
      result = { type: 'Acknowledged', message: 'Insight marked as acknowledged.' };
    }

    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Error executing insight action:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Retrain Models ─────────────────────────────────────────────────────────────
exports.retrainModels = async (req, res) => {
  try {
    const analysis = await runFullIntelligenceAnalysis();
    const evalResult = await evaluatePredictions();

    res.json({
      success: true,
      message: 'ML models successfully retrained and re-evaluated against sales ledger.',
      insightsUpdated: analysis.totalInsightsGenerated,
      predictionsStored: analysis.totalPredictionsStored,
      evaluation: evalResult,
      trainedAt: new Date(),
    });
  } catch (error) {
    console.error('Error retraining models:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Get Stored ML Predictions ──────────────────────────────────────────────────
exports.getPredictions = async (req, res) => {
  try {
    const { modelType, entityType } = req.query;
    const filter = {};
    if (modelType) filter.modelType = modelType;
    if (entityType) filter.entityType = entityType;

    const predictions = await MLPrediction.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, total: predictions.length, data: predictions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── ML Forecasting Endpoints ───────────────────────────────────────────────────
exports.getSalesForecast = async (req, res) => {
  try {
    const horizon = Number(req.query.horizon || 30);
    const forecast = await forecastSales(horizon);
    res.json({ success: true, ...forecast });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getProductDemandForecast = async (req, res) => {
  try {
    const productId = req.params.productId || null;
    const horizon = Number(req.query.horizon || 30);
    const forecast = await forecastProductDemand(productId, horizon);
    res.json({ success: true, ...forecast });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCampaignForecast = async (req, res) => {
  try {
    const campaignId = req.params.campaignId || null;
    const festivalName = req.query.name || null;
    const forecast = await forecastCampaign(campaignId, festivalName);
    res.json({ success: true, ...forecast });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Data Mining Endpoints ──────────────────────────────────────────────────────
exports.getCustomerSegments = async (req, res) => {
  try {
    const segments = await performCustomerSegmentation();
    res.json({ success: true, ...segments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getProductAssociations = async (req, res) => {
  try {
    const associations = await mineAssociationRules(req.query);
    res.json({ success: true, ...associations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAnomalies = async (req, res) => {
  try {
    const anomalies = await detectAnomalies();
    res.json({ success: true, ...anomalies });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getSupplierAnalysis = async (req, res) => {
  try {
    const suppliers = await analyzeSuppliersIntelligence();
    const replenishments = await calculateSmartReplenishments();
    res.json({ success: true, ...suppliers, replenishments: replenishments.recommendations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Model Registry & Readiness & Evaluation ───────────────────────────────────
exports.getModels = async (req, res) => {
  try {
    await initModelRegistry();
    const models = await MLModel.find().lean();
    res.json({ success: true, total: models.length, data: models });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAIHealth = async (req, res) => {
  try {
    const [health, gemini] = await Promise.all([
      getDataHealthAndReadiness(),
      geminiService.checkGeminiHealth({ force: req.query?.refresh === 'true' }),
    ]);
    res.json({ success: true, ...health, gemini });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getEvaluation = async (req, res) => {
  try {
    const evalResult = await evaluatePredictions();
    res.json({ success: true, ...evalResult });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// ─── Legacy getBusinessInsights (backward compatible) ───────────────────────────
exports.getBusinessInsights = async (req, res) => {
  // Redirect to new insights system
  try {
    const insights = await AiInsight.find({ status: { $in: ['NEW', 'ACKNOWLEDGED'] } })
      .sort({ createdAt: -1 }).limit(50).lean();

    if (insights.length === 0) {
      // No insights yet, trigger generation
      return exports.generateInsights(req, res);
    }

    res.json({
      summary: `${insights.length} active insights from real store data analysis.`,
      insights,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── AI Auto-Replenish (kept for backward compat) ───────────────────────────────
exports.autoReplenish = async (req, res) => {
  try {
    const products = await Product.find();
    const lowStock = products.filter((p) => {
      const stock = p.currentStock !== undefined ? p.currentStock : (p.stockQuantity || 0);
      const threshold = p.reorderLevel !== undefined ? p.reorderLevel : (p.minStockAlertThreshold || p.lowStockThreshold || 10);
      return stock <= threshold;
    });

    if (lowStock.length === 0) {
      return res.json({ message: 'No products currently require replenishment.', requestsCreated: 0 });
    }

    let createdRequests = 0;
    for (const p of lowStock) {
      let supplierId = p.preferredSupplierId || p.primarySupplierId;
      const reqQty = p.reorderQuantity || 20;
      await PurchaseRequest.create({
        requestId: `PR-AI-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`,
        requestedBy: 'AI Auto-Replenish',
        department: 'AI Procurement',
        items: [{ productId: p._id, productName: p.title || p.name, requestedQuantity: reqQty, recommendedSupplierId: supplierId, reason: `AI detected low stock (Current: ${p.currentStock}, Threshold: ${p.reorderLevel || p.minStockAlertThreshold})` }],
        priority: p.currentStock <= (p.safetyStock || 5) ? 'Urgent' : 'Normal',
        status: 'DRAFT',
        notes: 'Generated automatically by AI Auto-Replenish workflow.'
      });
      createdRequests++;
    }

    res.json({ message: `Successfully generated ${createdRequests} Purchase Request draft(s) for review.`, requestsCreated: createdRequests });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// AI MARKETING – Campaign Content Generation
// ═══════════════════════════════════════════════════════════════════════════════

exports.generateCampaignContent = async (req, res) => {
  try {
    const {
      productId,
      productName,
      products: requestedProducts,
      productIds: requestedProductIds,
      category,
      objective,
      targetCustomerGroup,
      discountValue,
      festivalName,
      channels,
    } = req.body;

    // Normalize single or multi-product inputs
    const lookupIds = [];
    if (Array.isArray(requestedProducts) && requestedProducts.length > 0) {
      for (const item of requestedProducts) {
        const id = typeof item === 'string' ? item : item?.productId || item?._id || item?.id;
        if (id) lookupIds.push(String(id));
      }
    } else if (Array.isArray(requestedProductIds) && requestedProductIds.length > 0) {
      for (const id of requestedProductIds) {
        if (id) lookupIds.push(String(id));
      }
    } else if (productId) {
      lookupIds.push(String(productId));
    }

    const uniqueIds = Array.from(new Set(lookupIds));
    const productDocs = [];
    for (const id of uniqueIds) {
      if (mongoose.isValidObjectId(id)) {
        const doc = await Product.findById(id).lean();
        if (doc) productDocs.push(doc);
      }
    }

    const isMulti = productDocs.length > 1;
    const primaryDoc = productDocs[0] || null;
    const pName = isMulti
      ? productDocs.map((d) => d.title || d.name).join(' + ')
      : productName || primaryDoc?.title || primaryDoc?.name || 'Product';
    const pCategory = isMulti
      ? Array.from(new Set(productDocs.map((d) => d.categoryName || d.category || 'General'))).join(' & ')
      : category || primaryDoc?.categoryName || primaryDoc?.category || 'General';

    const pct = Math.max(0, Math.min(95, Number(discountValue) || 0));
    const pPrice = productDocs.length > 0
      ? productDocs.reduce((sum, d) => sum + Number(d.sellingPrice || d.price || 0), 0)
      : 0;
    const discountedPrice = pct > 0 && pPrice > 0
      ? Math.round(pPrice * (1 - pct / 100) * 100) / 100
      : pPrice;

    const productBreakdown = isMulti
      ? productDocs
          .map((d, i) => `Product ${i + 1}: ${d.title || d.name} (₹${d.sellingPrice || d.price || 0})`)
          .join('\n')
      : `Product: ${pName}\nOriginal Price: ₹${pPrice}`;

    const prompt = `You are an expert retail marketing AI. Generate marketing campaign content for a supermarket ${isMulti ? 'combo bundle ' : ''}promotion.

${productBreakdown}
Category: ${pCategory}
${isMulti ? `Original Combo Price: ₹${pPrice}` : ''}
${pct ? `Discount: ${pct}% off (Final Price: ₹${discountedPrice})` : ''}
Objective: ${objective || 'Increase sales'}
${targetCustomerGroup ? `Target Audience: ${targetCustomerGroup}` : ''}
${festivalName ? `Festival / Campaign: ${festivalName}` : ''}
${channels ? `Channels: ${channels.join(', ')}` : ''}

Generate a JSON object with these fields:
- campaignTitle (catchy campaign name)
- campaignDescription (2-3 sentence campaign description mentioning ${isMulti ? 'all combo products' : 'the product'})
- whatsappMessage (short WhatsApp-friendly message with emojis, max 200 chars)
- smsMessage (SMS message, max 160 chars)
- emailSubject (compelling email subject line)
- emailBody (3-4 paragraph email body in HTML mentioning ${isMulti ? 'each product in the combo and the combo savings' : 'the product'})
- bannerText (short banner headline)
- shortCaption (social media caption, max 120 chars)
- longCaption (detailed social media post, 2-3 sentences)
- callToAction (CTA text)
- targetSegmentDescription (who should receive this)

Return ONLY valid JSON.`;

    const geminiResponse = await geminiService.generateMarketingCopy(prompt);
    const geminiResult = geminiResponse.ok ? geminiResponse.data : null;

    const fallback = {
      campaignTitle: `${festivalName ? festivalName + ' ' : ''}${isMulti ? 'Combo Offer' : pCategory + ' Sale'}`,
      campaignDescription: `Special ${isMulti ? 'bundle ' : ''}offer on ${pName}. ${pct ? `${pct}% off — now ₹${discountedPrice.toLocaleString('en-IN')}` : 'Limited time offer'}.`,
      whatsappMessage: `🎉 ${pct || 10}% OFF on ${pName}! ${pPrice > 0 ? `Now ₹${discountedPrice.toLocaleString('en-IN')}! ` : ''}Limited period. Shop now!`,
      smsMessage: `${pName} at ${pct || 10}% OFF${pPrice > 0 ? ` (₹${discountedPrice.toLocaleString('en-IN')})` : ''}. Visit RetailMind today!`.slice(0, 160),
      emailSubject: `Don't miss: ${pct || 10}% off ${pName}`,
      emailBody: `<p>Dear Customer,</p><p>We're excited to offer <strong>${pct || 10}% off</strong> on <strong>${pName}</strong>${pPrice > 0 ? ` — get it for just <strong>₹${discountedPrice.toLocaleString('en-IN')}</strong> (originally ₹${pPrice.toLocaleString('en-IN')})` : ''}.</p><p>Visit our store or shop online today!</p>`,
      bannerText: `${pct || 10}% OFF – ${pName}`,
      shortCaption: `${pName} – ${pct || 10}% off! 🔥`,
      longCaption: `Upgrade with ${pName} at an incredible ${pct || 10}% discount${pPrice > 0 ? ` (₹${discountedPrice.toLocaleString('en-IN')})` : ''}. Available for a limited time at RetailMind.`,
      callToAction: isMulti ? 'Shop the Combo Now' : 'Shop Now',
      targetSegmentDescription: targetCustomerGroup || `${pCategory} customers`,
    };

    const content = {
      ...(geminiResult || fallback),
      isMultiProduct: isMulti,
      products: productDocs.map((d) => ({
        productId: String(d._id),
        name: d.title || d.name,
        price: d.sellingPrice || d.price || 0,
      })),
      comboPricing: {
        originalComboPrice: pPrice,
        discountPercentage: pct,
        finalComboPrice: discountedPrice,
      },
    };

    await AiHistory.create({
      module: 'CAMPAIGN_CONTENT',
      promptInput: `Campaign content for ${pName}`,
      aiResponse: content,
      tokensUsed: 300,
    });

    res.json(content);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── Get AI Generation History ──────────────────────────────────────────────────
exports.getAIHistory = async (req, res) => {
  try {
    const history = await AiHistory.find().sort({ createdAt: -1 }).limit(50);
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};