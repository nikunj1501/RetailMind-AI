/**
 * Advertisement Utilities
 * Client-side helpers for the AI Advertisement Generator.
 * Handles promotional intent parsing, price computation, category styling, etc.
 */

// ─── Promotional Intent Detection ──────────────────────────────────────────────

const INTENT_PATTERNS = [
  // Percentage discounts
  { regex: /(\d+)\s*%\s*(off|discount|sale)/i,         type: 'DISCOUNT',   extract: (m) => ({ discountPercentage: parseInt(m[1], 10) }) },
  { regex: /(flat|get)\s*(\d+)\s*%\s*off/i,            type: 'DISCOUNT',   extract: (m) => ({ discountPercentage: parseInt(m[2], 10) }) },
  { regex: /(\d+)\s*percent\s*(off|discount)/i,        type: 'DISCOUNT',   extract: (m) => ({ discountPercentage: parseInt(m[1], 10) }) },

  // Flat amount discounts
  { regex: /[₹$]?\s*(\d[\d,]*)\s*(off|discount)/i,     type: 'FLAT_OFF',   extract: (m) => ({ discountAmount: parseFloat(m[1].replace(/,/g, '')) }) },
  { regex: /flat\s*[₹$]?\s*(\d[\d,]*)\s*off/i,         type: 'FLAT_OFF',   extract: (m) => ({ discountAmount: parseFloat(m[1].replace(/,/g, '')) }) },

  // BOGO
  { regex: /buy\s*(one|1)\s*get\s*(one|1)\s*(free)?/i,  type: 'BOGO',      extract: () => ({}) },
  { regex: /bogo/i,                                      type: 'BOGO',      extract: () => ({}) },

  // Campaign types
  { regex: /summer\s*sale/i,      type: 'SEASONAL',   extract: () => ({ seasonTag: 'SUMMER' }) },
  { regex: /winter\s*sale/i,      type: 'SEASONAL',   extract: () => ({ seasonTag: 'WINTER' }) },
  { regex: /monsoon\s*sale/i,     type: 'SEASONAL',   extract: () => ({ seasonTag: 'MONSOON' }) },
  { regex: /festive?\s*(offer|sale|deal)/i, type: 'FESTIVE', extract: () => ({}) },
  { regex: /diwali|holi|christmas|eid|navratri/i, type: 'FESTIVE', extract: (m) => ({ festivalName: m[0].toUpperCase() }) },
  { regex: /clearance\s*(sale)?/i, type: 'CLEARANCE', extract: () => ({}) },
  { regex: /new\s*(launch|arrival)/i, type: 'LAUNCH',  extract: () => ({}) },
  { regex: /best\s*deal/i,        type: 'DEAL',       extract: () => ({}) },
  { regex: /special\s*offer/i,    type: 'DEAL',       extract: () => ({}) },
  { regex: /mega\s*(sale|deal)/i,  type: 'MEGA',      extract: () => ({}) },
  { regex: /flash\s*sale/i,       type: 'FLASH',      extract: () => ({}) },
];

/**
 * Parse a user prompt for promotional intent.
 * Returns { campaignType, discountPercentage?, discountAmount?, ... }
 */
export function parsePromotionalIntent(prompt) {
  if (!prompt || typeof prompt !== 'string') {
    return { campaignType: 'GENERAL' };
  }

  const result = { campaignType: 'GENERAL' };

  for (const pattern of INTENT_PATTERNS) {
    const match = prompt.match(pattern.regex);
    if (match) {
      result.campaignType = pattern.type;
      Object.assign(result, pattern.extract(match));
      // Don't break — later patterns may add more info (e.g., "summer sale 50% off")
      // But DO lock the campaignType to the first specific match for discount types
      if (['DISCOUNT', 'FLAT_OFF', 'BOGO'].includes(pattern.type)) {
        break;
      }
    }
  }

  return result;
}

// ─── Price Computation ─────────────────────────────────────────────────────────

/**
 * Calculate the discounted price from an original price and percentage.
 */
export function calculateDiscountedPrice(originalPrice, discountPercentage) {
  if (!originalPrice || !discountPercentage) return originalPrice;
  const discounted = originalPrice * (1 - discountPercentage / 100);
  return Math.round(discounted * 100) / 100; // round to 2 decimal places
}

/**
 * Calculate the discounted price from an original price and a flat amount.
 */
export function calculateFlatDiscountPrice(originalPrice, discountAmount) {
  if (!originalPrice || !discountAmount) return originalPrice;
  return Math.max(0, originalPrice - discountAmount);
}

/**
 * Format a price with Indian Rupee formatting.
 */
export function formatPrice(amount, currency = '₹') {
  if (amount == null || isNaN(amount)) return '';
  // Indian number formatting
  const formatted = amount.toLocaleString('en-IN', {
    minimumFractionDigits: amount % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${currency}${formatted}`;
}

// ─── Campaign Display Text Generators ──────────────────────────────────────────

const HEADLINES = {
  DISCOUNT:  ['GRAND SALE', 'MEGA SALE', 'BIG SAVINGS', 'LIMITED TIME SALE', 'PRICE DROP'],
  FLAT_OFF:  ['FLAT OFF DEAL', 'BIG SAVINGS', 'GRAND SALE', 'SPECIAL DEAL'],
  BOGO:      ['BUY 1 GET 1 FREE', 'DOUBLE THE VALUE', 'BOGO BONANZA'],
  SEASONAL:  ['SEASONAL SALE', 'SUMMER SALE', 'WINTER SALE', 'MONSOON DEALS'],
  FESTIVE:   ['FESTIVE OFFER', 'FESTIVAL SPECIAL', 'CELEBRATION DEALS'],
  CLEARANCE: ['CLEARANCE SALE', 'EVERYTHING MUST GO', 'FINAL CLEARANCE'],
  LAUNCH:    ['NEW ARRIVAL', 'JUST LAUNCHED', 'INTRODUCING'],
  DEAL:      ['SPECIAL OFFER', 'BEST DEAL', 'TOP DEAL'],
  MEGA:      ['MEGA SALE', 'MEGA DEAL', 'MEGA SAVINGS'],
  FLASH:     ['FLASH SALE', 'HURRY UP!', 'LIMITED TIME'],
  GENERAL:   ['SPECIAL OFFER', 'FEATURED PRODUCT', 'PREMIUM SELECTION'],
};

const CTAS = ['SHOP NOW', 'BUY NOW', 'GRAB THE DEAL', 'GET THE OFFER', 'ORDER NOW', 'DON\'T MISS OUT'];

const PROMO_LABELS = {
  DISCOUNT:  'LIMITED TIME OFFER',
  FLAT_OFF:  'EXCLUSIVE DEAL',
  BOGO:      'DOUBLE VALUE',
  SEASONAL:  'SEASONAL SPECIAL',
  FESTIVE:   'FESTIVAL SPECIAL',
  CLEARANCE: 'LAST CHANCE',
  LAUNCH:    'JUST ARRIVED',
  DEAL:      'BEST VALUE',
  MEGA:      'MEGA DEAL',
  FLASH:     'FLASH DEAL',
  GENERAL:   'FEATURED',
};

/**
 * Get a headline for the campaign type.
 */
export function getHeadline(campaignType, seasonTag, festivalName) {
  if (seasonTag && campaignType === 'SEASONAL') {
    return `${seasonTag} SALE`;
  }
  if (festivalName && campaignType === 'FESTIVE') {
    return `${festivalName} SPECIAL`;
  }
  const options = HEADLINES[campaignType] || HEADLINES.GENERAL;
  return options[Math.floor(Math.random() * options.length)];
}

/**
 * Get the offer display text.
 */
export function getOfferText(campaignType, discountPercentage, discountAmount) {
  if (campaignType === 'DISCOUNT' && discountPercentage) {
    return `${discountPercentage}% OFF`;
  }
  if (campaignType === 'FLAT_OFF' && discountAmount) {
    return `FLAT ₹${discountAmount.toLocaleString('en-IN')} OFF`;
  }
  if (campaignType === 'BOGO') {
    return 'BUY 1 GET 1 FREE';
  }
  return null;
}

/**
 * Get a CTA for the campaign.
 */
export function getCTA() {
  return CTAS[Math.floor(Math.random() * CTAS.length)];
}

/**
 * Get the promotional label.
 */
export function getPromotionalLabel(campaignType) {
  return PROMO_LABELS[campaignType] || PROMO_LABELS.GENERAL;
}

// ─── Category-Aware Visual Style Mapping ───────────────────────────────────────

const CATEGORY_STYLES = {
  'electronics': {
    environment: 'premium futuristic technology studio with holographic ambient lighting, dark matte surfaces, subtle blue neon accents',
    gradient: 'from-slate-900 via-blue-950 to-slate-900',
    accentColor: '#3b82f6',
    accentColorLight: '#60a5fa',
  },
  'headphones': {
    environment: 'premium audio studio with acoustic wave visualizations, dark ambient lighting, subtle purple and blue neon',
    gradient: 'from-slate-900 via-purple-950 to-slate-900',
    accentColor: '#8b5cf6',
    accentColorLight: '#a78bfa',
  },
  'smartphones': {
    environment: 'sleek minimal technology showroom with subtle reflections, dark surfaces, premium ambient lighting',
    gradient: 'from-gray-900 via-slate-900 to-gray-900',
    accentColor: '#06b6d4',
    accentColorLight: '#22d3ee',
  },
  'laptops': {
    environment: 'modern professional workspace with clean lines, warm ambient lighting, productivity atmosphere',
    gradient: 'from-slate-900 via-gray-900 to-slate-800',
    accentColor: '#10b981',
    accentColorLight: '#34d399',
  },
  'watches': {
    environment: 'premium luxury showcase with velvet surfaces, dramatic spotlight, elegant dark ambience',
    gradient: 'from-gray-900 via-amber-950 to-gray-900',
    accentColor: '#f59e0b',
    accentColorLight: '#fbbf24',
  },
  'shoes': {
    environment: 'dynamic urban sports environment with motion blur, energetic lighting, concrete textures',
    gradient: 'from-gray-900 via-red-950 to-gray-900',
    accentColor: '#ef4444',
    accentColorLight: '#f87171',
  },
  'fashion': {
    environment: 'premium fashion editorial set with soft diffused lighting, neutral tones, runway ambience',
    gradient: 'from-stone-900 via-rose-950 to-stone-900',
    accentColor: '#ec4899',
    accentColorLight: '#f472b6',
  },
  'clothing': {
    environment: 'premium fashion editorial set with soft diffused lighting, neutral tones, runway ambience',
    gradient: 'from-stone-900 via-rose-950 to-stone-900',
    accentColor: '#ec4899',
    accentColorLight: '#f472b6',
  },
  'cosmetics': {
    environment: 'luxury beauty studio with rose gold accents, soft glowing lighting, elegant marble surfaces',
    gradient: 'from-pink-950 via-rose-950 to-pink-950',
    accentColor: '#f43f5e',
    accentColorLight: '#fb7185',
  },
  'beauty': {
    environment: 'luxury beauty studio with rose gold accents, soft glowing lighting, elegant marble surfaces',
    gradient: 'from-pink-950 via-rose-950 to-pink-950',
    accentColor: '#f43f5e',
    accentColorLight: '#fb7185',
  },
  'home appliance': {
    environment: 'modern premium home interior with clean design, warm natural lighting, contemporary furniture',
    gradient: 'from-slate-900 via-teal-950 to-slate-900',
    accentColor: '#14b8a6',
    accentColorLight: '#2dd4bf',
  },
  'furniture': {
    environment: 'contemporary interior design space with warm ambient lighting, natural wood textures, premium styling',
    gradient: 'from-amber-950 via-stone-900 to-amber-950',
    accentColor: '#d97706',
    accentColorLight: '#fbbf24',
  },
  'accessories': {
    environment: 'premium lifestyle display with elegant surfaces, sophisticated lighting, luxury atmosphere',
    gradient: 'from-slate-900 via-indigo-950 to-slate-900',
    accentColor: '#6366f1',
    accentColorLight: '#818cf8',
  },
  'default': {
    environment: 'premium commercial product photography studio with dramatic lighting, clean dark background, professional composition',
    gradient: 'from-slate-900 via-gray-900 to-slate-900',
    accentColor: '#8b5cf6',
    accentColorLight: '#a78bfa',
  },
};

/**
 * Get category-specific visual style configuration.
 */
export function getCategoryStyle(category) {
  if (!category) return CATEGORY_STYLES.default;

  const lower = category.toLowerCase().trim();

  // Direct match
  if (CATEGORY_STYLES[lower]) return CATEGORY_STYLES[lower];

  // Partial match
  for (const [key, style] of Object.entries(CATEGORY_STYLES)) {
    if (lower.includes(key) || key.includes(lower)) {
      return style;
    }
  }

  return CATEGORY_STYLES.default;
}

// ─── Subheadline Generator ─────────────────────────────────────────────────────

const SUBHEADLINES = {
  DISCOUNT:  ['Unbeatable Price. Limited Stock.', 'Premium Quality. Half the Price.', 'Save Big Today!', 'Don\'t Miss This Deal!'],
  FLAT_OFF:  ['Exclusive Savings Await.', 'Your Wallet Will Thank You.', 'Grab It Before It\'s Gone.'],
  BOGO:      ['Double the Joy. Same Price.', 'Two for the Price of One.', 'Share the Love.'],
  SEASONAL:  ['The Best Deals of the Season.', 'Season\'s Biggest Savings.', 'Celebrate the Season with Savings.'],
  FESTIVE:   ['Celebrate with Great Deals.', 'Festive Cheer, Festive Prices.', 'Joy of Giving at Great Prices.'],
  CLEARANCE: ['Last Chance to Save.', 'Moving Fast. Act Now.', 'Everything Must Go!'],
  LAUNCH:    ['Be the First to Own It.', 'Experience the Future.', 'The Wait is Over.'],
  DEAL:      ['Smart Choice. Smart Price.', 'Value Meets Quality.', 'Your Best Deal Awaits.'],
  MEGA:      ['Massive Savings Ahead.', 'Go Big on Savings.', 'The Biggest Sale Yet.'],
  FLASH:     ['Lightning Fast Deals.', 'Blink and You\'ll Miss It.', 'Hours Left!'],
  GENERAL:   ['Discover Premium Quality.', 'Elevate Your Experience.', 'Quality You Can Trust.'],
};

export function getSubheadline(campaignType) {
  const options = SUBHEADLINES[campaignType] || SUBHEADLINES.GENERAL;
  return options[Math.floor(Math.random() * options.length)];
}

// ─── Advertisement Layout Styles ───────────────────────────────────────────────

export const LAYOUT_STYLES = [
  { id: 'hero-center', label: 'Spotlight Hero', icon: '🎯', desc: 'Centered podium spotlight' },
  { id: 'modern-split', label: 'Modern Split', icon: '⚡', desc: 'Two-tone editorial balance' },
  { id: 'minimal-luxury', label: 'Minimal Luxury', icon: '✨', desc: 'Refined boutique elegance' },
  { id: 'bold-promo', label: 'Bold Flash Sale', icon: '🔥', desc: 'High-impact discount flyer' },
  { id: 'cyber-glass', label: 'Cyber Glass', icon: '💎', desc: 'Frosted futuristic tech' },
];

export const DUAL_LAYOUT_STYLES = [
  { id: 'dual_spotlight', label: 'Dual Spotlight', icon: '🎯', desc: 'Left & right spotlight with central offer badge' },
  { id: 'side_by_side_combo', label: 'Side-by-Side Combo', icon: '⚖️', desc: 'Balanced showcases with individual & combo prices' },
  { id: 'premium_festival_bundle', label: 'Premium Festival Bundle', icon: '🪔', desc: 'Unified festival podium with bold combo offer' },
  { id: 'split_editorial', label: 'Split Editorial', icon: '⚡', desc: 'Dedicated product zone & editorial campaign copy' },
  { id: 'product_combo_spotlight', label: 'Product Combo Spotlight', icon: '✨', desc: 'Bundled depth stage with prominent savings' },
];

export function calculateComboPricing(products = [], discountType = 'none', discountValue = 0) {
  const validProducts = (products || []).filter(Boolean);
  const originalComboPrice = validProducts.reduce(
    (sum, p) => sum + (Number(p.sellingPrice || p.price || p.originalPrice) || 0),
    0
  );

  const val = Number(discountValue) || 0;
  let discountPercentage = null;
  let discountAmount = 0;
  let finalComboPrice = originalComboPrice;

  if (discountType === 'percentage' && val > 0 && val < 100 && originalComboPrice > 0) {
    discountPercentage = val;
    discountAmount = Math.round(originalComboPrice * (val / 100) * 100) / 100;
    finalComboPrice = Math.max(0, Math.round((originalComboPrice - discountAmount) * 100) / 100);
  } else if (discountType === 'flat' && val > 0 && val < originalComboPrice) {
    discountAmount = Math.round(val * 100) / 100;
    finalComboPrice = Math.max(0, Math.round((originalComboPrice - discountAmount) * 100) / 100);
    discountPercentage = originalComboPrice > 0 ? Math.round((discountAmount / originalComboPrice) * 100) : null;
  }

  return {
    originalComboPrice: Math.round(originalComboPrice * 100) / 100,
    discountType,
    discountValue: val,
    discountPercentage,
    discountAmount,
    finalComboPrice,
    savingsAmount: discountAmount,
  };
}

// ─── Visual Art Style Presets & Themes ─────────────────────────────────────────

// ─── Visual Art Style Presets & Multi-Design Variations ─────────────────────────

export const ART_STYLE_CONFIGS = {
  'commercial studio product photography': {
    id: 'commercial studio product photography',
    label: '📸 Commercial Studio',
    desc: 'Clean studio lighting',
    themeName: 'Commercial Studio',
    primaryColor: '#3b82f6',
    secondaryColor: '#60a5fa',
    accentGlow: 'rgba(59, 130, 246, 0.35)',
    accentBorder: 'rgba(59, 130, 246, 0.5)',
    designs: [
      {
        id: 'clean-minimalist',
        name: 'Pure Studio',
        desc: 'Clean white podium with balanced softbox diffusion',
        primaryColor: '#3b82f6',
        secondaryColor: '#60a5fa',
        accentGlow: 'rgba(59, 130, 246, 0.35)',
        accentBorder: 'rgba(59, 130, 246, 0.5)',
        baseGrad: 'radial-gradient(ellipse at 50% 30%, #161b2c 0%, #0c0f1a 50%, #05070d 100%)',
        spotlight: 'radial-gradient(circle at 50% 45%, rgba(59, 130, 246, 0.32) 0%, rgba(59, 130, 246, 0.08) 50%, transparent 75%)',
        pedestalBg: 'radial-gradient(circle at 45% 40%, #ffffff 0%, #f1f5f9 60%, #e2e8f0 100%)',
        pedestalBorder: 'rgba(59, 130, 246, 0.5)',
        buildPrompt: (cat, promo) =>
          `Clean minimalist commercial studio photography backdrop for ${cat}${promo}, pristine white circular podium, softbox diffusion, studio rim lighting, 8k, modern advertising aesthetic, no text, no product`,
      },
      {
        id: 'dramatic-rim',
        name: 'Dramatic Rim Light',
        desc: 'Sharp key light and deep graphite shadows',
        primaryColor: '#60a5fa',
        secondaryColor: '#93c5fd',
        accentGlow: 'rgba(96, 165, 250, 0.4)',
        accentBorder: 'rgba(96, 165, 250, 0.55)',
        baseGrad: 'radial-gradient(ellipse at 50% 25%, #131722 0%, #090c14 55%, #030408 100%)',
        spotlight: 'radial-gradient(circle at 35% 35%, rgba(59, 130, 246, 0.38) 0%, transparent 60%), radial-gradient(circle at 65% 55%, rgba(96, 165, 250, 0.28) 0%, transparent 60%)',
        pedestalBg: 'radial-gradient(circle at 50% 35%, #ffffff 0%, #e8edf5 65%, #cbd5e1 100%)',
        pedestalBorder: 'rgba(96, 165, 250, 0.6)',
        buildPrompt: (cat, promo) =>
          `High-contrast dramatic studio photography set for ${cat}${promo}, sharp directional key light, crisp blue rim backlight, dark graphite textured floor, empty center, no text, no product`,
      },
      {
        id: 'geometric-plinth',
        name: 'Architectural Plinth',
        desc: 'Clean geometric concrete stage with daylight beam',
        primaryColor: '#38bdf8',
        secondaryColor: '#bae6fd',
        accentGlow: 'rgba(56, 189, 248, 0.35)',
        accentBorder: 'rgba(56, 189, 248, 0.5)',
        baseGrad: 'linear-gradient(180deg, #182033 0%, #0d1220 50%, #060810 100%)',
        spotlight: 'radial-gradient(ellipse at 50% 50%, rgba(56, 189, 248, 0.28) 0%, transparent 65%)',
        pedestalBg: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #f3f6fa 60%, #dae2ed 100%)',
        pedestalBorder: 'rgba(56, 189, 248, 0.55)',
        buildPrompt: (cat, promo) =>
          `Modern architectural studio stage for ${cat}${promo}, clean geometric concrete plinths, subtle horizontal light beam, soft daylight fill, high-end retail lookbook, no text, no product`,
      },
      {
        id: 'floating-halo',
        name: 'Floating Halo Stage',
        desc: 'Suspended levitation ring with soft dust ambiance',
        primaryColor: '#2563eb',
        secondaryColor: '#60a5fa',
        accentGlow: 'rgba(37, 99, 235, 0.45)',
        accentBorder: 'rgba(37, 99, 235, 0.6)',
        baseGrad: 'radial-gradient(circle at 50% 40%, #172038 0%, #0c101d 50%, #05060b 100%)',
        spotlight: 'radial-gradient(circle at 50% 48%, rgba(96, 165, 250, 0.4) 0%, rgba(37, 99, 235, 0.15) 45%, transparent 70%)',
        pedestalBg: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #edf2f7 55%, #dbe4ee 100%)',
        pedestalBorder: 'rgba(37, 99, 235, 0.55)',
        buildPrompt: (cat, promo) =>
          `Ethereal floating commercial showcase for ${cat}${promo}, luminous circular levitation glow, soft particle dust, suspended in clean studio space, 8k commercial render, no text, no product`,
      },
    ],
  },
  'neon cyberpunk luxury advertisement': {
    id: 'neon cyberpunk luxury advertisement',
    label: '⚡ Neon Cyberpunk',
    desc: 'Vibrant neon reflections',
    themeName: 'Neon Cyberpunk',
    primaryColor: '#06b6d4',
    secondaryColor: '#ec4899',
    accentGlow: 'rgba(6, 182, 212, 0.45)',
    accentBorder: 'rgba(6, 182, 212, 0.6)',
    designs: [
      {
        id: 'laser-grid',
        name: 'Laser Grid Horizon',
        desc: 'Perspective cyber grid with wet floor reflections',
        primaryColor: '#06b6d4',
        secondaryColor: '#ec4899',
        accentGlow: 'rgba(6, 182, 212, 0.45)',
        accentBorder: 'rgba(6, 182, 212, 0.6)',
        baseGrad: 'radial-gradient(ellipse at 50% 30%, #0e0926 0%, #070515 50%, #030209 100%)',
        spotlight: 'radial-gradient(circle at 40% 40%, rgba(6, 182, 212, 0.42) 0%, transparent 60%), radial-gradient(circle at 65% 55%, rgba(236, 72, 153, 0.35) 0%, transparent 65%)',
        pedestalBg: 'radial-gradient(circle at 45% 40%, #ffffff 0%, #ecfeff 55%, #cffafe 85%, #083344 100%)',
        pedestalBorder: 'rgba(6, 182, 212, 0.7)',
        buildPrompt: (cat, promo) =>
          `Cyberpunk neon futuristic dark backdrop for ${cat}${promo}, glowing cyan and magenta laser lights, wet reflective dark pavement floor, volumetric haze, synthwave tech aesthetic, no text, no product`,
      },
      {
        id: 'hud-matrix',
        name: 'Holographic HUD',
        desc: 'Targeting HUD rings and cyan laser brackets',
        primaryColor: '#06b6d4',
        secondaryColor: '#a855f7',
        accentGlow: 'rgba(6, 182, 212, 0.5)',
        accentBorder: 'rgba(6, 182, 212, 0.65)',
        baseGrad: 'radial-gradient(circle at 50% 40%, #09132b 0%, #040816 55%, #010309 100%)',
        spotlight: 'radial-gradient(circle at 50% 50%, rgba(6, 182, 212, 0.48) 0%, rgba(168, 85, 247, 0.22) 50%, transparent 75%)',
        pedestalBg: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #ecfeff 50%, #a5f3fc 85%, #0e7490 100%)',
        pedestalBorder: 'rgba(6, 182, 212, 0.75)',
        buildPrompt: (cat, promo) =>
          `Holographic sci-fi technology staging for ${cat}${promo}, cyan digital grid matrix, glowing floating HUD targeting rings, dark obsidian pedestal, futuristic tech showroom, no text, no product`,
      },
      {
        id: 'electric-vapor',
        name: 'Electric Vapor Glow',
        desc: 'Tokyo night street aesthetic with hot magenta haze',
        primaryColor: '#ec4899',
        secondaryColor: '#06b6d4',
        accentGlow: 'rgba(236, 72, 153, 0.45)',
        accentBorder: 'rgba(236, 72, 153, 0.65)',
        baseGrad: 'radial-gradient(ellipse at 50% 35%, #1a0826 0%, #0e0317 50%, #050109 100%)',
        spotlight: 'radial-gradient(circle at 30% 40%, rgba(236, 72, 153, 0.45) 0%, transparent 60%), radial-gradient(circle at 70% 60%, rgba(6, 182, 212, 0.38) 0%, transparent 65%)',
        pedestalBg: 'radial-gradient(circle at 50% 40%, #ffffff 0%, #fdf2f8 50%, #fbcfe8 85%, #831843 100%)',
        pedestalBorder: 'rgba(236, 72, 153, 0.7)',
        buildPrompt: (cat, promo) =>
          `Tokyo night neon street aesthetic for ${cat}${promo}, vibrant hot magenta and electric violet neon reflections, dark wet asphalt, misty atmospheric haze, cinematic cyberpunk luxury, no text, no product`,
      },
      {
        id: 'cyber-plinth',
        name: 'Cybernetic Core',
        desc: 'Brushed titanium plinth with pulsing reactor ring',
        primaryColor: '#0284c7',
        secondaryColor: '#38bdf8',
        accentGlow: 'rgba(2, 132, 199, 0.5)',
        accentBorder: 'rgba(2, 132, 199, 0.65)',
        baseGrad: 'radial-gradient(circle at 50% 50%, #0a192f 0%, #060d1a 50%, #020408 100%)',
        spotlight: 'radial-gradient(circle at 50% 45%, rgba(6, 182, 212, 0.5) 0%, rgba(59, 130, 246, 0.2) 45%, transparent 70%)',
        pedestalBg: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #e0f2fe 55%, #7dd3fc 90%, #0369a1 100%)',
        pedestalBorder: 'rgba(56, 189, 248, 0.7)',
        buildPrompt: (cat, promo) =>
          `High-tech underground laboratory showcase for ${cat}${promo}, glowing cyan reactor ring, brushed titanium circular pedestal, electric sparks and circuit traces, Unreal Engine 5 render, no text, no product`,
      },
    ],
  },
  'minimalist luxury brand poster': {
    id: 'minimalist luxury brand poster',
    label: '✨ Minimalist Luxury',
    desc: 'Refined boutique elegance',
    themeName: 'Minimalist Luxury',
    primaryColor: '#d4af37',
    secondaryColor: '#f5e7a9',
    accentGlow: 'rgba(212, 175, 55, 0.35)',
    accentBorder: 'rgba(212, 175, 55, 0.55)',
    designs: [
      {
        id: 'atelier-disc',
        name: 'Atelier Boutique',
        desc: 'Curated circular satin gold pedestal and soft diffused aura',
        primaryColor: '#d4af37',
        secondaryColor: '#f5e7a9',
        accentGlow: 'rgba(212, 175, 55, 0.35)',
        accentBorder: 'rgba(212, 175, 55, 0.55)',
        baseGrad: 'radial-gradient(ellipse at 50% 35%, #1d1711 0%, #110e0a 50%, #080705 100%)',
        spotlight: 'radial-gradient(circle at 50% 45%, rgba(212, 175, 55, 0.35) 0%, rgba(212, 175, 55, 0.08) 50%, transparent 75%)',
        pedestalBg: 'radial-gradient(circle at 45% 40%, #ffffff 0%, #fbf9f5 55%, #f2ece0 100%)',
        pedestalBorder: 'rgba(212, 175, 55, 0.6)',
        buildPrompt: (cat, promo) =>
          `Ultra-minimalist architectural luxury editorial set for ${cat}${promo}, warm travertine stone, soft muted gold and beige daylight, fine art shadow play, high-fashion aesthetic, no text, no product`,
      },
      {
        id: 'travertine-pillar',
        name: 'Travertine Sunbeam',
        desc: 'Warm Mediterranean morning sunlight across stone',
        primaryColor: '#e5c07b',
        secondaryColor: '#faf3e0',
        accentGlow: 'rgba(229, 192, 123, 0.4)',
        accentBorder: 'rgba(229, 192, 123, 0.6)',
        baseGrad: 'linear-gradient(135deg, #1c150e 0%, #120e09 45%, #080604 100%)',
        spotlight: 'radial-gradient(ellipse at 45% 40%, rgba(212, 175, 55, 0.38) 0%, rgba(245, 231, 169, 0.12) 45%, transparent 70%)',
        pedestalBg: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #fdfbf7 50%, #ece5d8 100%)',
        pedestalBorder: 'rgba(229, 192, 123, 0.65)',
        buildPrompt: (cat, promo) =>
          `High-fashion boutique travertine plinth for ${cat}${promo}, warm Mediterranean morning sunlight slicing across textured stone, delicate shadow silhouettes, Paris atelier luxury, no text, no product`,
      },
      {
        id: 'velvet-arch',
        name: 'Velvet Arch Halo',
        desc: 'Crushed velvet backdrop with golden arch halo',
        primaryColor: '#dfb75c',
        secondaryColor: '#f7ebba',
        accentGlow: 'rgba(223, 183, 92, 0.42)',
        accentBorder: 'rgba(223, 183, 92, 0.6)',
        baseGrad: 'radial-gradient(circle at 50% 30%, #211910 0%, #130f0a 50%, #070503 100%)',
        spotlight: 'radial-gradient(circle at 50% 48%, rgba(245, 231, 169, 0.45) 0%, rgba(212, 175, 55, 0.18) 50%, transparent 75%)',
        pedestalBg: 'radial-gradient(circle at 50% 40%, #ffffff 0%, #fcfaf6 55%, #eae3d2 100%)',
        pedestalBorder: 'rgba(223, 183, 92, 0.65)',
        buildPrompt: (cat, promo) =>
          `Bespoke luxury jewelry atelier showcase for ${cat}${promo}, golden arch halo, dark crushed velvet backdrop, soft champagne glow, fine gold dust particles, museum collection staging, no text, no product`,
      },
      {
        id: 'haute-carrara',
        name: 'Carrara Marble',
        desc: 'Carrara marble disc with fine metallic pin-stripe frame',
        primaryColor: '#c5a059',
        secondaryColor: '#e9d7b4',
        accentGlow: 'rgba(197, 160, 89, 0.35)',
        accentBorder: 'rgba(197, 160, 89, 0.55)',
        baseGrad: 'radial-gradient(ellipse at 50% 40%, #19140f 0%, #0f0c08 55%, #050403 100%)',
        spotlight: 'radial-gradient(circle at 50% 50%, rgba(212, 175, 55, 0.3) 0%, transparent 65%)',
        pedestalBg: 'radial-gradient(circle at 45% 45%, #ffffff 0%, #f9f7f2 60%, #e8e0ce 100%)',
        pedestalBorder: 'rgba(197, 160, 89, 0.6)',
        buildPrompt: (cat, promo) =>
          `Vogue editorial minimalism luxury staging for ${cat}${promo}, Italian Carrara marble pedestal, fine gold leaf rim reflection, soft studio diffused spotlight, timeless elegance, no text, no product`,
      },
    ],
  },
  '3D hyperrealistic product render': {
    id: '3D hyperrealistic product render',
    label: '🎨 3D Hyperrealistic',
    desc: 'CGI realistic finish',
    themeName: '3D Hyperrealistic',
    primaryColor: '#8b5cf6',
    secondaryColor: '#a78bfa',
    accentGlow: 'rgba(139, 92, 246, 0.4)',
    accentBorder: 'rgba(139, 92, 246, 0.55)',
    designs: [
      {
        id: 'octane-glass',
        name: 'Octane Glass Stage',
        desc: 'Frosted acrylic pedestal with iridescent ambient reflections',
        primaryColor: '#8b5cf6',
        secondaryColor: '#a78bfa',
        accentGlow: 'rgba(139, 92, 246, 0.4)',
        accentBorder: 'rgba(139, 92, 246, 0.55)',
        baseGrad: 'radial-gradient(ellipse at 50% 30%, #15102a 0%, #0a0718 50%, #04030b 100%)',
        spotlight: 'radial-gradient(circle at 50% 45%, rgba(139, 92, 246, 0.38) 0%, rgba(59, 130, 246, 0.2) 45%, transparent 70%)',
        pedestalBg: 'radial-gradient(circle at 45% 40%, #ffffff 0%, #f5f3ff 50%, #ddd6fe 85%, #6d28d9 100%)',
        pedestalBorder: 'rgba(139, 92, 246, 0.6)',
        buildPrompt: (cat, promo) =>
          `Hyperrealistic 3D CGI octane render stage for ${cat}${promo}, chrome and frosted glass geometric pedestals, iridescent ambient reflections, Unreal Engine 5 raytraced aesthetic, no text, no product`,
      },
      {
        id: 'chrome-orbit',
        name: 'Chrome Orbit & Prism',
        desc: 'Polished chrome orbit rings and prismatic refractions',
        primaryColor: '#a855f7',
        secondaryColor: '#38bdf8',
        accentGlow: 'rgba(168, 85, 247, 0.45)',
        accentBorder: 'rgba(168, 85, 247, 0.6)',
        baseGrad: 'radial-gradient(circle at 45% 35%, #180d33 0%, #0b061c 50%, #030209 100%)',
        spotlight: 'radial-gradient(circle at 40% 40%, rgba(139, 92, 246, 0.45) 0%, transparent 60%), radial-gradient(circle at 65% 55%, rgba(56, 189, 248, 0.38) 0%, transparent 65%)',
        pedestalBg: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #f0f9ff 45%, #bae6fd 85%, #0369a1 100%)',
        pedestalBorder: 'rgba(168, 85, 247, 0.65)',
        buildPrompt: (cat, promo) =>
          `Futuristic 3D chromatic aberration stage for ${cat}${promo}, floating polished chrome metallic rings, iridescent glass prism refractions, dark twilight void, 8k octane render, no text, no product`,
      },
      {
        id: 'dark-monolith',
        name: 'Floating Monolith',
        desc: 'Dark obsidian bevels with dual-tone violet-blue rim',
        primaryColor: '#7c3aed',
        secondaryColor: '#ec4899',
        accentGlow: 'rgba(124, 58, 237, 0.4)',
        accentBorder: 'rgba(124, 58, 237, 0.55)',
        baseGrad: 'linear-gradient(180deg, #16102e 0%, #0d091e 50%, #05030d 100%)',
        spotlight: 'radial-gradient(ellipse at 50% 50%, rgba(139, 92, 246, 0.35) 0%, rgba(236, 72, 153, 0.18) 50%, transparent 70%)',
        pedestalBg: 'radial-gradient(circle at 50% 40%, #ffffff 0%, #faf5ff 55%, #e9d5ff 90%, #581c87 100%)',
        pedestalBorder: 'rgba(124, 58, 237, 0.6)',
        buildPrompt: (cat, promo) =>
          `Brutalist 3D CGI floating monolith platform for ${cat}${promo}, dark obsidian bevels, dual-tone violet and cyan rim light, specular reflections, product visualization CGI, no text, no product`,
      },
      {
        id: 'cyber-pod',
        name: 'Iridescent Capsule',
        desc: 'Holographic capsule plinth with softbox fill',
        primaryColor: '#6366f1',
        secondaryColor: '#38bdf8',
        accentGlow: 'rgba(99, 102, 241, 0.45)',
        accentBorder: 'rgba(99, 102, 241, 0.6)',
        baseGrad: 'radial-gradient(circle at 50% 50%, #12183b 0%, #080c21 50%, #02040d 100%)',
        spotlight: 'radial-gradient(circle at 50% 45%, rgba(56, 189, 248, 0.45) 0%, rgba(139, 92, 246, 0.28) 50%, transparent 75%)',
        pedestalBg: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #eff6ff 50%, #bfdbfe 85%, #1d4ed8 100%)',
        pedestalBorder: 'rgba(99, 102, 241, 0.65)',
        buildPrompt: (cat, promo) =>
          `Ultra-modern 3D product showcase for ${cat}${promo}, luminous floating holographic capsule plinth, iridescent pearl finish, studio softbox ambient fill, Unreal Engine 5 render, no text, no product`,
      },
    ],
  },
  'vibrant pop retail poster': {
    id: 'vibrant pop retail poster',
    label: '💥 Vibrant Pop Art',
    desc: 'Punchy retro colors',
    themeName: 'Vibrant Pop Art',
    primaryColor: '#f43f5e',
    secondaryColor: '#fbbf24',
    accentGlow: 'rgba(244, 63, 94, 0.45)',
    accentBorder: 'rgba(244, 63, 94, 0.6)',
    designs: [
      {
        id: 'memphis-burst',
        name: 'Memphis Burst',
        desc: 'Geometric confetti and punchy color blocking',
        primaryColor: '#f43f5e',
        secondaryColor: '#fbbf24',
        accentGlow: 'rgba(244, 63, 94, 0.45)',
        accentBorder: 'rgba(244, 63, 94, 0.6)',
        baseGrad: 'radial-gradient(ellipse at 50% 30%, #2b0a24 0%, #160416 50%, #09010a 100%)',
        spotlight: 'radial-gradient(circle at 35% 35%, rgba(244, 63, 94, 0.42) 0%, transparent 60%), radial-gradient(circle at 70% 60%, rgba(245, 158, 11, 0.35) 0%, transparent 65%)',
        pedestalBg: 'radial-gradient(circle at 45% 40%, #ffffff 0%, #fff1f2 50%, #fecdd3 85%, #be123c 100%)',
        pedestalBorder: 'rgba(244, 63, 94, 0.7)',
        buildPrompt: (cat, promo) =>
          `Vibrant retro pop art commercial backdrop for ${cat}${promo}, bold saturated color blocking, bright yellow and coral gradients, Memphis geometric design elements, punchy retail aesthetic, no text, no product`,
      },
      {
        id: 'comic-sunburst',
        name: 'Pop Sunburst',
        desc: 'Comic radial sunburst rays with halftone dots',
        primaryColor: '#ef4444',
        secondaryColor: '#f59e0b',
        accentGlow: 'rgba(239, 68, 68, 0.5)',
        accentBorder: 'rgba(239, 68, 68, 0.65)',
        baseGrad: 'radial-gradient(circle at 50% 45%, #2a0b12 0%, #170509 50%, #080103 100%)',
        spotlight: 'radial-gradient(circle at 50% 50%, rgba(244, 63, 94, 0.48) 0%, rgba(251, 191, 36, 0.28) 55%, transparent 75%)',
        pedestalBg: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #fefce8 50%, #fef08a 85%, #a16207 100%)',
        pedestalBorder: 'rgba(239, 68, 68, 0.75)',
        buildPrompt: (cat, promo) =>
          `Comic book pop art dynamic burst for ${cat}${promo}, bold red and yellow radial sunburst rays, halftone dot textures, high-energy promotional sale staging, punchy modern retail, no text, no product`,
      },
      {
        id: 'diagonal-motion',
        name: 'Retro Diagonal Band',
        desc: 'Angled graphic candy stripes and drop shadows',
        primaryColor: '#ec4899',
        secondaryColor: '#facc15',
        accentGlow: 'rgba(236, 72, 153, 0.45)',
        accentBorder: 'rgba(236, 72, 153, 0.6)',
        baseGrad: 'linear-gradient(135deg, #260a1e 0%, #140410 50%, #060105 100%)',
        spotlight: 'radial-gradient(circle at 45% 45%, rgba(244, 63, 94, 0.38) 0%, transparent 65%)',
        pedestalBg: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #fff1f2 55%, #ffe4e6 90%, #9f1239 100%)',
        pedestalBorder: 'rgba(236, 72, 153, 0.65)',
        buildPrompt: (cat, promo) =>
          `Bold contemporary graphic pop art set for ${cat}${promo}, candy pink and lemon yellow diagonal motion stripes, hard drop shadows, punchy commercial advertising layout, no text, no product`,
      },
      {
        id: 'polka-wave',
        name: 'Dynamic Polka Dots',
        desc: 'Playful oversized polka dots and electric coral aura',
        primaryColor: '#f43f5e',
        secondaryColor: '#c084fc',
        accentGlow: 'rgba(244, 63, 94, 0.45)',
        accentBorder: 'rgba(244, 63, 94, 0.6)',
        baseGrad: 'radial-gradient(circle at 50% 40%, #1f082e 0%, #100319 50%, #05010a 100%)',
        spotlight: 'radial-gradient(circle at 40% 45%, rgba(244, 63, 94, 0.45) 0%, transparent 60%), radial-gradient(circle at 65% 55%, rgba(139, 92, 246, 0.35) 0%, transparent 65%)',
        pedestalBg: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #faf5ff 50%, #f3e8ff 85%, #6b21a8 100%)',
        pedestalBorder: 'rgba(244, 63, 94, 0.7)',
        buildPrompt: (cat, promo) =>
          `Playful pop art retail showcase for ${cat}${promo}, oversized colorful polka dots, vibrant coral and purple color clash, floating geometric confetti, punchy trendy storefront, no text, no product`,
      },
    ],
  },
  'golden hour warm lifestyle': {
    id: 'golden hour warm lifestyle',
    label: '🌅 Golden Hour Warm',
    desc: 'Natural warm sunlight',
    themeName: 'Golden Hour Warm',
    primaryColor: '#f59e0b',
    secondaryColor: '#fbbf24',
    accentGlow: 'rgba(245, 158, 11, 0.4)',
    accentBorder: 'rgba(245, 158, 11, 0.55)',
    designs: [
      {
        id: 'sunset-sunbeam',
        name: 'Sunset Sunbeam',
        desc: 'Diagonal warm afternoon sunbeam with terracotta pedestal',
        primaryColor: '#f59e0b',
        secondaryColor: '#fbbf24',
        accentGlow: 'rgba(245, 158, 11, 0.4)',
        accentBorder: 'rgba(245, 158, 11, 0.55)',
        baseGrad: 'radial-gradient(ellipse at 50% 35%, #261306 0%, #150a02 50%, #0a0401 100%)',
        spotlight: 'radial-gradient(circle at 55% 40%, rgba(245, 158, 11, 0.42) 0%, rgba(217, 119, 6, 0.18) 50%, transparent 75%)',
        pedestalBg: 'radial-gradient(circle at 45% 40%, #ffffff 0%, #fffbeb 50%, #fef3c7 85%, #b45309 100%)',
        pedestalBorder: 'rgba(245, 158, 11, 0.65)',
        buildPrompt: (cat, promo) =>
          `Cinematic golden hour warm sunlight backdrop for ${cat}${promo}, natural organic terracotta and linen, warm afternoon sunbeams, soft lens flare, premium lifestyle catalog aesthetic, no text, no product`,
      },
      {
        id: 'golden-bokeh',
        name: 'Golden Bokeh Flare',
        desc: 'Floating amber dust particles and warm halo backlight',
        primaryColor: '#fbbf24',
        secondaryColor: '#ea580c',
        accentGlow: 'rgba(251, 191, 36, 0.45)',
        accentBorder: 'rgba(251, 191, 36, 0.6)',
        baseGrad: 'radial-gradient(circle at 50% 40%, #2e1607 0%, #180b03 50%, #090401 100%)',
        spotlight: 'radial-gradient(circle at 50% 45%, rgba(251, 191, 36, 0.46) 0%, rgba(234, 88, 12, 0.22) 50%, transparent 75%)',
        pedestalBg: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #fff7ed 55%, #fed7aa 85%, #c2410c 100%)',
        pedestalBorder: 'rgba(251, 191, 36, 0.7)',
        buildPrompt: (cat, promo) =>
          `Dreamy warm sunset lighting set for ${cat}${promo}, floating golden dust bokeh particles, warm amber halo backlight, organic clay textures, luxury lifestyle magazine spread, no text, no product`,
      },
      {
        id: 'mediterranean-arch',
        name: 'Tuscan Archway',
        desc: 'Warm stucco arch silhouette in late afternoon sun',
        primaryColor: '#d97706',
        secondaryColor: '#fde68a',
        accentGlow: 'rgba(217, 119, 6, 0.4)',
        accentBorder: 'rgba(217, 119, 6, 0.55)',
        baseGrad: 'linear-gradient(135deg, #241105 0%, #140802 50%, #070301 100%)',
        spotlight: 'radial-gradient(ellipse at 45% 35%, rgba(245, 158, 11, 0.38) 0%, transparent 65%)',
        pedestalBg: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #fffbeb 55%, #fde68a 85%, #92400e 100%)',
        pedestalBorder: 'rgba(217, 119, 6, 0.6)',
        buildPrompt: (cat, promo) =>
          `Tuscan sunset villa courtyard for ${cat}${promo}, warm stucco arch silhouette, late afternoon golden sun casting warm glow, natural terracotta plinth, organic lifestyle luxury, no text, no product`,
      },
      {
        id: 'dusk-radiance',
        name: 'Dusk Amber Horizon',
        desc: 'Deep twilight transition from warm amber to rose dusk',
        primaryColor: '#ea580c',
        secondaryColor: '#f43f5e',
        accentGlow: 'rgba(234, 88, 12, 0.45)',
        accentBorder: 'rgba(234, 88, 12, 0.6)',
        baseGrad: 'radial-gradient(ellipse at 50% 50%, #290f0d 0%, #170706 50%, #080202 100%)',
        spotlight: 'radial-gradient(circle at 50% 40%, rgba(245, 158, 11, 0.38) 0%, rgba(244, 63, 94, 0.22) 55%, transparent 75%)',
        pedestalBg: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #fff1f2 50%, #fecdd3 85%, #e11d48 100%)',
        pedestalBorder: 'rgba(234, 88, 12, 0.65)',
        buildPrompt: (cat, promo) =>
          `Deep twilight golden hour transition for ${cat}${promo}, gradient from warm amber to rose dusk, soft atmospheric mist, polished warm stone pedestal, dramatic sunset glow, no text, no product`,
      },
    ],
  },
};

export const VISUAL_STYLES = Object.values(ART_STYLE_CONFIGS).map(cfg => ({
  id: cfg.id,
  label: cfg.label,
  desc: cfg.desc,
  designs: cfg.designs,
}));

export const stylesList = VISUAL_STYLES;

/**
 * Get the full configuration for an art style.
 */
export function getArtStyleConfig(imageStyle) {
  return ART_STYLE_CONFIGS[imageStyle] || ART_STYLE_CONFIGS['commercial studio product photography'];
}

/**
 * Get a specific design variation configuration for an art style.
 */
export function getDesignVariation(imageStyle, designIndex = 0) {
  const config = getArtStyleConfig(imageStyle);
  const designs = config.designs || [];
  const idx = Math.max(0, Math.min(Number(designIndex) || 0, designs.length - 1));
  return designs[idx] || designs[0] || {
    primaryColor: config.primaryColor,
    secondaryColor: config.secondaryColor,
    accentGlow: config.accentGlow,
    accentBorder: config.accentBorder,
    baseGrad: config.baseGrad,
    spotlight: config.spotlight,
  };
}

// ─── AI Image Prompt Builder ───────────────────────────────────────────────────

/**
 * Build the prompt for the AI image generator.
 * Tailored strictly to each art style and design variation without text.
 */
export function buildAIVisualPrompt(productName, category, imageStyle, campaignType, layoutStyle, designIndex = 0) {
  const cat = category ? category.toLowerCase().trim().slice(0, 24) : 'retail product';
  const promo = campaignType && campaignType !== 'GENERAL' ? ` ${campaignType.toLowerCase()}` : '';
  const design = getDesignVariation(imageStyle, designIndex);
  const prompt = design.buildPrompt ? design.buildPrompt(cat, promo) : `Commercial studio backdrop for ${cat}${promo}, 8k, modern retail lighting`;

  return prompt.length > 245 ? prompt.slice(0, 245).trim() : prompt;
}
