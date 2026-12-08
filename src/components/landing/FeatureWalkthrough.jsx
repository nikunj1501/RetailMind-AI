import React from 'react';
import { Check, ArrowRight } from 'lucide-react';
import ScrollReveal from './ScrollReveal';
import { 
  IsometricWarehouseGridPattern, 
  SupplyChainMeshPattern, 
  BarcodeWaveformPattern 
} from './Patterns';

export default function FeatureWalkthrough({ onLaunchApp }) {
  const features = [
    {
      tag: 'Out-of-stock items',
      title: 'See shortages before they happen',
      description: 'Ordering by hand usually means reacting after the shelf is already empty. RetailMind AI weighs how fast each item sells against how long your supplier takes to deliver, and flags the risk before stock drops below your safety level.',
      bullets: [
        'Restock alerts are grouped by the supplier you buy each item from',
        'Turn a whole group of alerts into purchase orders in one click',
        'See the daily sales and buffer days behind every alert',
      ],
      previewContent: (
        <div className="rounded-2xl border border-[#E5E5E5] dark:border-[#292929] bg-white dark:bg-[#111111] overflow-hidden shadow-xl text-left">
          {/* Pattern Header */}
          <div className="h-36 w-full relative bg-[#0A0A0A] border-b border-[#E5E5E5] dark:border-[#222222]">
            <IsometricWarehouseGridPattern />
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5] dark:border-[#222222]">
              <span className="text-xs font-semibold text-[#101010] dark:text-white">Reorder suggestion</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#F5F5F5] dark:bg-[#1A1A1A] text-[#737373] dark:text-[#A3A3A3]">Based on your sales</span>
            </div>
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-xl bg-[#F5F5F5] dark:bg-[#161616] border border-[#E5E5E5] dark:border-[#262626]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#101010] dark:text-white">Fresh Farm Milk 1L</span>
                  <span className="text-red-600 dark:text-red-400 font-semibold">18 hours of stock left</span>
                </div>
                <p className="text-[11px] text-[#737373] dark:text-[#A3A3A3] mt-1">
                  Sells 24 a day • Safety level 20 • Only 12 left
                </p>
                <div className="mt-2 pt-2 border-t border-[#E5E5E5] dark:border-[#292929] flex items-center justify-between text-[11px]">
                  <span className="text-[#737373] dark:text-[#A3A3A3]">Supplier: Apex Foods Ltd</span>
                  <span className="font-semibold text-[#101010] dark:text-white">Draft order PO-9912 ready</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      tag: 'Deliveries you cannot track',
      title: 'A supplier portal with live delivery tracking',
      description: 'Purchasing teams often lose sight of goods between dispatch and arrival at the dock. The supplier portal gives vendors their own login to confirm purchase orders, update packing status, and add courier tracking numbers before delivery.',
      bullets: [
        'Suppliers sign in separately and only see their own orders',
        'Tracking numbers connect each shipment to live courier status',
        'Your team checks packing slips against the items actually scanned at the dock',
      ],
      previewContent: (
        <div className="rounded-2xl border border-[#E5E5E5] dark:border-[#292929] bg-[#0E0E0E] text-white overflow-hidden shadow-xl text-left">
          {/* Pattern Header */}
          <div className="h-36 w-full relative bg-[#0A0A0A] border-b border-[#292929]">
            <SupplyChainMeshPattern />
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#292929]">
              <span className="text-xs font-semibold text-white">Supplier portal</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#1A1A1A] text-emerald-400">Separate login</span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#141414] border border-[#292929] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">Order PO-8830 • 240 units cooking oil</span>
                <span className="px-2 py-0.5 rounded bg-white text-black font-semibold text-[10px]">In transit</span>
              </div>
              <div className="text-[11px] text-zinc-400">Courier: Blue Dart Express • #BD-99482104</div>
              <div className="text-[11px] text-zinc-400">Expected at the dock: tomorrow, 11:00 AM</div>
            </div>
          </div>
        </div>
      ),
    },
    {
      tag: 'Slow queues at the counter',
      title: 'Fast billing with automatic GST invoices',
      description: 'Long queues at the counter lose grocery sales. The RetailMind AI checkout scans instantly, splits a bill across cash, card, and UPI, and prints a GST invoice without any extra typing.',
      bullets: [
        'Built around keyboard shortcuts for busy, high-volume counters',
        'CGST, SGST, and IGST split automatically on printed or digital receipts',
        'Loyalty points and coupons applied as the items are scanned',
      ],
      previewContent: (
        <div className="rounded-2xl border border-[#E5E5E5] dark:border-[#292929] bg-white dark:bg-[#111111] overflow-hidden shadow-xl text-left">
          {/* Pattern Header */}
          <div className="h-36 w-full relative bg-[#0A0A0A] border-b border-[#E5E5E5] dark:border-[#222222]">
            <BarcodeWaveformPattern />
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5] dark:border-[#222222]">
              <span className="text-xs font-semibold text-[#101010] dark:text-white">Counter 3 bill</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#101010] text-white dark:bg-white dark:text-black">Quick checkout</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-[#F0F0F0] dark:border-[#1A1A1A]">
                <span className="text-[#101010] dark:text-white">Atta Flour 5kg x 1</span>
                <span className="font-semibold">₹280.00</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F0F0F0] dark:border-[#1A1A1A]">
                <span className="text-[#101010] dark:text-white">Basmati Rice 1kg x 2</span>
                <span className="font-semibold">₹240.00</span>
              </div>
              <div className="flex justify-between font-bold text-sm pt-2 text-[#101010] dark:text-white">
                <span>Total (GST included)</span>
                <span>₹520.00</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-[11px] pt-2">
              <div className="p-2 rounded-lg bg-[#F5F5F5] dark:bg-[#181818] border border-[#E5E5E5] dark:border-[#262626] font-semibold text-[#101010] dark:text-white">UPI QR</div>
              <div className="p-2 rounded-lg bg-[#F5F5F5] dark:bg-[#181818] border border-[#E5E5E5] dark:border-[#262626] text-[#737373] dark:text-[#A3A3A3]">Card</div>
              <div className="p-2 rounded-lg bg-[#F5F5F5] dark:bg-[#181818] border border-[#E5E5E5] dark:border-[#262626] text-[#737373] dark:text-[#A3A3A3]">Cash</div>
            </div>
          </div>
        </div>
      ),
    },
  ];

  return (
    <section className="py-24 sm:py-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <ScrollReveal className="text-center max-w-3xl mx-auto mb-20 sm:mb-24">
        <span className="text-[11px] font-mono tracking-widest uppercase text-[#737373] dark:text-[#A3A3A3] bg-[#F5F5F5] dark:bg-[#141414] px-3.5 py-1 rounded-full border border-[#E5E5E5] dark:border-[#292929]">
          What it solves
        </span>
        <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#101010] dark:text-white mt-5 tracking-tight">
          Made for real shop-floor{' '}
          <span className="italic block sm:inline text-[#555555] dark:text-[#A3A3A3]">
            problems.
          </span>
        </h2>
        <p className="mt-4 text-sm sm:text-base text-[#737373] dark:text-[#A3A3A3] leading-relaxed max-w-2xl mx-auto">
          Each part of RetailMind AI answers a problem you already know: queues at the counter, shelves that run empty, and suppliers you cannot reach.
        </p>
      </ScrollReveal>

      {/* Alternating Walkthrough Panels */}
      <div className="space-y-20 sm:space-y-28">
        {features.map((feat, idx) => {
          const isEven = idx % 2 === 1;
          return (
            <div
              key={feat.title}
              className={`grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center ${
                isEven ? 'lg:grid-flow-dense' : ''
              }`}
            >
              {/* Text Side */}
              <ScrollReveal className={isEven ? 'lg:col-start-2' : ''}>
                <div className="max-w-xl">
                  <span className="text-[11px] font-semibold tracking-wide uppercase text-[#737373] dark:text-[#A3A3A3] block mb-2">
                    {feat.tag}
                  </span>
                  <h3 className="font-serif text-2xl sm:text-4xl font-normal text-[#101010] dark:text-white tracking-tight">
                    {feat.title}
                  </h3>
                  <p className="mt-4 text-xs sm:text-sm text-[#737373] dark:text-[#A3A3A3] leading-relaxed">
                    {feat.description}
                  </p>

                  <ul className="mt-6 space-y-3">
                    {feat.bullets.map((b, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-2.5 text-xs text-[#333333] dark:text-zinc-300">
                        <div className="w-4 h-4 rounded-full bg-[#101010] text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-2.5 h-2.5" />
                        </div>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-8">
                    <button
                      onClick={() => onLaunchApp('login')}
                      type="button"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101010] dark:text-white hover:underline cursor-pointer group"
                    >
                      <span>See it in the app</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                    </button>
                  </div>
                </div>
              </ScrollReveal>

              {/* Preview Panel Side with Procedural Pattern Header */}
              <ScrollReveal delay={0.15} className={isEven ? 'lg:col-start-1' : ''}>
                <div className="w-full">
                  {feat.previewContent}
                </div>
              </ScrollReveal>
            </div>
          );
        })}
      </div>
    </section>
  );
}
