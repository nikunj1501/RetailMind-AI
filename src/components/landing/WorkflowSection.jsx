import React from 'react';
import { Database, Network, LineChart, Lightbulb, RefreshCw } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

export default function WorkflowSection() {
  const steps = [
    {
      num: '01',
      title: 'Collect',
      icon: Database,
      desc: 'Record products, sales, stock, suppliers, and campaigns as they happen.',
    },
    {
      num: '02',
      title: 'Connect',
      icon: Network,
      desc: 'Keep the checkout counter, the stockroom, and supplier records in one connected system.',
    },
    {
      num: '03',
      title: 'Study',
      icon: LineChart,
      desc: 'Find patterns in your sales — what sells, when it sells, and how long suppliers take to deliver.',
    },
    {
      num: '04',
      title: 'Suggest',
      icon: Lightbulb,
      desc: 'Give you clear next steps, such as which items to reorder or a festival promotion worth running.',
    },
    {
      num: '05',
      title: 'Improve',
      icon: RefreshCw,
      desc: 'Compare each suggestion with what actually happened, and use that to sharpen the next one.',
    },
  ];

  return (
    <section id="workflow" className="py-24 sm:py-32 bg-[#F5F5F5] dark:bg-[#0A0A0A] border-y border-[#E5E5E5] dark:border-[#222222]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <ScrollReveal className="text-center max-w-3xl mx-auto mb-16 sm:mb-20">
          <span className="text-[11px] font-mono tracking-widest uppercase text-[#737373] dark:text-[#A3A3A3] bg-white dark:bg-[#161616] px-3.5 py-1 rounded-full border border-[#E5E5E5] dark:border-[#292929]">
            How it works
          </span>
          <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#101010] dark:text-white mt-5 tracking-tight">
            How RetailMind AI works.{' '}
            <span className="italic block sm:inline text-[#555555] dark:text-[#A3A3A3]">
              Five steps that repeat.
            </span>
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#737373] dark:text-[#A3A3A3] leading-relaxed max-w-2xl mx-auto">
            A steady flow that takes the guesswork out of reordering and shows you why each suggestion was made.
          </p>
        </ScrollReveal>

        {/* Desktop Horizontal Timeline / Mobile Vertical Timeline */}
        <div className="relative">
          {/* Horizontal Desktop Connector Line */}
          <div className="hidden lg:block absolute top-[44px] left-[10%] right-[10%] h-[1.5px] bg-[#E5E5E5] dark:bg-[#262626] -z-0" />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-4 relative z-10">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <ScrollReveal key={step.num} delay={idx * 0.08} className="flex flex-col items-center text-center">
                  {/* Node Circle */}
                  <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#141414] border-2 border-[#E5E5E5] dark:border-[#292929] hover:border-[#101010] dark:hover:border-white flex items-center justify-center text-[#101010] dark:text-white shadow-xs transition-colors duration-200 group mb-4">
                    <Icon className="w-5 h-5 transition-transform group-hover:scale-110" />
                  </div>

                  {/* Stage Number & Title */}
                  <div className="font-mono text-[11px] font-semibold text-[#737373] dark:text-[#A3A3A3] tracking-wider mb-1">
                    Step {step.num}
                  </div>
                  <h3 className="text-sm font-bold tracking-wider uppercase text-[#101010] dark:text-white mb-2">
                    {step.title}
                  </h3>

                  {/* Description */}
                  <p className="text-xs text-[#737373] dark:text-[#A3A3A3] leading-relaxed max-w-xs">
                    {step.desc}
                  </p>
                </ScrollReveal>
              );
            })}
          </div>
        </div>

      </div>
    </section>
  );
}
