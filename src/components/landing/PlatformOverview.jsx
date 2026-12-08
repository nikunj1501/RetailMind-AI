import React from 'react';
import { 
  Package, 
  CreditCard, 
  Building2, 
  Users, 
  BarChart3, 
  BrainCircuit, 
  ArrowUpRight 
} from 'lucide-react';
import ScrollReveal from './ScrollReveal';
import {
  IsometricWarehouseGridPattern,
  BarcodeWaveformPattern,
  SupplyChainMeshPattern,
  VoronoiTessellationPattern,
  SinePulseSpectrogramPattern,
  CircuitBoardTelemetryPattern
} from './Patterns';

export default function PlatformOverview() {
  const cards = [
    {
      icon: Package,
      title: 'Products & Inventory',
      description: 'Reorder alerts when stock runs low, barcode label printing, and a clear record of every stock change.',
      pattern: IsometricWarehouseGridPattern,
    },
    {
      icon: CreditCard,
      title: 'Sales & Billing',
      description: 'Quick checkout with cash, card, and UPI payments, automatic GST, and printed or digital receipts.',
      pattern: BarcodeWaveformPattern,
    },
    {
      icon: Building2,
      title: 'Suppliers & Purchasing',
      description: 'Purchase orders from request to delivery, a separate supplier portal, and shipment tracking.',
      pattern: SupplyChainMeshPattern,
    },
    {
      icon: Users,
      title: 'Customers & Loyalty',
      description: 'Loyalty points, purchase history, and offers aimed at the shoppers who come back most.',
      pattern: VoronoiTessellationPattern,
    },
    {
      icon: BarChart3,
      title: 'Reports & Analytics',
      description: 'Sales by department, profit margins, cashier performance, and records your team can audit.',
      pattern: SinePulseSpectrogramPattern,
    },
    {
      icon: BrainCircuit,
      title: 'Smart Recommendations',
      description: 'Suggestions on what to reorder and how much, based on your own sales history.',
      pattern: CircuitBoardTelemetryPattern,
    },
  ];

  return (
    <section id="platform" className="py-24 sm:py-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <ScrollReveal className="text-center max-w-3xl mx-auto mb-16 sm:mb-20">
        <span className="text-[11px] font-mono tracking-widest uppercase text-[#737373] dark:text-[#A3A3A3] bg-[#F5F5F5] dark:bg-[#141414] px-3.5 py-1 rounded-full border border-[#E5E5E5] dark:border-[#292929]">
          The RetailMind platform
        </span>
        <h2 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-normal text-[#101010] dark:text-white mt-5 tracking-tight leading-[1.12]">
          Everything connected.{' '}
          <span className="italic block sm:inline text-[#555555] dark:text-[#A3A3A3]">
            Every decision informed.
          </span>
        </h2>
        <p className="mt-5 text-base sm:text-lg text-[#737373] dark:text-[#A3A3A3] leading-relaxed max-w-2xl mx-auto">
          RetailMind AI brings the essential workflows of a supermarket into one connected system, allowing operational data to inform better business decisions.
        </p>
      </ScrollReveal>

      {/* 6 Monochromatic Procedural Pattern Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          const PatternComponent = card.pattern;
          return (
            <ScrollReveal key={card.title} delay={idx * 0.06} className="h-full">
              <div className="h-full rounded-2xl bg-white dark:bg-[#111111] border border-[#E5E5E5] dark:border-[#222222] hover:border-[#101010] dark:hover:border-white/40 transition-all duration-300 flex flex-col justify-between group shadow-2xs hover:shadow-xl hover:-translate-y-1 overflow-hidden">
                
                {/* Embedded Procedural Pattern Visual Canvas */}
                <div className="relative h-40 w-full overflow-hidden bg-[#0A0A0A] border-b border-[#E5E5E5] dark:border-[#222222]">
                  <PatternComponent />
                </div>

                {/* Card Content Area */}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-[#F5F5F5] dark:bg-[#181818] border border-[#E5E5E5] dark:border-[#292929] flex items-center justify-center text-[#101010] dark:text-white group-hover:bg-[#101010] group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-black transition-colors duration-200">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-semibold text-[#101010] dark:text-white tracking-tight group-hover:text-[#333333] dark:group-hover:text-zinc-200 transition-colors">
                        {card.title}
                      </h3>
                    </div>

                    <p className="text-xs sm:text-sm text-[#737373] dark:text-[#A3A3A3] leading-relaxed">
                      {card.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#F0F0F0] dark:border-[#1A1A1A] flex items-center justify-between text-xs font-mono text-[#737373] dark:text-[#A3A3A3] group-hover:text-[#101010] dark:group-hover:text-white transition-colors">
                    <span>Learn more</span>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                </div>

              </div>
            </ScrollReveal>
          );
        })}
      </div>
    </section>
  );
}
