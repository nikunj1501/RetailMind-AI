import React, { forwardRef, useState, useEffect, useMemo } from 'react';
import {
  formatPrice,
  calculateDiscountedPrice,
  calculateFlatDiscountPrice,
  ART_STYLE_CONFIGS,
  getArtStyleConfig,
  getDesignVariation,
} from '../utils/advertisementUtils';
import {
  renderDualSpotlight,
  renderSideBySideCombo,
  renderPremiumFestivalBundle,
  renderSplitEditorial,
  renderProductComboSpotlight,
} from './DualProductLayouts';

/**
 * Category-aware color palettes and styling tokens
 */
const ACCENT_COLORS = {
  electronics:     { primary: '#3b82f6', secondary: '#60a5fa', glow: 'rgba(59, 130, 246, 0.35)', badgeBg: '#1e3a8a', darkGlow: 'rgba(59, 130, 246, 0.15)' },
  headphones:      { primary: '#8b5cf6', secondary: '#a78bfa', glow: 'rgba(139, 92, 246, 0.35)', badgeBg: '#3b0764', darkGlow: 'rgba(139, 92, 246, 0.15)' },
  audio:           { primary: '#8b5cf6', secondary: '#a78bfa', glow: 'rgba(139, 92, 246, 0.35)', badgeBg: '#3b0764', darkGlow: 'rgba(139, 92, 246, 0.15)' },
  watches:         { primary: '#f59e0b', secondary: '#fbbf24', glow: 'rgba(245, 158, 11, 0.35)', badgeBg: '#451a03', darkGlow: 'rgba(245, 158, 11, 0.15)' },
  wearables:       { primary: '#06b6d4', secondary: '#22d3ee', glow: 'rgba(6, 182, 212, 0.35)', badgeBg: '#083344', darkGlow: 'rgba(6, 182, 212, 0.15)' },
  shoes:           { primary: '#ef4444', secondary: '#f87171', glow: 'rgba(239, 68, 68, 0.35)', badgeBg: '#450a0a', darkGlow: 'rgba(239, 68, 68, 0.15)' },
  footwear:        { primary: '#ef4444', secondary: '#f87171', glow: 'rgba(239, 68, 68, 0.35)', badgeBg: '#450a0a', darkGlow: 'rgba(239, 68, 68, 0.15)' },
  fashion:         { primary: '#ec4899', secondary: '#f472b6', glow: 'rgba(236, 72, 153, 0.35)', badgeBg: '#500724', darkGlow: 'rgba(236, 72, 153, 0.15)' },
  clothing:        { primary: '#ec4899', secondary: '#f472b6', glow: 'rgba(236, 72, 153, 0.35)', badgeBg: '#500724', darkGlow: 'rgba(236, 72, 153, 0.15)' },
  cosmetics:       { primary: '#f43f5e', secondary: '#fb7185', glow: 'rgba(244, 63, 94, 0.35)', badgeBg: '#4c0519', darkGlow: 'rgba(244, 63, 94, 0.15)' },
  beauty:          { primary: '#f43f5e', secondary: '#fb7185', glow: 'rgba(244, 63, 94, 0.35)', badgeBg: '#4c0519', darkGlow: 'rgba(244, 63, 94, 0.15)' },
  smartphones:     { primary: '#06b6d4', secondary: '#22d3ee', glow: 'rgba(6, 182, 212, 0.35)', badgeBg: '#083344', darkGlow: 'rgba(6, 182, 212, 0.15)' },
  laptops:         { primary: '#10b981', secondary: '#34d399', glow: 'rgba(16, 185, 129, 0.35)', badgeBg: '#022c22', darkGlow: 'rgba(16, 185, 129, 0.15)' },
  computers:       { primary: '#10b981', secondary: '#34d399', glow: 'rgba(16, 185, 129, 0.35)', badgeBg: '#022c22', darkGlow: 'rgba(16, 185, 129, 0.15)' },
  furniture:       { primary: '#d97706', secondary: '#fbbf24', glow: 'rgba(217, 119, 6, 0.35)', badgeBg: '#451a03', darkGlow: 'rgba(217, 119, 6, 0.15)' },
  'home appliance': { primary: '#14b8a6', secondary: '#2dd4bf', glow: 'rgba(20, 184, 166, 0.35)', badgeBg: '#042f2e', darkGlow: 'rgba(20, 184, 166, 0.15)' },
  gaming:          { primary: '#a855f7', secondary: '#c084fc', glow: 'rgba(168, 85, 247, 0.35)', badgeBg: '#3b0764', darkGlow: 'rgba(168, 85, 247, 0.15)' },
  grocery:         { primary: '#84cc16', secondary: '#a3e635', glow: 'rgba(132, 204, 22, 0.35)', badgeBg: '#1a2e05', darkGlow: 'rgba(132, 204, 22, 0.15)' },
};

function getCategoryAccent(category) {
  if (!category) return { primary: '#f59e0b', secondary: '#fbbf24', glow: 'rgba(245, 158, 11, 0.35)', badgeBg: '#451a03', darkGlow: 'rgba(245, 158, 11, 0.15)' };
  const lower = category.toLowerCase().trim();
  for (const [key, colors] of Object.entries(ACCENT_COLORS)) {
    if (lower.includes(key) || key.includes(lower)) return colors;
  }
  return { primary: '#6366f1', secondary: '#818cf8', glow: 'rgba(99, 102, 241, 0.35)', badgeBg: '#1e1b4b', darkGlow: 'rgba(99, 102, 241, 0.15)' };
}

/**
 * High-Converting Stylized Product Placeholder
 * Rendered when dbImageUrl is missing or fails to load.
 */
function ProductPlaceholder({ category, productName, accent, size = 300, isLuxury = false }) {
  const cat = (category || '').toLowerCase();

  const renderIcon = () => {
    if (cat.includes('phone') || cat.includes('mobile')) {
      return (
        <svg width="48%" height="48%" viewBox="0 0 24 24" fill="none" stroke={accent.primary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="6" y="2" width="12" height="20" rx="2.5" />
          <line x1="11" y1="18" x2="13" y2="18" />
        </svg>
      );
    }
    if (cat.includes('headphone') || cat.includes('audio') || cat.includes('sound')) {
      return (
        <svg width="48%" height="48%" viewBox="0 0 24 24" fill="none" stroke={accent.primary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
        </svg>
      );
    }
    if (cat.includes('watch') || cat.includes('wearable')) {
      return (
        <svg width="48%" height="48%" viewBox="0 0 24 24" fill="none" stroke={accent.primary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="7" />
          <polyline points="12 9 12 12 14 13.5" />
          <path d="M16.5 17.5l-.5 4a2 2 0 0 1-2 1.5H10a2 2 0 0 1-2-1.5l-.5-4m0-11l.5-4A2 2 0 0 1 10 1h4a2 2 0 0 1 2 1.5l.5 4" />
        </svg>
      );
    }
    if (cat.includes('shoe') || cat.includes('footwear') || cat.includes('sneaker')) {
      return (
        <svg width="48%" height="48%" viewBox="0 0 24 24" fill="none" stroke={accent.primary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 16h17l-.5-3.5a5 5 0 0 0-4-4.5l-4-1a6 6 0 0 0-4 1.5L3.5 13v3z" />
          <path d="M3.5 16v2a1 1 0 0 0 1 1h15a1 1 0 0 0 1-1v-2" />
        </svg>
      );
    }
    if (cat.includes('fashion') || cat.includes('cloth') || cat.includes('apparel')) {
      return (
        <svg width="48%" height="48%" viewBox="0 0 24 24" fill="none" stroke={accent.primary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 3h5v5" />
          <path d="M8 3H3v5" />
          <path d="M12 22v-8" />
          <path d="M9 7l3-4 3 4 5 2-2 11H6L4 9l5-2z" />
        </svg>
      );
    }
    if (cat.includes('cosmetic') || cat.includes('beauty')) {
      return (
        <svg width="48%" height="48%" viewBox="0 0 24 24" fill="none" stroke={accent.primary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 3h6v4H9z" />
          <path d="M6 7h12v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7z" />
          <circle cx="12" cy="14" r="2.5" />
        </svg>
      );
    }
    if (cat.includes('laptop') || cat.includes('computer')) {
      return (
        <svg width="48%" height="48%" viewBox="0 0 24 24" fill="none" stroke={accent.primary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <line x1="2" y1="20" x2="22" y2="20" />
        </svg>
      );
    }
    // Default luxury/star crest
    return (
      <svg width="48%" height="48%" viewBox="0 0 24 24" fill="none" stroke={accent.primary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    );
  };

  return (
    <div style={{
      width: `${size}px`,
      height: `${size}px`,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      borderRadius: isLuxury ? '50%' : '24px',
      background: isLuxury
        ? 'radial-gradient(circle, rgba(212,175,55,0.12) 0%, rgba(20,20,25,0.8) 70%)'
        : 'radial-gradient(circle, rgba(255,255,255,0.06) 0%, rgba(15,23,42,0.85) 100%)',
      border: isLuxury
        ? '2px solid rgba(212, 175, 55, 0.4)'
        : `2px solid ${accent.primary}40`,
      boxShadow: `0 20px 50px rgba(0,0,0,0.6), inset 0 0 30px ${accent.darkGlow}`,
      padding: '24px',
      boxSizing: 'border-box',
    }}>
      {/* Concentric subtle rings */}
      <div style={{
        position: 'absolute',
        width: '80%',
        height: '80%',
        borderRadius: '50%',
        border: `1px dashed ${accent.primary}30`,
        pointerEvents: 'none',
      }} />

      {/* Stylized Category Icon */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '60%',
        height: '60%',
        filter: `drop-shadow(0 0 18px ${accent.glow})`,
      }}>
        {renderIcon()}
      </div>

      {/* Label */}
      <div style={{
        marginTop: '8px',
        textAlign: 'center',
        zIndex: 2,
      }}>
        <div style={{
          fontSize: size > 400 ? '16px' : '13px',
          fontWeight: 800,
          letterSpacing: '2.5px',
          textTransform: 'uppercase',
          color: isLuxury ? '#e5c07b' : accent.primary,
        }}>
          {category || 'PREMIUM'}
        </div>
        <div style={{
          fontSize: size > 400 ? '14px' : '11px',
          fontWeight: 600,
          color: 'rgba(255,255,255,0.65)',
          letterSpacing: '1px',
          marginTop: '2px',
          maxWidth: `${size * 0.75}px`,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {productName || 'Featured Product'}
        </div>
      </div>
    </div>
  );
}

/**
 * Zero-Buffering Procedural Studio Backdrop
 * Dynamically reacts to both Layout AND selected Visual Art Style & Design Variation.
 * Guaranteed to render instantly before/while/if AI visual loads.
 */
function ProceduralBackdrop({ layout, aspect, accent, dim, imageStyle, designVariation = 0, styleConfig }) {
  const isLandscape = aspect === 'landscape';
  const isStory = aspect === 'story';

  const design = styleConfig || getDesignVariation(imageStyle, designVariation);
  const baseGrad = design?.baseGrad || 'radial-gradient(ellipse at 50% 30%, #161b2c 0%, #0c0f1a 50%, #05070d 100%)';
  const styleSpotlight = design?.spotlight || '';
  const primaryAcc = design?.primaryColor || accent.primary;
  const secondaryAcc = design?.secondaryColor || accent.secondary;
  const glowAcc = design?.accentGlow || 'rgba(59, 130, 246, 0.35)';

  // Layout-tuned dynamic lighting coordinates using the art style's colors
  let spotlightStyle = {};
  if (layout === 'hero-center') {
    spotlightStyle = {
      background: `radial-gradient(circle at 50% ${isStory ? '48%' : '52%'}, ${primaryAcc}45 0%, ${primaryAcc}10 45%, transparent 70%),
                   radial-gradient(ellipse at 50% 88%, ${secondaryAcc}30 0%, transparent 60%)`,
    };
  } else if (layout === 'modern-split') {
    spotlightStyle = {
      background: isLandscape
        ? `radial-gradient(circle at 75% 50%, ${primaryAcc}45 0%, ${primaryAcc}08 50%, transparent 75%)`
        : isStory
        ? `radial-gradient(circle at 50% 35%, ${primaryAcc}45 0%, transparent 65%)`
        : `radial-gradient(circle at 72% 50%, ${primaryAcc}45 0%, transparent 65%)`,
    };
  } else if (layout === 'minimal-luxury') {
    spotlightStyle = {
      background: `radial-gradient(circle at 50% 50%, ${primaryAcc}30 0%, ${primaryAcc}08 45%, transparent 70%),
                   radial-gradient(ellipse at 50% 90%, ${secondaryAcc}20 0%, transparent 55%)`,
    };
  } else if (layout === 'bold-promo') {
    spotlightStyle = {
      background: `radial-gradient(circle at 30% 25%, ${primaryAcc}40 0%, transparent 50%),
                   radial-gradient(circle at 75% 65%, ${secondaryAcc}35 0%, transparent 55%),
                   radial-gradient(circle at 50% 50%, rgba(255,255,255,0.08) 0%, transparent 60%)`,
    };
  } else if (layout === 'cyber-glass') {
    spotlightStyle = {
      background: `radial-gradient(circle at 50% 45%, ${primaryAcc}40 0%, transparent 65%),
                   radial-gradient(circle at 85% 20%, ${secondaryAcc}30 0%, transparent 50%),
                   radial-gradient(circle at 20% 80%, ${primaryAcc}25 0%, transparent 55%)`,
    };
  }

  // Detect which artistic style family is active
  const isCyber = imageStyle?.includes('cyberpunk') || layout === 'cyber-glass';
  const isPop = imageStyle?.includes('pop');
  const is3D = imageStyle?.includes('3D') || imageStyle?.includes('hyperrealistic');
  const isGolden = imageStyle?.includes('golden');
  const isLuxury = imageStyle?.includes('luxury') || layout === 'minimal-luxury';

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      width: `${dim.width}px`,
      height: `${dim.height}px`,
      background: baseGrad,
      zIndex: 1,
      overflow: 'hidden',
      pointerEvents: 'none',
      transition: 'background 0.5s ease',
    }}>
      {/* Visual Art Style Ambient Glow */}
      {styleSpotlight && (
        <div style={{
          position: 'absolute',
          inset: 0,
          background: styleSpotlight,
          transition: 'all 0.5s ease',
        }} />
      )}

      {/* Studio Radial Spotlight Layer */}
      <div style={{
        position: 'absolute',
        inset: 0,
        ...spotlightStyle,
      }} />

      {/* ─── PROCEDURAL ART STYLE ELEMENTS ─── */}

      {/* 1. Cyberpunk: Neon grid, glowing laser lines & perspective horizon */}
      {isCyber && (
        <>
          <div style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `radial-gradient(${primaryAcc}30 1.2px, transparent 1.2px)`,
            backgroundSize: '32px 32px',
            opacity: 0.85,
          }} />
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '35%',
            background: `linear-gradient(180deg, transparent 0%, ${primaryAcc}15 100%)`,
            borderTop: `1px solid ${primaryAcc}40`,
          }} />
          {/* Laser horizontal beam */}
          <div style={{
            position: 'absolute',
            top: '38%',
            left: '10%',
            right: '10%',
            height: '2px',
            background: `linear-gradient(90deg, transparent 0%, ${primaryAcc} 50%, transparent 100%)`,
            boxShadow: `0 0 16px ${primaryAcc}`,
            opacity: 0.6,
          }} />
        </>
      )}

      {/* 2. Pop Art: Memphis geometric motifs, pop dots, and sunburst angles */}
      {isPop && (
        <>
          <div style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `radial-gradient(${primaryAcc}22 2px, transparent 2px)`,
            backgroundSize: '24px 24px',
            opacity: 0.7,
          }} />
          {/* Memphis angled graphic bar */}
          <div style={{
            position: 'absolute',
            top: '-10%',
            right: '-10%',
            width: '45%',
            height: '140%',
            background: `linear-gradient(135deg, ${secondaryAcc}12 0%, transparent 70%)`,
            transform: 'rotate(-20deg)',
          }} />
          {/* Dynamic pop corner circles */}
          <div style={{
            position: 'absolute',
            bottom: '12%',
            left: '8%',
            width: '120px',
            height: '120px',
            borderRadius: '50%',
            border: `3px dashed ${primaryAcc}40`,
          }} />
        </>
      )}

      {/* 3. 3D Hyperrealistic: Octane geometric rings, specular chromatic flare */}
      {is3D && (
        <>
          <div style={{
            position: 'absolute',
            top: '25%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: isStory ? '580px' : '440px',
            height: isStory ? '580px' : '440px',
            borderRadius: '50%',
            border: `1.5px solid ${primaryAcc}35`,
            boxShadow: `0 0 60px ${glowAcc}`,
          }} />
          <div style={{
            position: 'absolute',
            top: '25%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: isStory ? '720px' : '560px',
            height: isStory ? '720px' : '560px',
            borderRadius: '50%',
            border: `1px dashed ${secondaryAcc}25`,
          }} />
        </>
      )}

      {/* 4. Golden Hour Warm: Organic warm sunbeam ray & ambient bokeh */}
      {isGolden && (
        <>
          {/* Diagonal sunbeam light beam */}
          <div style={{
            position: 'absolute',
            top: '-20%',
            left: '-10%',
            width: '140%',
            height: '80%',
            background: `radial-gradient(ellipse at 30% 20%, rgba(251, 191, 36, 0.28) 0%, rgba(245, 158, 11, 0.1) 40%, transparent 70%)`,
            transform: 'rotate(-15deg)',
          }} />
          {/* Warm dust bokeh orbs */}
          <div style={{
            position: 'absolute',
            top: '20%',
            right: '25%',
            width: '180px',
            height: '180px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(251,191,36,0.2) 0%, transparent 70%)',
            filter: 'blur(30px)',
          }} />
        </>
      )}

      {/* 5. Minimalist Luxury: Soft travertine marble gradient & subtle fine borders */}
      {isLuxury && (
        <>
          <div style={{
            position: 'absolute',
            inset: '32px',
            border: `1px solid ${primaryAcc}20`,
            pointerEvents: 'none',
          }} />
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: isStory ? '560px' : '420px',
            height: isStory ? '560px' : '420px',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${primaryAcc}18 0%, transparent 70%)`,
            filter: 'blur(40px)',
          }} />
        </>
      )}

      {/* Atmospheric Vignette Layer */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: 'radial-gradient(circle at 50% 50%, transparent 50%, rgba(0,0,0,0.65) 100%)',
      }} />
    </div>
  );
}

/**
 * Common Product Frame Renderer
 * Guaranteed to display product images in ALL layouts with CORS recovery and contrast backings.
 */
function ProductImageCard({
  dbImageUrl,
  productName,
  category,
  accent,
  width,
  height,
  isLuxury = false,
  isCyber = false,
  isSpecular = false,
  styleConfig,
  onError,
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [useCors, setUseCors] = useState(true);

  // Normalize image URL to handle relative, uploads, or absolute paths
  const normalizedUrl = useMemo(() => {
    if (!dbImageUrl || typeof dbImageUrl !== 'string') return null;
    const trimmed = dbImageUrl.trim();
    if (!trimmed) return null;
    if (
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('data:') ||
      trimmed.startsWith('blob:') ||
      trimmed.startsWith('/')
    ) {
      return trimmed;
    }
    return '/' + trimmed;
  }, [dbImageUrl]);

  useEffect(() => {
    setImgFailed(false);
    setUseCors(true);
  }, [normalizedUrl]);

  const handleErr = (e) => {
    if (useCors) {
      // Retry without CORS restriction in case external host or proxy blocks CORS
      setUseCors(false);
    } else {
      setImgFailed(true);
      if (onError) onError(e);
    }
  };

  if (!normalizedUrl || imgFailed) {
    return (
      <ProductPlaceholder
        category={category}
        productName={productName}
        accent={accent}
        size={Math.min(width, height)}
        isLuxury={isLuxury}
      />
    );
  }

  // Specular frame styling (modern-split)
  if (isSpecular) {
    return (
      <div style={{
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: '32px',
        background: 'linear-gradient(145deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.06) 100%)',
        border: '2px solid rgba(255,255,255,0.28)',
        boxShadow: `0 30px 80px rgba(0,0,0,0.7), 0 0 50px ${accent.glow}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        boxSizing: 'border-box',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Specular glass highlight reflection */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '40%',
          background: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, transparent 100%)',
          pointerEvents: 'none',
        }} />
        {/* Clean contrast surface inside card so any product photo pops cleanly */}
        <div style={{
          width: '100%',
          height: '100%',
          borderRadius: '20px',
          background: 'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(242,246,250,0.94) 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          boxSizing: 'border-box',
          boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.06)',
        }}>
          <img
            src={normalizedUrl}
            alt={productName}
            onError={handleErr}
            {...(useCors ? { crossOrigin: 'anonymous' } : {})}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              width: 'auto',
              height: 'auto',
              objectFit: 'contain',
              mixBlendMode: 'multiply',
              filter: 'drop-shadow(0 10px 24px rgba(0,0,0,0.22))',
            }}
          />
        </div>
      </div>
    );
  }

  // Luxury frameless floating product (minimal-luxury)
  if (isLuxury) {
    const primaryCol = styleConfig?.primaryColor || '#d4af37';
    const glowCol = styleConfig?.accentGlow || 'rgba(212,175,55,0.25)';
    const pedestalBg = styleConfig?.pedestalBg || 'radial-gradient(circle at 45% 40%, #ffffff 0%, #fbf9f5 55%, #f0ece3 100%)';
    const pedestalBorder = styleConfig?.pedestalBorder || `2px solid ${primaryCol}80`;

    return (
      <div style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}>
        {/* Soft natural diffused style-aware aura behind product */}
        <div style={{
          position: 'absolute',
          width: '88%',
          height: '88%',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${glowCol} 0%, transparent 70%)`,
          filter: 'blur(24px)',
          zIndex: 1,
        }} />

        {/* Refined luxury boutique pedestal disc backing */}
        <div style={{
          width: '88%',
          height: '88%',
          borderRadius: '50%',
          overflow: 'hidden', /* Ensures no rectangular product corners protrude */
          background: pedestalBg,
          border: typeof pedestalBorder === 'string' && pedestalBorder.includes('solid') ? pedestalBorder : `2px solid ${pedestalBorder}`,
          boxShadow: `0 25px 60px rgba(0,0,0,0.65), inset 0 0 25px rgba(0,0,0,0.06), 0 0 45px ${glowCol}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          boxSizing: 'border-box',
          position: 'relative',
          zIndex: 2,
        }}>
          {/* Concentric subtle luxury inner ring */}
          <div style={{
            position: 'absolute',
            inset: '8px',
            borderRadius: '50%',
            border: `1px solid ${primaryCol}35`,
            pointerEvents: 'none',
            zIndex: 3,
          }} />

          {/* Product image - centered, sized to fit comfortably inside the circle without touching the edges */}
          <img
            src={normalizedUrl}
            alt={productName}
            onError={handleErr}
            {...(useCors ? { crossOrigin: 'anonymous' } : {})}
            style={{
              maxWidth: '75%',
              maxHeight: '75%',
              width: 'auto',
              height: 'auto',
              objectFit: 'contain',
              mixBlendMode: 'multiply', /* Melts white square backgrounds seamlessly into the pedestal! */
              filter: 'drop-shadow(0 14px 28px rgba(0,0,0,0.25))',
              position: 'relative',
              zIndex: 4,
            }}
          />
        </div>
      </div>
    );
  }

  // Cyber glass container with glowing neon corner accents (cyber-glass)
  if (isCyber) {
    return (
      <div style={{
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: '24px',
        background: 'rgba(15, 23, 42, 0.85)',
        border: '1.5px solid rgba(6, 182, 212, 0.55)',
        boxShadow: '0 25px 70px rgba(0,0,0,0.8), 0 0 40px rgba(6, 182, 212, 0.3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        boxSizing: 'border-box',
        position: 'relative',
      }}>
        {/* HUD corner brackets */}
        <div style={{ position: 'absolute', top: '10px', left: '12px', color: '#06b6d4', fontSize: '18px', fontWeight: 900, fontFamily: 'monospace' }}>┌</div>
        <div style={{ position: 'absolute', top: '10px', right: '12px', color: '#06b6d4', fontSize: '18px', fontWeight: 900, fontFamily: 'monospace' }}>┐</div>
        <div style={{ position: 'absolute', bottom: '10px', left: '12px', color: '#06b6d4', fontSize: '18px', fontWeight: 900, fontFamily: 'monospace' }}>└</div>
        <div style={{ position: 'absolute', bottom: '10px', right: '12px', color: '#06b6d4', fontSize: '18px', fontWeight: 900, fontFamily: 'monospace' }}>┘</div>

        {/* High-contrast illuminated tech plinth */}
        <div style={{
          width: '100%',
          height: '100%',
          borderRadius: '16px',
          background: 'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(240,249,255,0.93) 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          boxSizing: 'border-box',
          boxShadow: 'inset 0 0 15px rgba(6, 182, 212, 0.25)',
        }}>
          <img
            src={normalizedUrl}
            alt={productName}
            onError={handleErr}
            {...(useCors ? { crossOrigin: 'anonymous' } : {})}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              width: 'auto',
              height: 'auto',
              objectFit: 'contain',
              filter: 'drop-shadow(0 12px 25px rgba(0,0,0,0.25))',
            }}
          />
        </div>
      </div>
    );
  }

  // Default clean hero card (hero-center and bold-promo)
  return (
    <div style={{
      width: `${width}px`,
      height: `${height}px`,
      borderRadius: '28px',
      background: '#ffffff',
      border: `3px solid ${accent.primary}50`,
      boxShadow: `0 24px 64px rgba(0,0,0,0.6), 0 0 50px ${accent.glow}`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      boxSizing: 'border-box',
      position: 'relative',
    }}>
      <img
        src={normalizedUrl}
        alt={productName}
        onError={handleErr}
        {...(useCors ? { crossOrigin: 'anonymous' } : {})}
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          width: 'auto',
          height: 'auto',
          objectFit: 'contain',
        }}
      />
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// LAYOUT 1: HERO-CENTER (Dramatic Stage & Central Podium)
// ════════════════════════════════════════════════════════════════════════════
function renderHeroCenter({
  aspect,
  _dim,
  productName,
  brand,
  category,
  dbImageUrl,
  originalPrice,
  discountedPrice,
  headline,
  subheadline,
  offerText,
  promotionalLabel,
  cta,
  benefits,
  storeInfo,
  accent,
}) {
  const isStory = aspect === 'story';
  const isLandscape = aspect === 'landscape';

  const productBoxSize = isStory ? 540 : isLandscape ? 480 : 360;

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      zIndex: 4,
      display: 'flex',
      flexDirection: 'column',
      padding: isStory ? '64px 56px' : isLandscape ? '56px 72px' : '48px',
      boxSizing: 'border-box',
    }}>
      {/* ─── TOP BAR ─── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{
          background: accent.primary,
          color: '#ffffff',
          padding: isStory ? '12px 32px' : '10px 24px',
          borderRadius: '8px',
          fontSize: isStory ? '20px' : '16px',
          fontWeight: 800,
          letterSpacing: '3px',
          textTransform: 'uppercase',
          boxShadow: `0 4px 20px ${accent.glow}`,
        }}>
          {promotionalLabel || 'LIMITED TIME OFFER'}
        </div>
        {brand && (
          <div style={{
            fontSize: isStory ? '20px' : '15px',
            fontWeight: 800,
            color: 'rgba(255,255,255,0.75)',
            letterSpacing: '3px',
            textTransform: 'uppercase',
          }}>
            {brand}
          </div>
        )}
      </div>

      {/* ─── LANDSCAPE HORIZONTAL SPLIT / SQUARE & STORY VERTICAL STACK ─── */}
      {isLandscape ? (
        <div style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '64px',
          minHeight: 0,
        }}>
          {/* Left Column: Headline, Info, Price & CTA */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <h1 style={{
              fontSize: '68px',
              fontWeight: 900,
              lineHeight: 1.05,
              margin: 0,
              letterSpacing: '-1px',
              textShadow: '0 4px 24px rgba(0,0,0,0.6)',
            }}>
              {headline}
            </h1>
            {subheadline && (
              <p style={{
                fontSize: '24px',
                fontWeight: 500,
                color: 'rgba(255,255,255,0.85)',
                margin: '12px 0 0 0',
              }}>
                {subheadline}
              </p>
            )}

            <h2 style={{
              fontSize: '32px',
              fontWeight: 800,
              color: 'rgba(255,255,255,0.95)',
              margin: '24px 0 0 0',
            }}>
              {productName}
            </h2>

            {/* Benefits */}
            {benefits && benefits.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '18px' }}>
                {benefits.slice(0, 3).map((b, i) => (
                  <span key={i} style={{
                    fontSize: '16px',
                    fontWeight: 600,
                    color: 'rgba(255,255,255,0.9)',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1.5px solid rgba(255,255,255,0.15)',
                    padding: '8px 18px',
                    borderRadius: '24px',
                  }}>
                    ✓ {b}
                  </span>
                ))}
              </div>
            )}

            {/* Price & CTA Row */}
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '32px', marginTop: '36px' }}>
              <div>
                {originalPrice > 0 && discountedPrice != null && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '24px', fontWeight: 600, color: 'rgba(255,255,255,0.5)', textDecoration: 'line-through' }}>
                      {formatPrice(originalPrice)}
                    </span>
                    <span style={{ fontSize: '14px', fontWeight: 800, color: accent.primary, letterSpacing: '1px' }}>
                      NOW ONLY
                    </span>
                  </div>
                )}
                <div style={{
                  fontSize: '60px',
                  fontWeight: 900,
                  lineHeight: 1,
                  color: '#ffffff',
                  textShadow: `0 4px 20px ${accent.glow}`,
                  marginTop: '6px',
                }}>
                  {formatPrice(discountedPrice ?? originalPrice)}
                </div>
              </div>

              <div style={{
                background: accent.primary,
                color: '#ffffff',
                padding: '20px 48px',
                borderRadius: '14px',
                fontSize: '24px',
                fontWeight: 800,
                letterSpacing: '2px',
                boxShadow: `0 10px 32px ${accent.glow}`,
                textAlign: 'center',
              }}>
                {cta}
              </div>
            </div>
          </div>

          {/* Right Column: Podium Stage with Hero Product & Circular Stamp */}
          <div style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            {/* Circular Offer Stamp Badge */}
            {offerText && (
              <div style={{
                position: 'absolute',
                top: '-20px',
                right: '-20px',
                width: '130px',
                height: '130px',
                borderRadius: '50%',
                background: `linear-gradient(135deg, ${accent.primary}, ${accent.secondary})`,
                border: '3px dashed #ffffff',
                boxShadow: `0 12px 30px rgba(0,0,0,0.6), 0 0 25px ${accent.glow}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                transform: 'rotate(-10deg)',
                zIndex: 10,
                textAlign: 'center',
                padding: '8px',
                boxSizing: 'border-box',
              }}>
                <span style={{ fontSize: '13px', fontWeight: 900, letterSpacing: '1px', textTransform: 'uppercase' }}>SPECIAL</span>
                <span style={{ fontSize: '24px', fontWeight: 900, lineHeight: 1.1 }}>{offerText}</span>
              </div>
            )}

            {/* Product Card */}
            <ProductImageCard
              dbImageUrl={dbImageUrl}
              productName={productName}
              category={category}
              accent={accent}
              width={productBoxSize}
              height={productBoxSize}
            />

            {/* Stage Pedestal Ellipse */}
            <div style={{
              width: `${productBoxSize * 1.15}px`,
              height: '32px',
              borderRadius: '50%',
              background: `radial-gradient(ellipse at center, ${accent.primary}80 0%, ${accent.primary}20 50%, transparent 80%)`,
              marginTop: '-16px',
              boxShadow: `0 10px 40px ${accent.glow}`,
              filter: 'blur(2px)',
            }} />
          </div>
        </div>
      ) : (
        /* SQUARE & STORY Layout */
        <>
          {/* HEADLINE BLOCK */}
          <div style={{ textAlign: 'center', marginTop: isStory ? '36px' : '24px' }}>
            <h1 style={{
              fontSize: isStory ? '76px' : '56px',
              fontWeight: 900,
              lineHeight: 1.05,
              margin: 0,
              letterSpacing: '-1.5px',
              textShadow: '0 4px 24px rgba(0,0,0,0.6)',
            }}>
              {headline}
            </h1>
            {subheadline && (
              <p style={{
                fontSize: isStory ? '26px' : '20px',
                fontWeight: 500,
                color: 'rgba(255,255,255,0.85)',
                margin: '10px 0 0 0',
              }}>
                {subheadline}
              </p>
            )}
          </div>

          {/* CENTER: PODIUM STAGE + PRODUCT + CIRCULAR OFFER STAMP */}
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            minHeight: 0,
          }}>
            {/* Circular Offer Stamp Badge */}
            {offerText && (
              <div style={{
                position: 'absolute',
                top: isStory ? '20px' : '10px',
                right: isStory ? '180px' : '260px',
                width: isStory ? '140px' : '110px',
                height: isStory ? '140px' : '110px',
                borderRadius: '50%',
                background: `linear-gradient(135deg, ${accent.primary}, ${accent.secondary})`,
                border: '3px dashed #ffffff',
                boxShadow: `0 12px 36px rgba(0,0,0,0.6), 0 0 30px ${accent.glow}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                transform: 'rotate(-10deg)',
                zIndex: 10,
                textAlign: 'center',
                padding: '8px',
                boxSizing: 'border-box',
              }}>
                <span style={{ fontSize: isStory ? '14px' : '11px', fontWeight: 900, letterSpacing: '1px' }}>DEAL</span>
                <span style={{ fontSize: isStory ? '26px' : '20px', fontWeight: 900, lineHeight: 1.1 }}>{offerText}</span>
              </div>
            )}

            {/* Product Card */}
            <ProductImageCard
              dbImageUrl={dbImageUrl}
              productName={productName}
              category={category}
              accent={accent}
              width={productBoxSize}
              height={productBoxSize}
            />

            {/* 3D Stage Pedestal Ellipse */}
            <div style={{
              width: `${productBoxSize * 1.15}px`,
              height: '36px',
              borderRadius: '50%',
              background: `radial-gradient(ellipse at center, ${accent.primary}90 0%, ${accent.primary}25 55%, transparent 80%)`,
              marginTop: '-18px',
              boxShadow: `0 12px 50px ${accent.glow}`,
              filter: 'blur(3px)',
            }} />

            {/* Product Title below Podium */}
            <h2 style={{
              fontSize: isStory ? '38px' : '28px',
              fontWeight: 800,
              textAlign: 'center',
              marginTop: '24px',
              marginBottom: 0,
              color: '#ffffff',
              textShadow: '0 2px 14px rgba(0,0,0,0.5)',
              maxWidth: '85%',
            }}>
              {productName}
            </h2>
          </div>

          {/* FLOATING BENEFIT PILLS */}
          {benefits && benefits.length > 0 && (
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: isStory ? '14px' : '10px',
              marginBottom: isStory ? '32px' : '20px',
            }}>
              {benefits.slice(0, 3).map((b, i) => (
                <span key={i} style={{
                  fontSize: isStory ? '20px' : '15px',
                  fontWeight: 600,
                  color: 'rgba(255,255,255,0.9)',
                  background: 'rgba(255,255,255,0.1)',
                  border: '1.5px solid rgba(255,255,255,0.18)',
                  padding: isStory ? '10px 24px' : '7px 18px',
                  borderRadius: '30px',
                }}>
                  ✓ {b}
                </span>
              ))}
            </div>
          )}

          {/* BOTTOM: PRICE & CTA */}
          {isStory ? (
            /* Story: Stacked Price + Full Width CTA */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center' }}>
              <div style={{ textAlign: 'center' }}>
                {originalPrice > 0 && discountedPrice != null && (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '14px' }}>
                    <span style={{ fontSize: '28px', fontWeight: 600, color: 'rgba(255,255,255,0.45)', textDecoration: 'line-through' }}>
                      {formatPrice(originalPrice)}
                    </span>
                    <span style={{ fontSize: '18px', fontWeight: 800, color: accent.primary, letterSpacing: '1.5px' }}>
                      NOW ONLY
                    </span>
                  </div>
                )}
                <div style={{
                  fontSize: '72px',
                  fontWeight: 900,
                  lineHeight: 1,
                  color: '#ffffff',
                  textShadow: `0 6px 30px ${accent.glow}`,
                  marginTop: '6px',
                }}>
                  {formatPrice(discountedPrice ?? originalPrice)}
                </div>
              </div>

              <div style={{
                width: '100%',
                background: accent.primary,
                color: '#ffffff',
                padding: '24px 0',
                borderRadius: '18px',
                fontSize: '30px',
                fontWeight: 800,
                letterSpacing: '3px',
                textAlign: 'center',
                boxShadow: `0 12px 40px ${accent.glow}`,
              }}>
                {cta}
              </div>
            </div>
          ) : (
            /* Square: Horizontal Price & CTA row */
            <div style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '24px',
            }}>
              <div>
                {originalPrice > 0 && discountedPrice != null && (
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
                    <span style={{ fontSize: '22px', fontWeight: 600, color: 'rgba(255,255,255,0.45)', textDecoration: 'line-through' }}>
                      {formatPrice(originalPrice)}
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: 800, color: accent.primary, letterSpacing: '1px' }}>
                      NOW ONLY
                    </span>
                  </div>
                )}
                <div style={{
                  fontSize: '52px',
                  fontWeight: 900,
                  lineHeight: 1,
                  color: '#ffffff',
                  textShadow: `0 4px 20px ${accent.glow}`,
                  marginTop: '4px',
                }}>
                  {formatPrice(discountedPrice ?? originalPrice)}
                </div>
              </div>

              <div style={{
                background: accent.primary,
                color: '#ffffff',
                padding: '18px 44px',
                borderRadius: '12px',
                fontSize: '22px',
                fontWeight: 800,
                letterSpacing: '2px',
                boxShadow: `0 8px 30px ${accent.glow}`,
                textAlign: 'center',
                flexShrink: 0,
              }}>
                {cta}
              </div>
            </div>
          )}
        </>
      )}

      {/* FOOTER */}
      {storeInfo?.shopName && (
        <div style={{
          marginTop: '16px',
          paddingTop: '12px',
          borderTop: '1px solid rgba(255,255,255,0.12)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: isStory ? '16px' : '13px',
          fontWeight: 600,
          color: 'rgba(255,255,255,0.5)',
          letterSpacing: '1px',
        }}>
          <span>{storeInfo.shopName.toUpperCase()}</span>
          {storeInfo.email && <span>{storeInfo.email}</span>}
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// LAYOUT 2: MODERN-SPLIT (Editorial Split Showcase)
// ════════════════════════════════════════════════════════════════════════════
function renderModernSplit({
  aspect,
  _dim,
  productName,
  brand,
  category,
  dbImageUrl,
  originalPrice,
  discountedPrice,
  headline,
  subheadline,
  offerText,
  promotionalLabel,
  cta,
  benefits,
  storeInfo,
  accent,
}) {
  const isLandscape = aspect === 'landscape';
  const isStory = aspect === 'story';

  // Compute savings
  const orig = originalPrice || 0;
  const disc = discountedPrice ?? orig;
  const savingsAmount = orig > disc ? orig - disc : null;

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      zIndex: 4,
      display: 'flex',
      flexDirection: isStory ? 'column' : 'row',
      padding: isStory ? '60px 54px' : isLandscape ? '60px 80px' : '48px',
      gap: isStory ? '36px' : isLandscape ? '70px' : '48px',
      boxSizing: 'border-box',
    }}>
      {/* ─── STORY: PRODUCT ON TOP / SQUARE & LANDSCAPE: RIGHT PRODUCT COLUMN ─── */}
      {isStory && (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        }}>
          {/* Top Promotional Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            marginBottom: '28px',
          }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <span style={{
                background: accent.primary,
                color: '#ffffff',
                padding: '8px 18px',
                borderRadius: '20px',
                fontSize: '14px',
                fontWeight: 800,
                letterSpacing: '2px',
                textTransform: 'uppercase',
              }}>
                {promotionalLabel || 'LIMITED DEAL'}
              </span>
              <span style={{
                background: 'rgba(255,255,255,0.12)',
                border: '1.5px solid rgba(255,255,255,0.2)',
                color: '#ffffff',
                padding: '8px 20px',
                borderRadius: '20px',
                fontSize: '16px',
                fontWeight: 800,
                letterSpacing: '2px',
                textTransform: 'uppercase',
              }}>
                {category || 'PREMIUM'}
              </span>
            </div>
            {brand && (
              <span style={{ fontSize: '18px', fontWeight: 800, color: 'rgba(255,255,255,0.7)', letterSpacing: '2px' }}>
                {brand.toUpperCase()}
              </span>
            )}
          </div>

          {/* Elevated Specular Product Frame */}
          <div style={{ position: 'relative' }}>
            <ProductImageCard
              dbImageUrl={dbImageUrl}
              productName={productName}
              category={category}
              accent={accent}
              width={540}
              height={540}
              isSpecular
            />
            {offerText && (
              <div style={{
                position: 'absolute',
                top: '-16px',
                right: '-16px',
                background: accent.primary,
                color: '#ffffff',
                padding: '12px 24px',
                borderRadius: '12px',
                fontSize: '20px',
                fontWeight: 900,
                letterSpacing: '1px',
                boxShadow: `0 8px 24px ${accent.glow}`,
                transform: 'rotate(4deg)',
              }}>
                {offerText}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── EDITORIAL COLUMN ─── */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        minWidth: 0,
      }}>
        {!isStory && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
            <span style={{
              background: accent.primary,
              color: '#ffffff',
              padding: '6px 14px',
              borderRadius: '16px',
              fontSize: '12px',
              fontWeight: 800,
              letterSpacing: '2px',
              textTransform: 'uppercase',
            }}>
              {promotionalLabel || 'EXCLUSIVE'}
            </span>
            <span style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1.5px solid rgba(255,255,255,0.18)',
              color: '#ffffff',
              padding: '6px 16px',
              borderRadius: '16px',
              fontSize: '13px',
              fontWeight: 800,
              letterSpacing: '2px',
              textTransform: 'uppercase',
            }}>
              {category || 'COLLECTION'}
            </span>
            {brand && (
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'rgba(255,255,255,0.65)', letterSpacing: '2px' }}>
                {brand.toUpperCase()}
              </span>
            )}
          </div>
        )}

        {/* Dynamic Headline */}
        <h1 style={{
          fontSize: isStory ? '64px' : isLandscape ? '68px' : '48px',
          fontWeight: 900,
          lineHeight: 1.05,
          letterSpacing: '-1.5px',
          margin: 0,
          textShadow: '0 4px 24px rgba(0,0,0,0.5)',
        }}>
          {headline}
        </h1>

        {subheadline && (
          <p style={{
            fontSize: isStory ? '24px' : isLandscape ? '24px' : '18px',
            fontWeight: 500,
            color: 'rgba(255,255,255,0.8)',
            margin: '12px 0 0 0',
          }}>
            {subheadline}
          </p>
        )}

        {/* Product Title */}
        <h2 style={{
          fontSize: isStory ? '32px' : isLandscape ? '32px' : '24px',
          fontWeight: 800,
          color: accent.primary,
          margin: '20px 0 0 0',
        }}>
          {productName}
        </h2>

        {/* Benefit Check-list */}
        {benefits && benefits.length > 0 && (
          <div style={{
            marginTop: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: isStory ? '10px' : '8px',
          }}>
            {benefits.slice(0, 3).map((b, i) => (
              <div key={i} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: isStory ? '19px' : isLandscape ? '18px' : '15px',
                fontWeight: 600,
                color: 'rgba(255,255,255,0.9)',
              }}>
                <span style={{
                  color: accent.primary,
                  fontWeight: 900,
                }}>✓</span>
                {b}
              </div>
            ))}
          </div>
        )}

        {/* Price Comparison Card */}
        <div style={{
          marginTop: '24px',
          padding: isStory ? '24px' : '18px 24px',
          borderRadius: '18px',
          background: 'rgba(15, 23, 42, 0.75)',
          border: '1.5px solid rgba(255, 255, 255, 0.15)',
          boxShadow: '0 12px 36px rgba(0,0,0,0.5)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
              {orig > 0 && (
                <span style={{
                  fontSize: isStory ? '24px' : '18px',
                  fontWeight: 600,
                  color: 'rgba(255,255,255,0.45)',
                  textDecoration: 'line-through',
                }}>
                  {formatPrice(orig)}
                </span>
              )}
              {savingsAmount && (
                <span style={{
                  fontSize: '12px',
                  fontWeight: 800,
                  color: '#10b981',
                  background: 'rgba(16, 185, 129, 0.15)',
                  padding: '3px 8px',
                  borderRadius: '6px',
                  letterSpacing: '1px',
                }}>
                  SAVE {formatPrice(savingsAmount)}
                </span>
              )}
            </div>
            <span style={{ fontSize: '11px', fontWeight: 800, color: 'rgba(255,255,255,0.5)', letterSpacing: '2px' }}>
              EXCLUSIVE PRICING
            </span>
          </div>

          <div style={{
            fontSize: isStory ? '64px' : isLandscape ? '56px' : '44px',
            fontWeight: 900,
            lineHeight: 1.1,
            color: '#ffffff',
            marginTop: '6px',
            textShadow: `0 4px 20px ${accent.glow}`,
          }}>
            {formatPrice(disc)}
          </div>
        </div>

        {/* CTA Button */}
        <div style={{
          marginTop: '24px',
          background: accent.primary,
          color: '#ffffff',
          padding: isStory ? '22px 0' : isLandscape ? '18px 48px' : '16px 36px',
          borderRadius: '14px',
          fontSize: isStory ? '28px' : isLandscape ? '22px' : '19px',
          fontWeight: 800,
          letterSpacing: '2px',
          textAlign: 'center',
          boxShadow: `0 10px 30px ${accent.glow}`,
          alignSelf: isStory ? 'stretch' : 'flex-start',
        }}>
          {cta} →
        </div>

        {/* Footer info */}
        {storeInfo?.shopName && (
          <div style={{
            marginTop: '20px',
            fontSize: '13px',
            fontWeight: 600,
            color: 'rgba(255,255,255,0.4)',
            letterSpacing: '1px',
          }}>
            {storeInfo.shopName.toUpperCase()}
          </div>
        )}
      </div>

      {/* ─── SQUARE & LANDSCAPE: ELEVATED PRODUCT RIGHT COLUMN ─── */}
      {!isStory && (
        <div style={{
          flex: isLandscape ? '0 0 580px' : '0 0 440px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        }}>
          {/* Floating Discount Sticker */}
          {offerText && (
            <div style={{
              position: 'absolute',
              top: '10px',
              right: '-10px',
              background: accent.primary,
              color: '#ffffff',
              padding: '12px 24px',
              borderRadius: '12px',
              fontSize: '18px',
              fontWeight: 900,
              letterSpacing: '1px',
              boxShadow: `0 8px 24px ${accent.glow}`,
              transform: 'rotate(6deg)',
              zIndex: 10,
            }}>
              {offerText}
            </div>
          )}

          <ProductImageCard
            dbImageUrl={dbImageUrl}
            productName={productName}
            category={category}
            accent={accent}
            width={isLandscape ? 560 : 420}
            height={isLandscape ? 560 : 420}
            isSpecular
          />
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// LAYOUT 3: MINIMAL-LUXURY (High-End Boutique Aesthetic)
// ════════════════════════════════════════════════════════════════════════════
function renderMinimalLuxury({
  aspect,
  _dim,
  productName,
  brand,
  category,
  dbImageUrl,
  originalPrice,
  discountedPrice,
  headline,
  subheadline,
  offerText,
  promotionalLabel,
  cta,
  benefits,
  storeInfo,
  accent,
  imageStyle,
  designVariation,
  styleConfig,
}) {
  const isLandscape = aspect === 'landscape';
  const isStory = aspect === 'story';

  const primaryAccent = styleConfig?.primaryColor || '#d4af37';
  const secondaryAccent = styleConfig?.secondaryColor || '#f5e7a9';
  const glowAccent = styleConfig?.accentGlow || 'rgba(212, 175, 55, 0.35)';
  const borderAccent = styleConfig?.accentBorder || 'rgba(212, 175, 55, 0.45)';

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      zIndex: 4,
      display: 'flex',
      flexDirection: 'column',
      padding: isStory ? '70px 60px' : isLandscape ? '60px 80px' : '52px',
      boxSizing: 'border-box',
    }}>
      {/* ─── ELEGANT BOUTIQUE METALLIC BORDER ─── */}
      <div style={{
        position: 'absolute',
        top: isStory ? '36px' : isLandscape ? '32px' : '28px',
        left: isStory ? '36px' : isLandscape ? '32px' : '28px',
        right: isStory ? '36px' : isLandscape ? '32px' : '28px',
        bottom: isStory ? '36px' : isLandscape ? '32px' : '28px',
        border: `1.5px solid ${borderAccent}`,
        pointerEvents: 'none',
        zIndex: 5,
      }}>
        {/* Corner ticks */}
        <div style={{ position: 'absolute', top: '-1px', left: '-1px', width: '16px', height: '16px', borderTop: `3px solid ${primaryAccent}`, borderLeft: `3px solid ${primaryAccent}` }} />
        <div style={{ position: 'absolute', top: '-1px', right: '-1px', width: '16px', height: '16px', borderTop: `3px solid ${primaryAccent}`, borderRight: `3px solid ${primaryAccent}` }} />
        <div style={{ position: 'absolute', bottom: '-1px', left: '-1px', width: '16px', height: '16px', borderBottom: `3px solid ${primaryAccent}`, borderLeft: `3px solid ${primaryAccent}` }} />
        <div style={{ position: 'absolute', bottom: '-1px', right: '-1px', width: '16px', height: '16px', borderBottom: `3px solid ${primaryAccent}`, borderRight: `3px solid ${primaryAccent}` }} />
      </div>

      {/* ─── TOP LUXURY HEADER ─── */}
      <div style={{ textAlign: 'center', zIndex: 6 }}>
        <div style={{
          fontSize: isStory ? '17px' : '13px',
          fontWeight: 700,
          letterSpacing: '6px',
          textTransform: 'uppercase',
          color: primaryAccent,
        }}>
          {promotionalLabel || (brand ? `${brand} • ATELIER COLLECTION` : 'HAUTE SÉLECTION')}
        </div>
        <div style={{
          width: '40px',
          height: '1px',
          background: primaryAccent,
          margin: '10px auto 0 auto',
          opacity: 0.6,
        }} />
      </div>

      {/* ─── CONTENT SECTION ─── */}
      {isLandscape ? (
        /* Widescreen Atelier Split */
        <div style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '64px',
          minHeight: 0,
          zIndex: 6,
        }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            {offerText && (
              <span style={{
                color: primaryAccent,
                fontSize: '15px',
                fontWeight: 700,
                letterSpacing: '4px',
                textTransform: 'uppercase',
                marginBottom: '16px',
              }}>
                PRIVILEGE OFFER • {offerText}
              </span>
            )}
            <h1 style={{
              fontFamily: "'Playfair Display', 'Didot', 'Georgia', serif",
              fontSize: '64px',
              fontWeight: 400,
              lineHeight: 1.1,
              margin: 0,
              color: '#ffffff',
            }}>
              {headline}
            </h1>
            {subheadline && (
              <p style={{
                fontSize: '20px',
                fontWeight: 300,
                color: 'rgba(255,255,255,0.75)',
                margin: '16px 0 0 0',
                letterSpacing: '1px',
              }}>
                {subheadline}
              </p>
            )}

            <h2 style={{
              fontFamily: "'Playfair Display', 'Georgia', serif",
              fontSize: '28px',
              fontWeight: 600,
              color: secondaryAccent,
              margin: '24px 0 0 0',
            }}>
              {productName}
            </h2>

            {/* Luxury Hallmarks / Benefits */}
            {benefits && benefits.length > 0 && (
              <div style={{ display: 'flex', gap: '20px', marginTop: '16px' }}>
                {benefits.slice(0, 3).map((b, i) => (
                  <span key={i} style={{ color: `${primaryAccent}cc`, fontSize: '13px', letterSpacing: '2px', fontWeight: 600 }}>
                    ✦ {b.toUpperCase()}
                  </span>
                ))}
              </div>
            )}

            {/* Price & Refined CTA Button */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '36px', marginTop: '36px' }}>
              <div>
                {originalPrice > 0 && discountedPrice != null && (
                  <span style={{
                    fontSize: '20px',
                    color: `${primaryAccent}80`,
                    textDecoration: 'line-through',
                    display: 'block',
                    marginBottom: '4px',
                  }}>
                    {formatPrice(originalPrice)}
                  </span>
                )}
                <div style={{
                  fontFamily: "'Playfair Display', 'Georgia', serif",
                  fontSize: '52px',
                  fontWeight: 600,
                  color: '#ffffff',
                }}>
                  {formatPrice(discountedPrice ?? originalPrice)}
                </div>
              </div>

              <div style={{
                border: `1.5px solid ${primaryAccent}`,
                background: 'rgba(20, 20, 25, 0.65)',
                color: secondaryAccent,
                padding: '18px 40px',
                borderRadius: '4px',
                fontSize: '17px',
                fontWeight: 700,
                letterSpacing: '4px',
                textTransform: 'uppercase',
                boxShadow: `0 8px 30px rgba(0,0,0,0.5), 0 0 20px ${glowAccent}`,
              }}>
                {cta}
              </div>
            </div>
          </div>

          <div style={{ flex: '0 0 540px', display: 'flex', justifyContent: 'center' }}>
            <ProductImageCard
              dbImageUrl={dbImageUrl}
              productName={productName}
              category={category}
              accent={accent}
              width={500}
              height={500}
              isLuxury
              styleConfig={styleConfig}
            />
          </div>
        </div>
      ) : (
        /* SQUARE & STORY Layout */
        <>
          <div style={{ textAlign: 'center', marginTop: isStory ? '36px' : '20px', zIndex: 6 }}>
            {offerText && (
              <span style={{
                color: primaryAccent,
                fontSize: isStory ? '18px' : '13px',
                fontWeight: 700,
                letterSpacing: '4px',
                textTransform: 'uppercase',
                display: 'inline-block',
                marginBottom: '10px',
              }}>
                CURATED ATELIER PRIVILEGE • {offerText}
              </span>
            )}
            <h1 style={{
              fontFamily: "'Playfair Display', 'Didot', 'Georgia', serif",
              fontSize: isStory ? '70px' : '50px',
              fontWeight: 400,
              lineHeight: 1.1,
              margin: 0,
              color: '#ffffff',
            }}>
              {headline}
            </h1>
            {subheadline && (
              <p style={{
                fontSize: isStory ? '22px' : '17px',
                fontWeight: 300,
                color: 'rgba(255,255,255,0.75)',
                margin: '10px 0 0 0',
                letterSpacing: '1px',
              }}>
                {subheadline}
              </p>
            )}
          </div>

          {/* Floating Product with Generous Breathing Room */}
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 0,
            zIndex: 6,
          }}>
            <ProductImageCard
              dbImageUrl={dbImageUrl}
              productName={productName}
              category={category}
              accent={accent}
              width={isStory ? 520 : 360}
              height={isStory ? 520 : 360}
              isLuxury
              styleConfig={styleConfig}
            />

            <h2 style={{
              fontFamily: "'Playfair Display', 'Georgia', serif",
              fontSize: isStory ? '36px' : '26px',
              fontWeight: 600,
              color: secondaryAccent,
              textAlign: 'center',
              marginTop: '20px',
              marginBottom: 0,
            }}>
              {productName}
            </h2>

            {/* Luxury Hallmarks / Benefits */}
            {benefits && benefits.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '12px' }}>
                {benefits.slice(0, 3).map((b, i) => (
                  <span key={i} style={{ color: `${primaryAccent}c0`, fontSize: isStory ? '15px' : '12px', letterSpacing: '2px', fontWeight: 600 }}>
                    ✦ {b.toUpperCase()}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Pricing & Minimalist CTA */}
          <div style={{
            display: 'flex',
            flexDirection: isStory ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
            zIndex: 6,
            marginTop: '12px',
          }}>
            <div style={{ textAlign: isStory ? 'center' : 'left' }}>
              {originalPrice > 0 && discountedPrice != null && (
                <span style={{
                  fontSize: isStory ? '24px' : '18px',
                  color: `${primaryAccent}88`,
                  textDecoration: 'line-through',
                  display: 'block',
                  marginBottom: '2px',
                }}>
                  {formatPrice(originalPrice)}
                </span>
              )}
              <div style={{
                fontFamily: "'Playfair Display', 'Georgia', serif",
                fontSize: isStory ? '64px' : '46px',
                fontWeight: 600,
                color: '#ffffff',
              }}>
                {formatPrice(discountedPrice ?? originalPrice)}
              </div>
            </div>

            <div style={{
              border: `1.5px solid ${primaryAccent}`,
              background: 'rgba(15, 15, 20, 0.65)',
              color: secondaryAccent,
              padding: isStory ? '20px 60px' : '16px 36px',
              borderRadius: '4px',
              fontSize: isStory ? '22px' : '16px',
              fontWeight: 700,
              letterSpacing: '4px',
              textTransform: 'uppercase',
              boxShadow: `0 8px 30px rgba(0,0,0,0.5), 0 0 20px ${glowAccent}`,
              width: isStory ? '100%' : 'auto',
              textAlign: 'center',
              boxSizing: 'border-box',
            }}>
              {cta}
            </div>
          </div>
        </>
      )}

      {/* LUXURY FOOTER */}
      {storeInfo?.shopName && (
        <div style={{
          marginTop: '16px',
          textAlign: 'center',
          fontSize: '12px',
          fontWeight: 600,
          letterSpacing: '4px',
          color: `${primaryAccent}80`,
          zIndex: 6,
        }}>
          {storeInfo.shopName.toUpperCase()} • ALL RIGHTS RESERVED
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// LAYOUT 4: BOLD-PROMO (High-Energy Flash Sale & Retail Poster)
// ════════════════════════════════════════════════════════════════════════════
function renderBoldPromo({
  aspect,
  _dim,
  productName,
  brand,
  category,
  dbImageUrl,
  originalPrice,
  discountedPrice,
  headline,
  subheadline,
  offerText,
  promotionalLabel,
  cta,
  benefits,
  storeInfo,
  accent,
}) {
  const isLandscape = aspect === 'landscape';
  const isStory = aspect === 'story';

  const orig = originalPrice || 0;
  const disc = discountedPrice ?? orig;
  const savingsAmount = orig > disc ? orig - disc : null;

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      zIndex: 4,
      display: 'flex',
      flexDirection: 'column',
      padding: isStory ? '64px 54px' : isLandscape ? '56px 72px' : '48px',
      boxSizing: 'border-box',
    }}>
      {/* ─── STRIKING DIAGONAL PROMOTIONAL TOP RIBBON ─── */}
      <div style={{
        margin: '-20px -20px 20px -20px',
        background: 'linear-gradient(90deg, #dc2626 0%, #f59e0b 50%, #ef4444 100%)',
        color: '#ffffff',
        padding: '12px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: isStory ? '22px' : '16px',
        fontWeight: 900,
        letterSpacing: '3px',
        textTransform: 'uppercase',
        boxShadow: '0 8px 30px rgba(220, 38, 38, 0.6)',
        transform: 'rotate(-1.5deg)',
      }}>
        <span>⚡ {promotionalLabel || 'FLASH SALE • LIMITED 24-HOUR DEAL'} ⚡</span>
        {brand && <span style={{ fontSize: '13px', opacity: 0.85 }}>// {brand.toUpperCase()}</span>}
      </div>

      {/* ─── LANDSCAPE OR SQUARE/STORY ─── */}
      {isLandscape ? (
        <div style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '64px',
          minHeight: 0,
        }}>
          {/* Left: Giant Offer Typography + Info + CTA */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            {offerText && (
              <div style={{
                fontFamily: "'Impact', 'Montserrat', sans-serif",
                fontSize: '84px',
                fontWeight: 900,
                color: '#fbbf24',
                lineHeight: 0.95,
                letterSpacing: '-2px',
                textShadow: '0 6px 0px #b45309, 0 10px 30px rgba(0,0,0,0.8)',
              }}>
                {offerText}!
              </div>
            )}

            <h1 style={{
              fontSize: '56px',
              fontWeight: 900,
              lineHeight: 1.05,
              margin: '12px 0 0 0',
              textTransform: 'uppercase',
              color: '#ffffff',
            }}>
              {headline}
            </h1>

            {subheadline && (
              <p style={{
                fontSize: '20px',
                fontWeight: 700,
                color: '#fef08a',
                margin: '8px 0 0 0',
                letterSpacing: '0.5px',
              }}>
                {subheadline}
              </p>
            )}

            <h2 style={{
              fontSize: '28px',
              fontWeight: 800,
              color: 'rgba(255,255,255,0.95)',
              margin: '16px 0 0 0',
            }}>
              {productName}
            </h2>

            {/* Flash Benefits */}
            {benefits && benefits.length > 0 && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '14px' }}>
                {benefits.slice(0, 3).map((b, i) => (
                  <span key={i} style={{
                    background: '#ef4444',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 900,
                    padding: '4px 12px',
                    borderRadius: '6px',
                    letterSpacing: '1px',
                  }}>
                    ⚡ {b.toUpperCase()}
                  </span>
                ))}
              </div>
            )}

            {/* Price Strike-Through Banner */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '24px',
              marginTop: '24px',
              background: 'rgba(0,0,0,0.6)',
              padding: '16px 24px',
              borderRadius: '12px',
              border: '2px solid #ef4444',
            }}>
              {orig > 0 && (
                <div style={{
                  fontSize: '28px',
                  fontWeight: 700,
                  color: 'rgba(255,255,255,0.5)',
                  textDecoration: 'line-through',
                }}>
                  {formatPrice(orig)}
                </div>
              )}
              <div style={{
                fontSize: '56px',
                fontWeight: 900,
                color: '#ffffff',
                lineHeight: 1,
                textShadow: '0 0 25px rgba(239, 68, 68, 0.6)',
              }}>
                {formatPrice(disc)}
              </div>
              {savingsAmount && (
                <div style={{
                  background: '#ef4444',
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: 900,
                  padding: '6px 12px',
                  borderRadius: '6px',
                  letterSpacing: '1px',
                }}>
                  SAVE {formatPrice(savingsAmount)}
                </div>
              )}
            </div>

            {/* Explosive Action CTA Button */}
            <div style={{
              marginTop: '24px',
              background: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
              color: '#ffffff',
              padding: '20px 48px',
              borderRadius: '14px',
              fontSize: '24px',
              fontWeight: 900,
              letterSpacing: '3px',
              textAlign: 'center',
              boxShadow: '0 10px 40px rgba(239, 68, 68, 0.7)',
              alignSelf: 'flex-start',
            }}>
              {cta} ⚡
            </div>
          </div>

          {/* Right: Dynamic Product Card with Flash Badge */}
          <div style={{ flex: '0 0 540px', display: 'flex', justifyContent: 'center', position: 'relative' }}>
            <ProductImageCard
              dbImageUrl={dbImageUrl}
              productName={productName}
              category={category}
              accent={accent}
              width={500}
              height={500}
            />
          </div>
        </div>
      ) : (
        /* SQUARE & STORY Layout */
        <>
          {/* GIANT OFFER TYPOGRAPHY */}
          <div style={{ textAlign: 'center', marginTop: isStory ? '28px' : '12px' }}>
            {offerText && (
              <div style={{
                fontFamily: "'Impact', 'Montserrat', sans-serif",
                fontSize: isStory ? '96px' : '72px',
                fontWeight: 900,
                color: '#fbbf24',
                lineHeight: 0.95,
                letterSpacing: '-2px',
                textShadow: '0 6px 0px #b45309, 0 12px 36px rgba(0,0,0,0.8)',
              }}>
                {offerText}!
              </div>
            )}
            <h1 style={{
              fontSize: isStory ? '64px' : '44px',
              fontWeight: 900,
              lineHeight: 1.05,
              margin: '8px 0 0 0',
              textTransform: 'uppercase',
              color: '#ffffff',
              letterSpacing: '-1px',
            }}>
              {headline}
            </h1>
            {subheadline && (
              <p style={{
                fontSize: isStory ? '22px' : '16px',
                fontWeight: 700,
                color: '#fef08a',
                margin: '6px 0 0 0',
              }}>
                {subheadline}
              </p>
            )}
          </div>

          {/* CENTER: PRODUCT */}
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            minHeight: 0,
          }}>
            <ProductImageCard
              dbImageUrl={dbImageUrl}
              productName={productName}
              category={category}
              accent={accent}
              width={isStory ? 520 : 360}
              height={isStory ? 520 : 360}
            />

            <h2 style={{
              fontSize: isStory ? '34px' : '26px',
              fontWeight: 800,
              textAlign: 'center',
              marginTop: '16px',
              marginBottom: 0,
              color: '#ffffff',
            }}>
              {productName}
            </h2>

            {/* Flash Benefits */}
            {benefits && benefits.length > 0 && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '12px' }}>
                {benefits.slice(0, 3).map((b, i) => (
                  <span key={i} style={{
                    background: '#ef4444',
                    color: '#ffffff',
                    fontSize: isStory ? '14px' : '11px',
                    fontWeight: 900,
                    padding: '4px 10px',
                    borderRadius: '4px',
                    letterSpacing: '1px',
                  }}>
                    ⚡ {b.toUpperCase()}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* STRIKE PRICE + EXPLOSIVE ACTION CTA */}
          <div style={{
            display: 'flex',
            flexDirection: isStory ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
            marginTop: '16px',
          }}>
            <div style={{ textAlign: isStory ? 'center' : 'left' }}>
              {orig > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: isStory ? 'center' : 'flex-start' }}>
                  <span style={{
                    fontSize: isStory ? '28px' : '20px',
                    fontWeight: 700,
                    color: 'rgba(255,255,255,0.45)',
                    textDecoration: 'line-through',
                  }}>
                    {formatPrice(orig)}
                  </span>
                  {savingsAmount && (
                    <span style={{
                      background: '#ef4444',
                      color: '#ffffff',
                      fontSize: '12px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '4px',
                    }}>
                      SAVE {formatPrice(savingsAmount)}
                    </span>
                  )}
                </div>
              )}
              <div style={{
                fontSize: isStory ? '72px' : '52px',
                fontWeight: 900,
                color: '#ffffff',
                lineHeight: 1.05,
                textShadow: '0 0 30px rgba(239, 68, 68, 0.7)',
              }}>
                {formatPrice(disc)}
              </div>
            </div>

            <div style={{
              background: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
              color: '#ffffff',
              padding: isStory ? '24px 0' : '18px 44px',
              borderRadius: '16px',
              fontSize: isStory ? '30px' : '22px',
              fontWeight: 900,
              letterSpacing: '3px',
              textAlign: 'center',
              boxShadow: '0 12px 40px rgba(239, 68, 68, 0.75)',
              width: isStory ? '100%' : 'auto',
              boxSizing: 'border-box',
            }}>
              {cta} ⚡
            </div>
          </div>
        </>
      )}

      {/* FOOTER */}
      {storeInfo?.shopName && (
        <div style={{
          marginTop: '16px',
          textAlign: 'center',
          fontSize: '13px',
          fontWeight: 700,
          color: 'rgba(255,255,255,0.4)',
          letterSpacing: '2px',
        }}>
          {storeInfo.shopName.toUpperCase()}
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// LAYOUT 5: CYBER-GLASS (Translucent Frosted Panels & Neon HUD)
// ════════════════════════════════════════════════════════════════════════════
function renderCyberGlass({
  aspect,
  _dim,
  productName,
  brand,
  category,
  dbImageUrl,
  originalPrice,
  discountedPrice,
  headline,
  subheadline,
  offerText,
  promotionalLabel,
  cta,
  benefits,
  storeInfo,
  accent,
}) {
  const isLandscape = aspect === 'landscape';
  const isStory = aspect === 'story';

  const orig = originalPrice || 0;
  const disc = discountedPrice ?? orig;

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      zIndex: 4,
      display: 'flex',
      flexDirection: 'column',
      padding: isStory ? '64px 54px' : isLandscape ? '56px 72px' : '48px',
      boxSizing: 'border-box',
      fontFamily: "'Space Grotesk', 'Inter', system-ui, sans-serif",
    }}>
      {/* ─── CYBER STATUS HUD HEADER ─── */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(15, 23, 42, 0.65)',
        border: '1px solid rgba(6, 182, 212, 0.35)',
        borderRadius: '12px',
        padding: '12px 24px',
        boxShadow: '0 0 20px rgba(6, 182, 212, 0.15)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#06b6d4', boxShadow: '0 0 10px #06b6d4' }} />
          <span style={{ fontSize: '13px', fontWeight: 800, color: '#06b6d4', letterSpacing: '2px', fontFamily: 'monospace' }}>
            SYS_ONLINE // {category ? category.toUpperCase() : 'COMMERCE_PROTOCOL'}
          </span>
        </div>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'rgba(255,255,255,0.6)', letterSpacing: '2px', fontFamily: 'monospace' }}>
          {brand ? `NODE // ${brand.toUpperCase()}` : (promotionalLabel ? promotionalLabel.toUpperCase() : 'SYS_VERIFIED 01')}
        </div>
      </div>

      {/* ─── LANDSCAPE WIDESCREEN HUD WORKSTATION ─── */}
      {isLandscape ? (
        <div style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '64px',
          minHeight: 0,
          marginTop: '24px',
        }}>
          {/* Left: Cyber Terminal */}
          <div style={{
            flex: 1,
            background: 'rgba(15, 23, 42, 0.65)',
            border: '1.5px solid rgba(6, 182, 212, 0.3)',
            borderRadius: '24px',
            padding: '36px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 40px rgba(6, 182, 212, 0.15)',
          }}>
            {offerText && (
              <span style={{
                color: '#06b6d4',
                fontSize: '15px',
                fontWeight: 800,
                letterSpacing: '3px',
                fontFamily: 'monospace',
              }}>
                [ HOLOGRAPHIC DISCOUNT // {offerText} ]
              </span>
            )}

            <h1 style={{
              fontSize: '56px',
              fontWeight: 900,
              lineHeight: 1.05,
              margin: '12px 0 0 0',
              color: '#ffffff',
              letterSpacing: '-1px',
              textShadow: '0 0 30px rgba(6, 182, 212, 0.4)',
            }}>
              {headline}
            </h1>

            {subheadline && (
              <p style={{
                fontSize: '18px',
                color: '#67e8f9',
                margin: '8px 0 0 0',
                fontFamily: 'monospace',
              }}>
                // {subheadline}
              </p>
            )}

            <h2 style={{
              fontSize: '26px',
              fontWeight: 700,
              color: 'rgba(255,255,255,0.9)',
              margin: '16px 0 0 0',
            }}>
              {productName}
            </h2>

            {/* Neon Price Readout */}
            <div style={{
              marginTop: '28px',
              display: 'flex',
              alignItems: 'baseline',
              gap: '20px',
            }}>
              {orig > 0 && (
                <span style={{
                  fontSize: '22px',
                  fontWeight: 600,
                  color: 'rgba(255,255,255,0.4)',
                  textDecoration: 'line-through',
                  fontFamily: 'monospace',
                }}>
                  {formatPrice(orig)}
                </span>
              )}
              <div style={{
                fontSize: '56px',
                fontWeight: 900,
                color: '#22d3ee',
                textShadow: '0 0 35px rgba(6, 182, 212, 0.7)',
                fontFamily: 'monospace',
              }}>
                [ {formatPrice(disc)} ]
              </div>
            </div>

            {/* High-Tech Gradient CTA */}
            <div style={{
              marginTop: '28px',
              background: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 50%, #8b5cf6 100%)',
              border: '1px solid rgba(56, 189, 248, 0.7)',
              color: '#ffffff',
              padding: '18px 48px',
              borderRadius: '12px',
              fontSize: '20px',
              fontWeight: 800,
              letterSpacing: '3px',
              textAlign: 'center',
              boxShadow: '0 0 30px rgba(6, 182, 212, 0.5)',
              alignSelf: 'flex-start',
              display: 'inline-block',
            }}>
              {cta} ▸
            </div>
          </div>

          {/* Right: Glass Chamber with Product & Holographic Spec Chips */}
          <div style={{
            flex: '0 0 540px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}>
            <ProductImageCard
              dbImageUrl={dbImageUrl}
              productName={productName}
              category={category}
              accent={accent}
              width={500}
              height={500}
              isCyber
            />

            {/* Floating Holographic Feature Chips */}
            {benefits && benefits.length > 0 && (
              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                {benefits.slice(0, 3).map((b, i) => (
                  <span key={i} style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#22d3ee',
                    background: 'rgba(15, 23, 42, 0.75)',
                    border: '1px solid rgba(6, 182, 212, 0.4)',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    fontFamily: 'monospace',
                  }}>
                    [ {b} ]
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* SQUARE & STORY Layout */
        <>
          <div style={{ textAlign: 'center', marginTop: isStory ? '32px' : '20px' }}>
            {offerText && (
              <span style={{
                color: '#06b6d4',
                fontSize: isStory ? '18px' : '14px',
                fontWeight: 800,
                letterSpacing: '3px',
                fontFamily: 'monospace',
              }}>
                [ HOLOGRAPHIC DEAL // {offerText} ]
              </span>
            )}
            <h1 style={{
              fontSize: isStory ? '68px' : '48px',
              fontWeight: 900,
              lineHeight: 1.05,
              margin: '10px 0 0 0',
              color: '#ffffff',
              letterSpacing: '-1.5px',
              textShadow: '0 0 30px rgba(6, 182, 212, 0.4)',
            }}>
              {headline}
            </h1>
            {subheadline && (
              <p style={{
                fontSize: isStory ? '20px' : '16px',
                color: '#67e8f9',
                margin: '8px 0 0 0',
                fontFamily: 'monospace',
              }}>
                // {subheadline}
              </p>
            )}
          </div>

          {/* CENTER: PRODUCT IN CYBER GLASS POD */}
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            minHeight: 0,
          }}>
            <ProductImageCard
              dbImageUrl={dbImageUrl}
              productName={productName}
              category={category}
              accent={accent}
              width={isStory ? 520 : 360}
              height={isStory ? 520 : 360}
              isCyber
            />

            <h2 style={{
              fontSize: isStory ? '32px' : '24px',
              fontWeight: 800,
              textAlign: 'center',
              marginTop: '20px',
              marginBottom: 0,
              color: '#ffffff',
            }}>
              {productName}
            </h2>

            {/* Holographic Spec Badges */}
            {benefits && benefits.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px', marginTop: '16px' }}>
                {benefits.slice(0, 3).map((b, i) => (
                  <span key={i} style={{
                    fontSize: isStory ? '16px' : '13px',
                    fontWeight: 700,
                    color: '#22d3ee',
                    background: 'rgba(15, 23, 42, 0.75)',
                    border: '1px solid rgba(6, 182, 212, 0.4)',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    fontFamily: 'monospace',
                  }}>
                    [ {b} ]
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* BOTTOM: NEON PRICE & HIGH-TECH GRADIENT CTA */}
          <div style={{
            display: 'flex',
            flexDirection: isStory ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
            marginTop: '16px',
            background: 'rgba(15, 23, 42, 0.65)',
            border: '1.5px solid rgba(6, 182, 212, 0.35)',
            borderRadius: '18px',
            padding: isStory ? '24px' : '16px 28px',
            boxShadow: '0 10px 40px rgba(0,0,0,0.6)',
          }}>
            <div style={{ textAlign: isStory ? 'center' : 'left' }}>
              {orig > 0 && (
                <div style={{
                  fontSize: isStory ? '24px' : '18px',
                  fontWeight: 600,
                  color: 'rgba(255,255,255,0.4)',
                  textDecoration: 'line-through',
                  fontFamily: 'monospace',
                }}>
                  {formatPrice(orig)}
                </div>
              )}
              <div style={{
                fontSize: isStory ? '64px' : '46px',
                fontWeight: 900,
                color: '#22d3ee',
                textShadow: '0 0 30px rgba(6, 182, 212, 0.7)',
                fontFamily: 'monospace',
              }}>
                [ {formatPrice(disc)} ]
              </div>
            </div>

            <div style={{
              background: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 50%, #8b5cf6 100%)',
              border: '1px solid rgba(56, 189, 248, 0.7)',
              color: '#ffffff',
              padding: isStory ? '22px 0' : '16px 36px',
              borderRadius: '12px',
              fontSize: isStory ? '26px' : '19px',
              fontWeight: 800,
              letterSpacing: '3px',
              textAlign: 'center',
              boxShadow: '0 0 35px rgba(6, 182, 212, 0.5)',
              width: isStory ? '100%' : 'auto',
              boxSizing: 'border-box',
            }}>
              {cta} ▸
            </div>
          </div>
        </>
      )}

      {/* FOOTER */}
      {storeInfo?.shopName && (
        <div style={{
          marginTop: '16px',
          textAlign: 'center',
          fontSize: '12px',
          fontWeight: 700,
          color: 'rgba(6, 182, 212, 0.6)',
          letterSpacing: '2px',
          fontFamily: 'monospace',
        }}>
          AUTHENTICATED STORE // {storeInfo.shopName.toUpperCase()}
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// MAIN ADVERTISEMENT COMPOSITOR COMPONENT
// ════════════════════════════════════════════════════════════════════════════
const AdvertisementCompositor = forwardRef(({ data, bgLoaded, onBgLoad, onBgError }, ref) => {
  const [internalBgLoaded, setInternalBgLoaded] = useState(false);
  const [_internalBgError, setInternalBgError] = useState(false);
  const [imgUseCors, setImgUseCors] = useState(true);
  const posterImageUrl = data?.posterImageUrl;

  // Reset image loading flags whenever posterImageUrl changes
  useEffect(() => {
    setInternalBgLoaded(false);
    setInternalBgError(false);
    setImgUseCors(true);
  }, [posterImageUrl]);

  if (!data) return null;

  const {
    productName = 'Featured Product',
    brand,
    category,
    dbImageUrl: directDbImageUrl,
    imageUrl: directImageUrl,
    prodImage: directProdImage,
    productImage: directProductImage,
    mainImage: directMainImage,
    images: directImages,
    originalPrice,
    discountPercentage,
    discountAmount,
    discountedPrice,
    campaignType: _campaignType,
    headline = 'SPECIAL OFFER',
    subheadline,
    offerText,
    promotionalLabel,
    cta = 'SHOP NOW',
    benefits = [],
    aspectStyle = 'square',
    layoutStyle = 'hero-center',
    imageStyle = 'commercial studio product photography',
    designVariation = 0,
    storeInfo,
  } = data;

  // Resolve style and design configuration
  const currentDesignVariation = Number(designVariation) || 0;
  const styleConfig = getDesignVariation(imageStyle, currentDesignVariation);

  // Resolve product image with comprehensive fallback priority
  const dbImageUrl =
    directDbImageUrl ||
    directImageUrl ||
    directProdImage ||
    directProductImage ||
    directMainImage ||
    (Array.isArray(directImages) && directImages.length > 0 ? directImages[0] : null) ||
    null;

  const aspect = (aspectStyle || 'square').toLowerCase();

  // Standard Canonical Dimensions (1080x1080, 1080x1920, 1920x1080)
  const DIMENSIONS = {
    square:    { width: 1080, height: 1080 },
    story:     { width: 1080, height: 1920 },
    landscape: { width: 1920, height: 1080 },
  };

  const dim = DIMENSIONS[aspect] || DIMENSIONS.square;

  // Normalized Layout Style (default: 'hero-center', or 'dual_spotlight' for multi-product)
  const SINGLE_LAYOUTS = ['hero-center', 'modern-split', 'minimal-luxury', 'bold-promo', 'cyber-glass'];
  const DUAL_LAYOUTS = [
    'dual_spotlight',
    'side_by_side_combo',
    'premium_festival_bundle',
    'split_editorial',
    'product_combo_spotlight',
  ];
  const isMultiProduct = Boolean(data.isMultiProduct && Array.isArray(data.products) && data.products.length > 1);
  const rawLayout = (layoutStyle || (isMultiProduct ? 'dual_spotlight' : 'hero-center')).toLowerCase().trim();
  const layout = isMultiProduct
    ? (DUAL_LAYOUTS.includes(rawLayout) ? rawLayout : 'dual_spotlight')
    : (SINGLE_LAYOUTS.includes(rawLayout) ? rawLayout : 'hero-center');

  // Category Color Accent
  const accent = getCategoryAccent(category);

  // Compute final discounted price & offer text if missing
  let computedDiscountedPrice = discountedPrice;
  if (computedDiscountedPrice == null && originalPrice > 0) {
    if (discountPercentage) {
      computedDiscountedPrice = calculateDiscountedPrice(originalPrice, discountPercentage);
    } else if (discountAmount) {
      computedDiscountedPrice = calculateFlatDiscountPrice(originalPrice, discountAmount);
    }
  }

  let computedOfferText = offerText;
  if (!computedOfferText) {
    if (discountPercentage) {
      computedOfferText = `${discountPercentage}% OFF`;
    } else if (discountAmount) {
      computedOfferText = `SAVE ${formatPrice(discountAmount)}`;
    }
  }

  // Common Layout Props
  const layoutProps = {
    data,
    aspect,
    _dim: dim,
    productName,
    brand,
    category,
    dbImageUrl,
    originalPrice,
    discountedPrice: computedDiscountedPrice,
    headline,
    subheadline,
    offerText: computedOfferText,
    promotionalLabel,
    cta,
    benefits,
    storeInfo,
    accent,
    imageStyle,
    designVariation: currentDesignVariation,
    styleConfig,
  };

  // Determine if background image is active
  const isBgReady = bgLoaded || internalBgLoaded;

  // Overlay gradient tailored for text contrast per layout and style
  const getOverlayGradient = () => {
    if (layout === 'hero-center') {
      return 'linear-gradient(180deg, rgba(5,7,14,0.75) 0%, rgba(5,7,14,0.3) 30%, rgba(5,7,14,0.35) 60%, rgba(5,7,14,0.88) 100%)';
    }
    if (layout === 'modern-split') {
      if (aspect === 'story') {
        return 'linear-gradient(180deg, rgba(5,7,14,0.35) 0%, rgba(5,7,14,0.5) 45%, rgba(5,7,14,0.85) 75%, rgba(5,7,14,0.92) 100%)';
      }
      return 'linear-gradient(90deg, rgba(5,7,14,0.9) 0%, rgba(5,7,14,0.7) 45%, rgba(5,7,14,0.2) 75%, rgba(5,7,14,0.65) 100%)';
    }
    if (layout === 'minimal-luxury') {
      return 'radial-gradient(ellipse at center, rgba(8,8,12,0.25) 0%, rgba(4,4,6,0.75) 100%)';
    }
    if (layout === 'bold-promo') {
      return 'linear-gradient(180deg, rgba(20,5,5,0.82) 0%, rgba(10,3,3,0.3) 35%, rgba(10,3,3,0.4) 65%, rgba(15,4,4,0.9) 100%)';
    }
    // cyber-glass
    return 'linear-gradient(135deg, rgba(10,15,30,0.75) 0%, rgba(8,12,24,0.45) 50%, rgba(5,8,18,0.85) 100%)';
  };

  return (
    <div
      ref={ref}
      className="ad-compositor"
      data-layout={layout}
      data-aspect={aspect}
      data-style={imageStyle}
      data-design={currentDesignVariation}
      style={{
        position: 'relative',
        width: `${dim.width}px`,
        height: `${dim.height}px`,
        overflow: 'hidden',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        color: '#ffffff',
        flexShrink: 0,
        backgroundColor: '#07090e',
      }}
    >
      {/* ─── LAYER 1: Zero-Buffering Procedural Studio Backdrop ─── */}
      <ProceduralBackdrop
        layout={layout}
        aspect={aspect}
        accent={accent}
        dim={dim}
        imageStyle={imageStyle}
        designVariation={currentDesignVariation}
        styleConfig={styleConfig}
      />

      {/* ─── LAYER 2: AI Poster Image Layer (with smooth crossfade) ─── */}
      {posterImageUrl && (
        <img
          src={posterImageUrl}
          alt=""
          {...(imgUseCors ? { crossOrigin: 'anonymous' } : {})}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            zIndex: 2,
            opacity: isBgReady ? 1 : 0,
            transition: 'opacity 0.6s ease',
          }}
          onLoad={(e) => {
            setInternalBgLoaded(true);
            if (onBgLoad) onBgLoad(e);
          }}
          onError={(e) => {
            if (imgUseCors) {
              setImgUseCors(false); // Retry without CORS attribute if server blocks CORS
            } else {
              setInternalBgError(true);
              if (onBgError) onBgError(e);
            }
          }}
        />
      )}

      {/* ─── LAYER 3: Dark Contrast Overlay for Readability ─── */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 3,
          background: getOverlayGradient(),
          pointerEvents: 'none',
        }}
      />

      {/* ─── LAYER 4: Selected High-Converting Layout Renderer ─── */}
      {layout === 'hero-center' && renderHeroCenter(layoutProps)}
      {layout === 'modern-split' && renderModernSplit(layoutProps)}
      {layout === 'minimal-luxury' && renderMinimalLuxury(layoutProps)}
      {layout === 'bold-promo' && renderBoldPromo(layoutProps)}
      {layout === 'cyber-glass' && renderCyberGlass(layoutProps)}
      {layout === 'dual_spotlight' && renderDualSpotlight(layoutProps)}
      {layout === 'side_by_side_combo' && renderSideBySideCombo(layoutProps)}
      {layout === 'premium_festival_bundle' && renderPremiumFestivalBundle(layoutProps)}
      {layout === 'split_editorial' && renderSplitEditorial(layoutProps)}
      {layout === 'product_combo_spotlight' && renderProductComboSpotlight(layoutProps)}
    </div>
  );
});

AdvertisementCompositor.displayName = 'AdvertisementCompositor';
export default AdvertisementCompositor;
