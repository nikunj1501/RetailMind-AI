import React, { useState } from 'react';
import { formatPrice } from '../utils/advertisementUtils';

function ProductImageFrame({ product, accent, size, frameStyle = 'studio' }) {
  const [useCors, setUseCors] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);
  const src = product?.dbImageUrl || product?.imageUrl || '';

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: frameStyle === 'circle' ? '50%' : '28px',
        background:
          frameStyle === 'podium'
            ? 'radial-gradient(circle at 45% 35%, rgba(255,255,255,0.96) 0%, rgba(241,245,249,0.92) 65%, rgba(226,232,240,0.88) 100%)'
            : 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.97) 0%, rgba(248,250,252,0.94) 70%, rgba(226,232,240,0.9) 100%)',
        border: `2px solid ${accent.primary}55`,
        boxShadow: `0 24px 60px rgba(0,0,0,0.55), 0 0 40px ${accent.darkGlow}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: `${Math.round(size * 0.08)}px`,
        boxSizing: 'border-box',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {src && !imgFailed ? (
        <img
          src={src}
          alt={product?.name || 'Product'}
          {...(useCors ? { crossOrigin: 'anonymous' } : {})}
          onError={() => {
            if (useCors) setUseCors(false);
            else setImgFailed(true);
          }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            filter: 'drop-shadow(0 14px 24px rgba(0,0,0,0.28))',
          }}
        />
      ) : (
        <div
          style={{
            textAlign: 'center',
            color: '#334155',
            fontWeight: 700,
            fontSize: '18px',
            padding: '12px',
          }}
        >
          {product?.name || 'Product'}
        </div>
      )}
    </div>
  );
}

function ComboPriceBar({ comboPricing, offerText, accent, compact = false }) {
  const original = comboPricing?.originalComboPrice || 0;
  const finalPrice = comboPricing?.finalComboPrice ?? original;
  const savings = comboPricing?.savingsAmount || 0;
  const hasDiscount = savings > 0 && finalPrice < original;

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: compact ? '18px' : '26px',
        padding: compact ? '14px 26px' : '18px 34px',
        borderRadius: '20px',
        background: 'rgba(10, 14, 26, 0.86)',
        border: `1.5px solid ${accent.primary}66`,
        boxShadow: `0 16px 40px rgba(0,0,0,0.45), 0 0 30px ${accent.darkGlow}`,
      }}
    >
      {hasDiscount && (
        <div style={{ textAlign: 'left' }}>
          <div style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '1.5px', color: '#94a3b8', textTransform: 'uppercase' }}>
            Combo MRP
          </div>
          <div style={{ fontSize: compact ? '24px' : '28px', fontWeight: 600, color: '#94a3b8', textDecoration: 'line-through' }}>
            {formatPrice(original)}
          </div>
        </div>
      )}

      <div style={{ textAlign: 'left' }}>
        <div style={{ fontSize: '13px', fontWeight: 800, letterSpacing: '1.5px', color: accent.secondary, textTransform: 'uppercase' }}>
          {hasDiscount ? 'Combo Offer Price' : 'Combo Price'}
        </div>
        <div style={{ fontSize: compact ? '40px' : '48px', fontWeight: 900, color: '#ffffff', lineHeight: 1.05 }}>
          {formatPrice(finalPrice)}
        </div>
      </div>

      {offerText && (
        <div
          style={{
            padding: compact ? '10px 18px' : '12px 22px',
            borderRadius: '14px',
            background: `linear-gradient(135deg, ${accent.primary}, ${accent.secondary})`,
            color: '#05070d',
            fontSize: compact ? '18px' : '22px',
            fontWeight: 900,
            letterSpacing: '1px',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          {offerText}
        </div>
      )}
    </div>
  );
}

function StoreFooter({ storeInfo, cta, accent, compact = false }) {
  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: storeInfo?.shopName ? 'space-between' : 'center',
        gap: '20px',
      }}
    >
      {storeInfo?.shopName && (
        <div style={{ textAlign: 'left' }}>
          <div style={{ fontSize: compact ? '18px' : '20px', fontWeight: 800, color: '#ffffff', letterSpacing: '0.5px' }}>
            {storeInfo.shopName}
          </div>
          {(storeInfo.phone || storeInfo.tagline) && (
            <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.65)', marginTop: '2px' }}>
              {storeInfo.tagline || storeInfo.phone}
            </div>
          )}
        </div>
      )}

      <div
        style={{
          padding: compact ? '16px 36px' : '18px 44px',
          borderRadius: '999px',
          background: '#ffffff',
          color: '#05070d',
          fontSize: compact ? '20px' : '22px',
          fontWeight: 900,
          letterSpacing: '1.5px',
          textTransform: 'uppercase',
          boxShadow: `0 12px 32px rgba(255,255,255,0.22), 0 0 24px ${accent.glow}`,
          whiteSpace: 'nowrap',
        }}
      >
        {cta || 'SHOP THE COMBO NOW'}
      </div>
    </div>
  );
}

function computeCardSize(count, aspect) {
  if (aspect === 'story') {
    if (count <= 2) return 360;
    if (count === 3) return 270;
    return 240;
  }
  if (aspect === 'landscape') {
    if (count <= 2) return 380;
    if (count === 3) return 310;
    return 250;
  }
  // square 1080x1080
  if (count <= 2) return 340;
  if (count === 3) return 260;
  return 220;
}

/**
 * 1. DUAL SPOTLIGHT
 */
export function renderDualSpotlight({ data = {}, aspect, accent }) {
  const products = data?.products || [];
  const count = products.length;
  const isStory = aspect === 'story';
  const isLandscape = aspect === 'landscape';
  const imgSize = computeCardSize(count, aspect);

  return (
    <div
      style={{
        position: 'relative',
        zIndex: 5,
        width: '100%',
        height: '100%',
        padding: isStory ? '64px 54px' : isLandscape ? '48px 68px' : '54px 56px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        textAlign: 'center',
      }}
    >
      {/* Top Header */}
      <div style={{ maxWidth: isLandscape ? '1300px' : '940px' }}>
        <div
          style={{
            display: 'inline-block',
            padding: '8px 20px',
            borderRadius: '999px',
            background: `${accent.primary}25`,
            border: `1px solid ${accent.primary}66`,
            color: accent.secondary,
            fontSize: '15px',
            fontWeight: 800,
            letterSpacing: '2.5px',
            textTransform: 'uppercase',
            marginBottom: '14px',
          }}
        >
          {data.promotionalLabel || 'COMBO DEAL'}
        </div>
        <h1
          style={{
            margin: 0,
            fontSize: isStory ? '62px' : isLandscape ? '56px' : '56px',
            fontWeight: 900,
            lineHeight: 1.06,
            letterSpacing: '-0.02em',
            color: '#ffffff',
            textShadow: '0 8px 30px rgba(0,0,0,0.65)',
          }}
        >
          {data.headline}
        </h1>
        <p style={{ margin: '10px 0 0 0', fontSize: isStory ? '24px' : '21px', color: 'rgba(255,255,255,0.8)', fontWeight: 500 }}>
          {data.subheadline}
        </p>
      </div>

      {/* Center Products + Central Discount Badge */}
      <div
        style={{
          display: 'flex',
          flexWrap: count > 3 ? 'wrap' : 'nowrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: count === 2 ? (isLandscape ? '44px' : '24px') : '24px',
          width: '100%',
          position: 'relative',
        }}
      >
        {products.map((prod, idx) => (
          <React.Fragment key={prod.productId || idx}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', maxWidth: `${imgSize + 30}px` }}>
              <ProductImageFrame product={prod} accent={accent} size={imgSize} frameStyle="studio" />
              <div
                style={{
                  marginTop: '14px',
                  fontSize: count > 2 ? '18px' : '21px',
                  fontWeight: 800,
                  color: '#ffffff',
                  lineHeight: 1.25,
                }}
              >
                {prod.name}
              </div>
              {prod.originalPrice > 0 && (
                <div style={{ marginTop: '4px', fontSize: '18px', fontWeight: 700, color: accent.secondary }}>
                  {formatPrice(prod.originalPrice)}
                </div>
              )}
            </div>

            {count === 2 && idx === 0 && (
              <div
                style={{
                  width: '116px',
                  height: '116px',
                  borderRadius: '50%',
                  background: `linear-gradient(135deg, ${accent.primary}, ${accent.secondary})`,
                  color: '#05070d',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 900,
                  boxShadow: `0 16px 40px ${accent.glow}`,
                  border: '4px solid rgba(255,255,255,0.85)',
                  flexShrink: 0,
                  zIndex: 8,
                }}
              >
                <span style={{ fontSize: data.offerText ? '22px' : '32px', lineHeight: 1.05, textAlign: 'center', padding: '0 8px' }}>
                  {data.offerText || '+'}
                </span>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Bottom Combo Pricing & CTA */}
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
        <ComboPriceBar comboPricing={data.comboPricing} offerText={data.offerText} accent={accent} compact={isLandscape} />
        <StoreFooter storeInfo={data.storeInfo} cta={data.cta} accent={accent} compact={isLandscape} />
      </div>
    </div>
  );
}

/**
 * 2. SIDE-BY-SIDE COMBO
 */
export function renderSideBySideCombo({ data = {}, aspect, accent }) {
  const products = data?.products || [];
  const count = products.length;
  const isStory = aspect === 'story';
  const isLandscape = aspect === 'landscape';
  const imgSize = computeCardSize(count, aspect) - 30;

  return (
    <div
      style={{
        position: 'relative',
        zIndex: 5,
        width: '100%',
        height: '100%',
        padding: isStory ? '60px 48px' : isLandscape ? '44px 64px' : '48px 52px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <div style={{ textAlign: 'center', width: '100%' }}>
        <div style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '3px', color: accent.secondary, textTransform: 'uppercase' }}>
          {data.promotionalLabel || 'SIDE-BY-SIDE COMBO'}
        </div>
        <h1 style={{ margin: '8px 0 0 0', fontSize: isStory ? '58px' : '50px', fontWeight: 900, color: '#ffffff', lineHeight: 1.08 }}>
          {data.headline}
        </h1>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: count === 2 ? 'repeat(2, minmax(0, 1fr))' : count === 3 ? 'repeat(3, minmax(0, 1fr))' : 'repeat(2, minmax(0, 1fr))',
          gap: '24px',
          width: '100%',
          maxWidth: isLandscape ? '1500px' : '960px',
        }}
      >
        {products.map((prod, idx) => (
          <div
            key={prod.productId || idx}
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: `1.5px solid ${accent.primary}44`,
              borderRadius: '28px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              backdropFilter: 'blur(12px)',
            }}
          >
            <ProductImageFrame product={prod} accent={accent} size={imgSize} frameStyle="studio" />
            <div style={{ marginTop: '16px', fontSize: '21px', fontWeight: 800, color: '#ffffff', lineHeight: 1.25 }}>
              {prod.name}
            </div>
            <div style={{ marginTop: '8px', display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              {prod.discountedPrice != null && prod.discountedPrice < prod.originalPrice ? (
                <>
                  <span style={{ fontSize: '17px', color: '#94a3b8', textDecoration: 'line-through' }}>
                    {formatPrice(prod.originalPrice)}
                  </span>
                  <span style={{ fontSize: '24px', fontWeight: 900, color: '#34d399' }}>
                    {formatPrice(prod.discountedPrice)}
                  </span>
                </>
              ) : (
                <span style={{ fontSize: '22px', fontWeight: 800, color: accent.secondary }}>
                  {formatPrice(prod.originalPrice)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px' }}>
        <ComboPriceBar comboPricing={data.comboPricing} offerText={data.offerText} accent={accent} compact={isLandscape} />
        <StoreFooter storeInfo={data.storeInfo} cta={data.cta} accent={accent} compact={isLandscape} />
      </div>
    </div>
  );
}

/**
 * 3. PREMIUM FESTIVAL BUNDLE
 */
export function renderPremiumFestivalBundle({ data = {}, aspect, accent }) {
  const products = data?.products || [];
  const count = products.length;
  const isStory = aspect === 'story';
  const isLandscape = aspect === 'landscape';
  const imgSize = computeCardSize(count, aspect) - 10;

  return (
    <div
      style={{
        position: 'relative',
        zIndex: 5,
        width: '100%',
        height: '100%',
        padding: isStory ? '64px 48px' : isLandscape ? '44px 68px' : '50px 54px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        textAlign: 'center',
      }}
    >
      <div>
        <div
          style={{
            display: 'inline-block',
            padding: '8px 24px',
            borderRadius: '999px',
            background: 'linear-gradient(90deg, rgba(245,158,11,0.28), rgba(234,88,12,0.28))',
            border: '1.5px solid rgba(251,191,36,0.65)',
            color: '#fcd34d',
            fontSize: '15px',
            fontWeight: 900,
            letterSpacing: '2.5px',
            textTransform: 'uppercase',
            marginBottom: '12px',
          }}
        >
          {data.promotionalLabel || 'FESTIVAL BUNDLE'}
        </div>
        <h1 style={{ margin: 0, fontSize: isStory ? '60px' : '54px', fontWeight: 900, color: '#ffffff', lineHeight: 1.06 }}>
          {data.headline}
        </h1>
        <p style={{ margin: '8px 0 0 0', fontSize: '21px', color: 'rgba(255,255,255,0.82)' }}>{data.subheadline}</p>
      </div>

      {/* Unified Podium Stage */}
      <div
        style={{
          width: '100%',
          maxWidth: isLandscape ? '1460px' : '940px',
          padding: '32px 28px',
          borderRadius: '36px',
          background: 'radial-gradient(ellipse at 50% 20%, rgba(251,191,36,0.16) 0%, rgba(15,23,42,0.78) 70%)',
          border: '2px solid rgba(251,191,36,0.38)',
          boxShadow: '0 30px 70px rgba(0,0,0,0.65)',
          display: 'flex',
          flexWrap: count > 3 ? 'wrap' : 'nowrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '28px',
        }}
      >
        {products.map((prod, idx) => (
          <div key={prod.productId || idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', maxWidth: `${imgSize + 20}px` }}>
            <ProductImageFrame product={prod} accent={{ ...accent, primary: '#f59e0b', secondary: '#fcd34d' }} size={imgSize} frameStyle="podium" />
            <div style={{ marginTop: '14px', fontSize: '20px', fontWeight: 800, color: '#ffffff', lineHeight: 1.25 }}>
              {prod.name}
            </div>
            <div style={{ marginTop: '4px', fontSize: '17px', fontWeight: 700, color: '#fcd34d' }}>
              {formatPrice(prod.originalPrice)}
            </div>
          </div>
        ))}
      </div>

      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px' }}>
        <ComboPriceBar comboPricing={data.comboPricing} offerText={data.offerText} accent={{ ...accent, primary: '#f59e0b', secondary: '#fcd34d' }} compact={isLandscape} />
        <StoreFooter storeInfo={data.storeInfo} cta={data.cta} accent={accent} compact={isLandscape} />
      </div>
    </div>
  );
}

/**
 * 4. SPLIT EDITORIAL
 */
export function renderSplitEditorial({ data = {}, aspect, accent }) {
  const products = data?.products || [];
  const count = products.length;
  const isStory = aspect === 'story';
  const isLandscape = aspect === 'landscape';
  const imgSize = isStory ? 260 : isLandscape ? 320 : 250;

  return (
    <div
      style={{
        position: 'relative',
        zIndex: 5,
        width: '100%',
        height: '100%',
        padding: isStory ? '60px 48px' : '52px 60px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: isStory ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '40px',
      }}
    >
      {/* Left/Top Editorial Copy Zone */}
      <div
        style={{
          flex: isStory ? '0 0 auto' : '1 1 46%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: isStory ? 'center' : 'flex-start',
          textAlign: isStory ? 'center' : 'left',
          gap: '18px',
        }}
      >
        <div
          style={{
            padding: '7px 18px',
            borderRadius: '999px',
            background: `${accent.primary}28`,
            border: `1px solid ${accent.primary}66`,
            color: accent.secondary,
            fontSize: '14px',
            fontWeight: 800,
            letterSpacing: '2px',
            textTransform: 'uppercase',
          }}
        >
          {data.promotionalLabel || 'EDITORIAL COMBO'}
        </div>

        <h1 style={{ margin: 0, fontSize: isStory ? '54px' : isLandscape ? '62px' : '50px', fontWeight: 900, color: '#ffffff', lineHeight: 1.05 }}>
          {data.headline}
        </h1>

        <p style={{ margin: 0, fontSize: '21px', color: 'rgba(255,255,255,0.8)', lineHeight: 1.4 }}>
          {data.subheadline}
        </p>

        <ComboPriceBar comboPricing={data.comboPricing} offerText={data.offerText} accent={accent} compact />

        <div style={{ width: '100%', paddingTop: '8px' }}>
          <StoreFooter storeInfo={data.storeInfo} cta={data.cta} accent={accent} compact />
        </div>
      </div>

      {/* Right/Bottom Product Showcase Zone */}
      <div
        style={{
          flex: isStory ? '1 1 auto' : '1 1 54%',
          display: 'flex',
          flexDirection: count <= 2 && !isStory ? 'column' : 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '22px',
        }}
      >
        {products.map((prod, idx) => (
          <div
            key={prod.productId || idx}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '18px',
              background: 'rgba(255,255,255,0.06)',
              border: `1px solid ${accent.primary}44`,
              borderRadius: '24px',
              padding: '16px 20px',
              width: count <= 2 && !isStory ? '100%' : 'auto',
              boxSizing: 'border-box',
            }}
          >
            <ProductImageFrame product={prod} accent={accent} size={count <= 2 && !isStory ? 180 : imgSize - 40} frameStyle="studio" />
            <div style={{ textAlign: 'left', flex: 1 }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: accent.secondary, textTransform: 'uppercase', letterSpacing: '1px' }}>
                {prod.brand || prod.category}
              </div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#ffffff', marginTop: '4px', lineHeight: 1.25 }}>
                {prod.name}
              </div>
              <div style={{ fontSize: '19px', fontWeight: 700, color: '#e2e8f0', marginTop: '6px' }}>
                {formatPrice(prod.originalPrice)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 5. PRODUCT COMBO SPOTLIGHT
 */
export function renderProductComboSpotlight({ data = {}, aspect, accent }) {
  const products = data?.products || [];
  const count = products.length;
  const isStory = aspect === 'story';
  const isLandscape = aspect === 'landscape';
  const imgSize = computeCardSize(count, aspect);

  return (
    <div
      style={{
        position: 'relative',
        zIndex: 5,
        width: '100%',
        height: '100%',
        padding: isStory ? '64px 48px' : isLandscape ? '44px 64px' : '50px 54px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        textAlign: 'center',
      }}
    >
      <div>
        <div style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '3px', color: accent.secondary, textTransform: 'uppercase' }}>
          {data.promotionalLabel || 'CURATED BUNDLE'}
        </div>
        <h1 style={{ margin: '8px 0 0 0', fontSize: isStory ? '58px' : '54px', fontWeight: 900, color: '#ffffff', lineHeight: 1.06 }}>
          {data.headline}
        </h1>
      </div>

      {/* Overlapping / Depth Bundle Stage */}
      <div
        style={{
          display: 'flex',
          flexWrap: count > 3 ? 'wrap' : 'nowrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: count === 2 ? '16px' : '20px',
          padding: '28px',
          borderRadius: '36px',
          background: `radial-gradient(circle at 50% 50%, ${accent.primary}22 0%, rgba(15,23,42,0.5) 70%, transparent 100%)`,
          position: 'relative',
        }}
      >
        {products.map((prod, idx) => (
          <div
            key={prod.productId || idx}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              maxWidth: `${imgSize + 20}px`,
              transform: count === 2 ? (idx === 0 ? 'rotate(-2deg)' : 'rotate(2deg)') : 'none',
            }}
          >
            <ProductImageFrame product={prod} accent={accent} size={imgSize} frameStyle="circle" />
            <div style={{ marginTop: '14px', fontSize: '20px', fontWeight: 800, color: '#ffffff', lineHeight: 1.2 }}>
              {prod.name}
            </div>
            <div style={{ marginTop: '4px', fontSize: '17px', fontWeight: 700, color: accent.secondary }}>
              {formatPrice(prod.originalPrice)}
            </div>
          </div>
        ))}
      </div>

      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px' }}>
        <ComboPriceBar comboPricing={data.comboPricing} offerText={data.offerText} accent={accent} compact={isLandscape} />
        <StoreFooter storeInfo={data.storeInfo} cta={data.cta} accent={accent} compact={isLandscape} />
      </div>
    </div>
  );
}
