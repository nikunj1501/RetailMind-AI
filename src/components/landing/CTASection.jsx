import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

export default function CTASection({ onLaunchApp }) {
  return (
    <section className="py-24 sm:py-36 bg-white text-[#101010] relative overflow-hidden">
      {/* Subtle Monochrome Concentric Background Rings */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] sm:w-[900px] h-[600px] sm:h-[900px] pointer-events-none -z-0 opacity-40 select-none">
        <div className="w-full h-full rounded-full border border-[#E5E5E5]" />
        <div className="absolute inset-20 rounded-full border border-dashed border-[#E5E5E5]" />
        <div className="absolute inset-40 rounded-full border border-[#EBEBEB]" />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        <ScrollReveal>
          <span className="text-[11px] font-mono tracking-widest uppercase text-[#737373] bg-[#F5F5F5] px-3.5 py-1 rounded-full border border-[#E5E5E5]">
            Get started
          </span>

          <h2 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-normal text-[#101010] mt-6 tracking-tight leading-[1.12]">
            Your whole store.{' '}
            <span className="italic block mt-1 text-[#555555]">
              One clear picture.
            </span>
          </h2>

          <p className="mt-6 text-base sm:text-lg text-[#737373] max-w-2xl mx-auto leading-relaxed">
            See how RetailMind AI brings your billing, stock, purchasing, and reporting into one place.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => onLaunchApp('register')}
              type="button"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-sm font-semibold bg-[#101010] text-white hover:bg-black transition-all shadow-lg hover:shadow-xl active:scale-98 cursor-pointer group"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>

            <button
              onClick={() => onLaunchApp('login')}
              type="button"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-sm font-medium text-[#101010] bg-white hover:bg-[#F5F5F5] border border-[#E5E5E5] transition-all cursor-pointer"
            >
              <span>Sign in</span>
              <ArrowUpRight className="w-4 h-4 text-[#737373]" />
            </button>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
