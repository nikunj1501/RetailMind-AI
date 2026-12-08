import React from 'react';
import { ShieldCheck, Eye, LockKeyhole, Check } from 'lucide-react';
import ScrollReveal from './ScrollReveal';
import { MoireInterferencePattern } from './Patterns';

export default function TrustSection() {
  const pillars = [
    {
      icon: LockKeyhole,
      title: 'One connected workflow',
      desc: 'Every module works from the same data. A reorder becomes a supplier purchase order and updates your records straight away, with nobody typing it twice.',
    },
    {
      icon: Eye,
      title: 'Suggestions you can check',
      desc: 'Each insight shows the figures and the transactions behind it, so recommendations come from your own store history instead of a guess.',
    },
    {
      icon: ShieldCheck,
      title: 'Human oversight',
      desc: 'Anything that affects money — supplier order approvals, stock write-offs, and price changes — needs review and sign-off by an authorised manager.',
    },
  ];

  return (
    <section id="trust" className="py-24 sm:py-32 bg-[#080808] text-white border-y border-[#222222]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left: Procedural Geometric Moiré Pattern (Mathematical Precision & Governance) */}
          <ScrollReveal className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden border border-white/15 bg-black group shadow-2xl h-[460px] sm:h-[520px] flex items-center justify-center">
              <MoireInterferencePattern />
            </div>
          </ScrollReveal>

          {/* Right: Content & 3 Pillars */}
          <div className="lg:col-span-7 space-y-8">
            <ScrollReveal>
              <span className="text-[11px] font-mono tracking-widest uppercase text-[#A3A3A3] bg-[#141414] px-3.5 py-1 rounded-full border border-[#292929]">
                Approvals
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl font-normal text-white mt-5 tracking-tight leading-[1.12]">
                Suggestions from your data.{' '}
                <span className="italic block sm:inline text-[#A3A3A3]">
                  Decisions made by your team.
                </span>
              </h2>
              <p className="mt-5 text-sm sm:text-base text-[#A3A3A3] leading-relaxed">
                RetailMind AI turns your store data into clear suggestions, and keeps the decisions that affect money in the hands of the people you authorise.
              </p>
            </ScrollReveal>

            {/* Three Pillars List */}
            <div className="space-y-4 pt-2">
              {pillars.map((p, idx) => {
                const Icon = p.icon;
                return (
                  <ScrollReveal key={p.title} delay={idx * 0.08}>
                    <div className="p-6 rounded-2xl bg-[#111111] border border-[#262626] hover:border-white/30 transition-all duration-300 flex items-start gap-5 group">
                      <div className="w-11 h-11 rounded-xl bg-[#181818] border border-[#292929] flex items-center justify-center text-white shrink-0 group-hover:bg-white group-hover:text-black transition-colors duration-200 mt-0.5">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-white tracking-tight flex items-center gap-2">
                          <span>{p.title}</span>
                          <Check className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white transition-colors" />
                        </h3>
                        <p className="mt-1.5 text-xs sm:text-sm text-[#A3A3A3] leading-relaxed">
                          {p.desc}
                        </p>
                      </div>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
