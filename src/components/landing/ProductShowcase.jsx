import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, 
  BrainCircuit, 
  Building2, 
  CreditCard,
  ArrowRight,
  Boxes
} from 'lucide-react';
import DashboardPreview from './DashboardPreview';

export default function ProductShowcase({ onLaunchApp }) {
  const [activeTab, setActiveTab] = useState('dashboard');

  const tabs = [
    {
      id: 'dashboard',
      title: 'Executive Dashboard',
      icon: LayoutDashboard,
      caption: 'Your business at a glance.',
      description: 'Consolidated view of revenue telemetry, daily sales velocity, open purchase orders, and stock alerts.',
      previewType: 'dashboard',
    },
    {
      id: 'pos',
      title: 'POS Billing Lane',
      icon: CreditCard,
      caption: 'Sub-second checkout & fiscal invoicing.',
      description: 'Instant barcode lookup, split payments, dynamic counter UPI QR codes, and automated GST calculations.',
      previewType: 'pos',
    },
    {
      id: 'scm',
      title: 'Autonomous Supply Chain',
      icon: Building2,
      caption: 'Dedicated vendor portal & carrier tracking.',
      description: 'End-to-end purchase order lifecycle with live Delhivery & Blue Dart AWB tracking, dock bay scheduling, and instant GRN receipts.',
      previewType: 'scm',
    },
    {
      id: 'insights',
      title: 'Gemini AI Insights',
      icon: BrainCircuit,
      caption: 'Turn operational data into actionable insights.',
      description: 'Statistical heuristics analyze transaction velocities to highlight replenishment needs before shelves run empty.',
      previewType: 'insights',
    },
    {
      id: 'inventory',
      title: 'Stock Matrix',
      icon: Boxes,
      caption: 'Forecast demand before inventory runs short.',
      description: 'Automated threshold monitoring, batch replenishment, and barcode tracking across multiple store aisles.',
      previewType: 'inventory',
    },
  ];

  const currentTab = tabs.find((t) => t.id === activeTab) || tabs[0];

  return (
    <section id="solutions" className="py-20 md:py-32 bg-[#F5F5F5] dark:bg-[#0A0A0A] border-y border-[#E5E5E5] dark:border-[#222222]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <span className="text-[11px] font-mono tracking-widest uppercase text-[#737373] dark:text-[#A3A3A3] bg-white dark:bg-[#161616] px-3.5 py-1 rounded-full border border-[#E5E5E5] dark:border-[#292929] shadow-2xs">
            PRODUCT SUITE
          </span>
          <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#101010] dark:text-white mt-4 tracking-tight">
            Designed for clarity.{' '}
            <span className="italic block sm:inline text-[#555555] dark:text-[#A3A3A3]">
              Built for operations.
            </span>
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#737373] dark:text-[#A3A3A3] leading-relaxed">
            Explore the core subsystems that power RetailMind AI. Seamlessly transition between executive reporting, supplier tracking, and intelligent automation.
          </p>
        </div>

        {/* Tab Navigation Controls */}
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-4 scrollbar-none">
          <div className="inline-flex p-1 rounded-full bg-white dark:bg-[#141414] border border-[#E5E5E5] dark:border-[#292929] shadow-2xs">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  type="button"
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#101010] text-white dark:bg-white dark:text-[#080808] shadow-xs'
                      : 'text-[#737373] dark:text-[#A3A3A3] hover:text-[#101010] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Tab Preview Display */}
        <div className="mt-8 max-w-5xl mx-auto">
          {/* Caption & Context Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 px-2">
            <div>
              <h3 className="text-base sm:text-lg font-semibold text-[#101010] dark:text-white">
                {currentTab.caption}
              </h3>
              <p className="text-xs text-[#737373] dark:text-[#A3A3A3] mt-0.5 max-w-xl">
                {currentTab.description}
              </p>
            </div>
            <button
              onClick={() => onLaunchApp('login')}
              type="button"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101010] dark:text-white hover:underline cursor-pointer self-start sm:self-auto shrink-0"
            >
              <span>Open in RetailMind</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Browser-Framed Interface Showcase */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <DashboardPreview type={currentTab.previewType} />
            </motion.div>
          </AnimatePresence>
        </div>

      </div>
    </section>
  );
}
