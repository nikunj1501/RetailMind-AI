import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Check, 
  ArrowRight, 
  ChevronRight, 
  ChevronDown
} from 'lucide-react';
import ScrollReveal from './ScrollReveal';
import { 
  ContourTopographyPattern, 
  SupplyChainMeshPattern, 
  HexagonalHoneycombLatticePattern,
  SinePulseSpectrogramPattern,
  CircuitBoardTelemetryPattern
} from './Patterns';

export default function AlternatingFeatures({ onLaunchApp }) {
  const [expandedInsight, setExpandedInsight] = useState(false);

  return (
    <div id="features" className="divide-y divide-[#E5E5E5] dark:divide-[#222222]">
      
      {/* ─────────────────────────────────────────────────────────────
          SECTION A: INVENTORY INTELLIGENCE (LIGHT / WHITE BACKGROUND)
         ───────────────────────────────────────────────────────────── */}
      <section className="py-24 sm:py-32 bg-white text-[#101010]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            
            {/* Left Content */}
            <ScrollReveal>
              <div className="max-w-xl">
                <span className="text-[11px] font-mono tracking-widest uppercase text-[#737373] bg-[#F5F5F5] px-3.5 py-1 rounded-full border border-[#E5E5E5]">
                  Inventory
                </span>
                <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#101010] mt-5 tracking-tight leading-[1.12]">
                  Know what you have.{' '}
                  <span className="italic block sm:inline text-[#555555]">
                    Anticipate what you need.
                  </span>
                </h2>
                <p className="mt-5 text-sm sm:text-base text-[#737373] leading-relaxed">
                  RetailMind AI keeps shelf stock, daily sales, incoming deliveries, and reorder alerts in one place, so you run out of fewer items and hold less unsold stock.
                </p>

                <div className="mt-8 space-y-3.5 text-xs sm:text-sm text-[#333333]">
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#F5F5F5] border border-[#E5E5E5] flex items-center justify-center shrink-0 mt-0.5 text-[#101010]">
                      <Check className="w-3 h-3" />
                    </div>
                    <span>Scan barcodes at the counter, including product variants, with tax applied automatically</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#F5F5F5] border border-[#E5E5E5] flex items-center justify-center shrink-0 mt-0.5 text-[#101010]">
                      <Check className="w-3 h-3" />
                    </div>
                    <span>Set a minimum level for each item and get alerted when stock falls below it</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#F5F5F5] border border-[#E5E5E5] flex items-center justify-center shrink-0 mt-0.5 text-[#101010]">
                      <Check className="w-3 h-3" />
                    </div>
                    <span>A permanent record of stock adjustments, write-offs, and deliveries received</span>
                  </div>
                </div>

                <div className="mt-9">
                  <button
                    onClick={() => onLaunchApp('login')}
                    type="button"
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101010] hover:text-black hover:underline cursor-pointer group"
                  >
                    <span>See inventory</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </ScrollReveal>

            {/* Right Preview with Procedural Topographic Pattern & Data HUD */}
            <ScrollReveal delay={0.15}>
              <div className="relative rounded-3xl overflow-hidden border border-[#E5E5E5] bg-[#0A0A0A] group shadow-2xl h-[380px] sm:h-[440px]">
                <ContourTopographyPattern />
              </div>
            </ScrollReveal>

          </div>
        </div>
      </section>


      {/* ─────────────────────────────────────────────────────────────
          SECTION B: CONNECTED PROCUREMENT (MAIN BLACK BACKGROUND)
         ───────────────────────────────────────────────────────────── */}
      <section className="py-24 sm:py-32 bg-[#080808] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            
            {/* Left Preview / Visual with Real Supply Chain Transit Mesh Pattern */}
            <ScrollReveal className="order-2 lg:order-1">
              <div className="space-y-6">
                <div className="relative rounded-3xl overflow-hidden border border-[#292929] bg-[#0A0A0A] group shadow-2xl h-[380px] sm:h-[440px]">
                  <SupplyChainMeshPattern />
                </div>
                
                {/* Visual Workflow Steps */}
                <div className="p-5 rounded-2xl bg-[#111111] border border-[#292929]">
                  <span className="text-[10px] text-[#A3A3A3] uppercase tracking-wider block mb-3">
                    From order to delivery
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                    <span className="px-2.5 py-1 rounded bg-[#181818] border border-[#292929]">Supplier</span>
                    <ChevronRight className="w-3 h-3 text-[#737373]" />
                    <span className="px-2.5 py-1 rounded bg-[#181818] border border-[#292929]">Purchase request</span>
                    <ChevronRight className="w-3 h-3 text-[#737373]" />
                    <span className="px-2.5 py-1 rounded bg-[#181818] border border-[#292929]">Purchase order</span>
                    <ChevronRight className="w-3 h-3 text-[#737373]" />
                    <span className="px-2.5 py-1 rounded bg-[#181818] border border-[#292929]">Shipment</span>
                    <ChevronRight className="w-3 h-3 text-[#737373]" />
                    <span className="px-2.5 py-1 rounded bg-white text-black font-semibold">Received &amp; recorded</span>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Right Content */}
            <ScrollReveal delay={0.15} className="order-1 lg:order-2">
              <div className="max-w-xl">
                <span className="text-[11px] font-mono tracking-widest uppercase text-[#A3A3A3] bg-[#141414] px-3.5 py-1 rounded-full border border-[#292929]">
                  Purchasing
                </span>
                <h2 className="font-serif text-3xl sm:text-5xl font-normal text-white mt-5 tracking-tight leading-[1.12]">
                  From supplier to shelf.{' '}
                  <span className="italic block sm:inline text-[#A3A3A3]">
                    Without the guesswork.
                  </span>
                </h2>
                <p className="mt-5 text-sm sm:text-base text-[#A3A3A3] leading-relaxed">
                  Keep your store and your suppliers on the same page. Suppliers get their own login to review purchase orders, update delivery dates, and add tracking numbers before the goods arrive.
                </p>

                <div className="mt-8 space-y-3.5 text-xs sm:text-sm text-zinc-300">
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#181818] border border-[#292929] flex items-center justify-center shrink-0 mt-0.5 text-white">
                      <Check className="w-3 h-3" />
                    </div>
                    <span>Suppliers see only their own orders, with separate logins and delivery confirmations</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#181818] border border-[#292929] flex items-center justify-center shrink-0 mt-0.5 text-white">
                      <Check className="w-3 h-3" />
                    </div>
                    <span>Follow shipments live with Delhivery, Blue Dart, and DTDC tracking</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#181818] border border-[#292929] flex items-center justify-center shrink-0 mt-0.5 text-white">
                      <Check className="w-3 h-3" />
                    </div>
                    <span>Stock is added to your records the moment a delivery is checked in</span>
                  </div>
                </div>

                <div className="mt-9">
                  <button
                    onClick={() => onLaunchApp('login')}
                    type="button"
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white hover:text-zinc-300 hover:underline cursor-pointer group"
                  >
                    <span>See purchasing</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </ScrollReveal>

          </div>
        </div>
      </section>


      {/* ─────────────────────────────────────────────────────────────
          SECTION C: BUSINESS INTELLIGENCE (LIGHT / WHITE BACKGROUND)
         ───────────────────────────────────────────────────────────── */}
      <section className="py-24 sm:py-32 bg-white text-[#101010]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            
            {/* Left Content */}
            <ScrollReveal>
              <div className="max-w-xl">
                <span className="text-[11px] font-mono tracking-widest uppercase text-[#737373] bg-[#F5F5F5] px-3.5 py-1 rounded-full border border-[#E5E5E5]">
                  Reports
                </span>
                <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#101010] mt-5 tracking-tight leading-[1.12]">
                  See the numbers.{' '}
                  <span className="italic block sm:inline text-[#555555]">
                    Understand the opportunity.
                  </span>
                </h2>
                <p className="mt-5 text-sm sm:text-base text-[#737373] leading-relaxed">
                  Reports built from your actual sales records. Follow revenue, daily orders, margins, and how each category is doing, with past results clearly separated from future estimates.
                </p>

                <div className="mt-8 grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#F5F5F5] border border-[#E5E5E5]">
                    <span className="text-[10px] uppercase text-[#737373]">Sales that happened</span>
                    <div className="text-sm font-semibold text-[#101010] mt-1">Actual records</div>
                    <p className="text-xs text-[#737373] mt-1">Checked against counter sales, tax, and invoices.</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F5F5F5] border border-[#E5E5E5]">
                    <span className="text-[10px] uppercase text-[#737373]">Estimates ahead</span>
                    <div className="text-sm font-semibold text-[#101010] mt-1">Clearly marked</div>
                    <p className="text-xs text-[#737373] mt-1">Forecasts are always shown apart from completed sales.</p>
                  </div>
                </div>

                <div className="mt-9">
                  <button
                    onClick={() => onLaunchApp('login')}
                    type="button"
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101010] hover:text-black hover:underline cursor-pointer group"
                  >
                    <span>See reports</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </ScrollReveal>

            {/* Right Preview */}
            <ScrollReveal delay={0.15}>
              <div className="relative rounded-3xl overflow-hidden border border-[#E5E5E5] bg-[#0A0A0A] group shadow-2xl h-[380px] sm:h-[440px]">
                <SinePulseSpectrogramPattern />
              </div>
            </ScrollReveal>

          </div>
        </div>
      </section>


      {/* ─────────────────────────────────────────────────────────────
          SECTION D: MACHINE LEARNING & AI INSIGHTS (BLACK BACKGROUND)
         ───────────────────────────────────────────────────────────── */}
      <section id="intelligence" className="py-24 sm:py-32 bg-[#080808] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            
            {/* Left Preview */}
            <ScrollReveal className="order-2 lg:order-1">
              <div className="space-y-4">
                <div className="relative rounded-3xl overflow-hidden border border-[#292929] bg-[#0A0A0A] group shadow-2xl h-[340px] sm:h-[380px]">
                  <CircuitBoardTelemetryPattern />
                </div>
                
                {/* Workflow Sequence */}
                <div className="p-4.5 rounded-xl bg-[#111111] border border-[#292929]">
                  <span className="text-[10px] text-[#A3A3A3] uppercase tracking-wider block mb-2.5">
                    How a recommendation is formed
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                    <span className="px-2 py-0.5 rounded bg-[#181818] border border-[#292929]">Sales data</span>
                    <ChevronRight className="w-3 h-3 text-[#737373]" />
                    <span className="px-2 py-0.5 rounded bg-[#181818] border border-[#292929]">Patterns</span>
                    <ChevronRight className="w-3 h-3 text-[#737373]" />
                    <span className="px-2 py-0.5 rounded bg-[#181818] border border-[#292929]">Forecast</span>
                    <ChevronRight className="w-3 h-3 text-[#737373]" />
                    <span className="px-2 py-0.5 rounded bg-[#181818] border border-[#292929]">Suggestion</span>
                    <ChevronRight className="w-3 h-3 text-[#737373]" />
                    <span className="px-2 py-0.5 rounded bg-white text-black font-semibold">Your approval</span>
                  </div>
                </div>

                {/* Expandable Insight Card */}
                <div className="p-4 rounded-xl bg-[#111111] border border-[#292929] cursor-pointer" onClick={() => setExpandedInsight(!expandedInsight)}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">How this suggestion works (click to expand)</span>
                    <ChevronDown className={`w-4 h-4 text-[#A3A3A3] transition-transform ${expandedInsight ? 'rotate-180' : ''}`} />
                  </div>
                  <AnimatePresence>
                    {expandedInsight && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-3 pt-3 border-t border-[#222222] text-xs text-[#A3A3A3] space-y-1.5"
                      >
                        <p>• Based on 90 days of billing data from four checkout counters.</p>
                        <p>• Compares average daily sales with holiday and festival buying patterns.</p>
                        <p>• Creates a draft purchase order only. A manager has to approve it before anything is sent.</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </ScrollReveal>

            {/* Right Content */}
            <ScrollReveal delay={0.15} className="order-1 lg:order-2">
              <div className="max-w-xl">
                <span className="text-[11px] font-mono tracking-widest uppercase text-[#A3A3A3] bg-[#141414] px-3.5 py-1 rounded-full border border-[#292929]">
                  Forecasts & suggestions
                </span>
                <h2 className="font-serif text-3xl sm:text-5xl font-normal text-white mt-5 tracking-tight leading-[1.12]">
                  From past sales{' '}
                  <span className="italic block sm:inline text-[#A3A3A3]">
                    to better decisions.
                  </span>
                </h2>
                <p className="mt-5 text-sm sm:text-base text-[#A3A3A3] leading-relaxed">
                  Use your own sales history to plan purchases more sensibly. RetailMind AI flags items at risk of running out, suppliers who deliver late, and products with healthier margins — and shows the numbers behind each one.
                </p>

                <div className="mt-8 space-y-3.5 text-xs sm:text-sm text-zinc-300">
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#181818] border border-[#292929] flex items-center justify-center shrink-0 mt-0.5 text-white">
                      <Check className="w-3 h-3" />
                    </div>
                    <span>Every forecast shows the sales figures it was based on</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#181818] border border-[#292929] flex items-center justify-center shrink-0 mt-0.5 text-white">
                      <Check className="w-3 h-3" />
                    </div>
                    <span>Supplier ratings built on delivery time, order accuracy, and damaged stock</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#181818] border border-[#292929] flex items-center justify-center shrink-0 mt-0.5 text-white">
                      <Check className="w-3 h-3" />
                    </div>
                    <span>Nothing is applied on its own — your team reviews every suggestion</span>
                  </div>
                </div>

                <div className="mt-9">
                  <button
                    onClick={() => onLaunchApp('login')}
                    type="button"
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white hover:text-zinc-300 hover:underline cursor-pointer group"
                  >
                    <span>See suggestions</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </ScrollReveal>

          </div>
        </div>
      </section>


      {/* ─────────────────────────────────────────────────────────────
          SECTION E: AI MARKETING & FESTIVALS (LIGHT / WHITE BACKGROUND)
         ───────────────────────────────────────────────────────────── */}
      <section className="py-24 sm:py-32 bg-white text-[#101010]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            
            {/* Left Content */}
            <ScrollReveal>
              <div className="max-w-xl">
                <span className="text-[11px] font-mono tracking-widest uppercase text-[#737373] bg-[#F5F5F5] px-3.5 py-1 rounded-full border border-[#E5E5E5]">
                  Seasonal campaigns
                </span>
                <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#101010] mt-5 tracking-tight leading-[1.12]">
                  Make every campaign{' '}
                  <span className="italic block sm:inline text-[#555555]">
                    more intentional.
                  </span>
                </h2>
                <p className="mt-5 text-sm sm:text-base text-[#737373] leading-relaxed">
                  Plan festival demand with stock that is actually on the shelf. Combine past festival sales (Diwali, Eid, Christmas, New Year) with shopper groups and stock buffers to run promotions that sell through.
                </p>

                {/* Workflow Strip */}
                <div className="mt-8 p-4 rounded-xl bg-[#F5F5F5] border border-[#E5E5E5]">
                  <span className="text-[10px] text-[#737373] uppercase tracking-wider block mb-2">
                    Seasonal campaign flow
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#333333]">
                    <span className="px-2 py-0.5 rounded bg-white border border-[#E5E5E5]">Past festival sales</span>
                    <ChevronRight className="w-3 h-3 text-[#A3A3A3]" />
                    <span className="px-2 py-0.5 rounded bg-white border border-[#E5E5E5]">Expected demand</span>
                    <ChevronRight className="w-3 h-3 text-[#A3A3A3]" />
                    <span className="px-2 py-0.5 rounded bg-white border border-[#E5E5E5]">Stock buffer</span>
                    <ChevronRight className="w-3 h-3 text-[#A3A3A3]" />
                    <span className="px-2 py-0.5 rounded bg-[#101010] text-white font-medium">Campaign sent</span>
                  </div>
                </div>

                <div className="mt-9">
                  <button
                    onClick={() => onLaunchApp('login')}
                    type="button"
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101010] hover:text-black hover:underline cursor-pointer group"
                  >
                    <span>See campaigns</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </ScrollReveal>

            {/* Right Preview with Procedural Hexagonal Lattice Pattern & Data HUD */}
            <ScrollReveal delay={0.15}>
              <div className="relative rounded-3xl overflow-hidden border border-[#E5E5E5] bg-[#0A0A0A] group shadow-2xl h-[400px] sm:h-[460px]">
                <HexagonalHoneycombLatticePattern />
              </div>
            </ScrollReveal>

          </div>
        </div>
      </section>

    </div>
  );
}
