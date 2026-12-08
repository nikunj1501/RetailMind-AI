import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowDownRight } from 'lucide-react';
import {
  ContourTopographyPattern,
  BarcodeWaveformPattern,
  SupplyChainMeshPattern,
  ConcentricGyroscopicPattern
} from './Patterns';

export default function HeroSection({ onLaunchApp, onExplorePlatform }) {
  const handleScrollToPlatform = () => {
    const el = document.getElementById('platform');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else if (onExplorePlatform) {
      onExplorePlatform();
    }
  };

  return (
    <section className="relative pt-12 pb-24 md:pt-20 md:pb-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-hidden">

      {/* ── Monochromatic Concentric Vortex & GPU-Friendly Ambient Aura ── */}
      <div 
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[850px] sm:w-[1150px] lg:w-[1400px] h-[850px] sm:h-[1150px] lg:h-[1400px] pointer-events-none -z-10 select-none overflow-hidden"
        style={{ contain: 'paint layout size' }}
      >
        {/* Soft Ambient Radiance Aura via Shader Gradient (zero-lag replacement for blur filters) */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 28%, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 40%, transparent 68%)'
          }}
        />

        {/* Concentric Rotating Orbital Rings running on GPU compositor thread */}
        <div className="w-full h-full relative flex items-center justify-center opacity-65 transform-gpu animate-spin-slow pointer-events-none">
          {/* Ring 1 - Outer */}
          <div className="absolute inset-0 rounded-full border border-white/[0.08]" />

          {/* Ring 2 - Dashed Orbit */}
          <div className="absolute inset-16 sm:inset-28 rounded-full border border-dashed border-white/[0.12]" />

          {/* Ring 3 - Solid Highlight Orbit */}
          <div className="absolute inset-32 sm:inset-56 rounded-full border border-white/[0.10]" />

          {/* Ring 4 - Inner High-Density Orbit */}
          <div className="absolute inset-48 sm:inset-84 rounded-full border border-dashed border-white/[0.14]" />

          {/* Ring 5 - Core Orbit */}
          <div className="absolute inset-64 sm:inset-112 rounded-full border border-white/[0.18]" />

          {/* Orbital Satellites / Nodes */}
          <div className="absolute top-12 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_12px_#fff]" />
          <div className="absolute bottom-28 left-1/3 w-2 h-2 rounded-full bg-zinc-400" />
          <div className="absolute top-1/3 right-16 w-2 h-2 rounded-full bg-zinc-300" />
        </div>
      </div>

      {/* Grid Pattern Mask for Depth */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:4.5rem_4.5rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_20%,#000_70%,transparent_100%)] pointer-events-none -z-10" />

      {/* ── Main Hero Editorial Content ── */}
      <div className="text-center max-w-4xl mx-auto pt-6 sm:pt-10">

        {/* Large Editorial Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="font-serif text-4xl sm:text-6xl md:text-7xl lg:text-[80px] font-normal tracking-tight text-white leading-[1.06] text-balance transform-gpu will-change-transform"
        >
          Run your retail business.{' '}
          <span className="italic block mt-1.5 bg-gradient-to-b from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
            Make decisions with confidence.
          </span>
        </motion.h1>

        {/* Supporting Narrative */}
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="mt-7 text-base sm:text-lg md:text-xl text-zinc-300 max-w-2xl mx-auto font-normal leading-relaxed text-balance transform-gpu will-change-transform"
        >
          RetailMind AI brings your inventory, billing, purchasing, customers, and reports together in one clear system.
        </motion.p>

        {/* Action CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 transform-gpu will-change-transform"
        >
          <button
            onClick={() => onLaunchApp('register')}
            type="button"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full text-sm font-semibold bg-white text-black hover:bg-zinc-200 transition-all shadow-[0_0_35px_rgba(255,255,255,0.25)] hover:shadow-[0_0_50px_rgba(255,255,255,0.4)] active:scale-98 cursor-pointer group"
          >
            <span>Get started</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>

          <button
            onClick={handleScrollToPlatform}
            type="button"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-sm font-medium text-white bg-zinc-900/90 hover:bg-zinc-800 border border-white/15 hover:border-white/30 transition-all cursor-pointer"
          >
            <span>See the platform</span>
            <ArrowDownRight className="w-4 h-4 text-zinc-400" />
          </button>
        </motion.div>

      </div>

      {/* ── 4 Procedural Pattern Architecture Cards (Monochrome Generative Vectors) ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="mt-14 max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 transform-gpu will-change-transform"
      >
        <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-zinc-900 group shadow-lg hover:border-white/40 transition-all duration-300 transform-gpu">
          <div className="h-52 w-full overflow-hidden bg-[#0A0A0A]">
            <ContourTopographyPattern />
          </div>
          <div className="p-4 bg-zinc-950/95 border-t border-white/10">
            <h4 className="text-sm font-bold text-white">Stock levels you can trust</h4>
            <p className="text-xs text-zinc-400 mt-1">Track every aisle and get alerts before an item runs out.</p>
          </div>
        </div>

        <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-zinc-900 group shadow-lg hover:border-white/40 transition-all duration-300 transform-gpu">
          <div className="h-52 w-full overflow-hidden bg-[#0A0A0A]">
            <BarcodeWaveformPattern />
          </div>
          <div className="p-4 bg-zinc-950/95 border-t border-white/10">
            <h4 className="text-sm font-bold text-white">Fast, reliable checkout</h4>
            <p className="text-xs text-zinc-400 mt-1">Scan items in seconds and split payments across cash, card, or UPI.</p>
          </div>
        </div>

        <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-zinc-900 group shadow-lg hover:border-white/40 transition-all duration-300 transform-gpu">
          <div className="h-52 w-full overflow-hidden bg-[#0A0A0A]">
            <SupplyChainMeshPattern />
          </div>
          <div className="p-4 bg-zinc-950/95 border-t border-white/10">
            <h4 className="text-sm font-bold text-white">Deliveries you can follow</h4>
            <p className="text-xs text-zinc-400 mt-1">Track each shipment from supplier dispatch to your receiving dock.</p>
          </div>
        </div>

        <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-zinc-900 group shadow-lg hover:border-white/40 transition-all duration-300 transform-gpu">
          <div className="h-52 w-full overflow-hidden bg-[#0A0A0A]">
            <ConcentricGyroscopicPattern />
          </div>
          <div className="p-4 bg-zinc-950/95 border-t border-white/10">
            <h4 className="text-sm font-bold text-white">Approvals stay with your team</h4>
            <p className="text-xs text-zinc-400 mt-1">Important changes always need a manager's sign-off.</p>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
