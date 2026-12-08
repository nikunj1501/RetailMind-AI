import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export default function LandingFooter({ onLaunchApp }) {
  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer id="about" className="bg-[#080808] text-white border-t border-[#222222] pt-16 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 pb-16 border-b border-[#1E1E1E]">
          
          {/* Brand Column (2 cols) */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white text-black flex items-center justify-center p-0.5 shadow-xs">
                <img
                  src="/retailmind-logo.png"
                  alt="RetailMind AI"
                  className="w-full h-full object-cover rounded-md"
                />
              </div>
              <span className="text-base font-bold tracking-tight text-white flex items-center gap-1.5">
                RetailMind <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.2 rounded bg-[#1A1A1A] text-[#A3A3A3] border border-[#292929]">AI</span>
              </span>
            </div>

            <p className="text-xs text-[#A3A3A3] leading-relaxed max-w-sm">
              RetailMind AI brings inventory, billing, purchasing, and reporting together for supermarkets and retail stores.
            </p>
          </div>

          {/* Navigation Column */}
          <div>
            <h4 className="text-xs font-mono font-semibold tracking-wider uppercase text-white mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5 text-xs text-[#A3A3A3]">
              <li>
                <button onClick={() => scrollTo('platform')} className="hover:text-white transition-colors cursor-pointer">
                  What's included
                </button>
              </li>
              <li>
                <button onClick={() => scrollTo('features')} className="hover:text-white transition-colors cursor-pointer">
                  Features
                </button>
              </li>
              <li>
                <button onClick={() => scrollTo('workflow')} className="hover:text-white transition-colors cursor-pointer">
                  How it works
                </button>
              </li>
              <li>
                <button onClick={() => scrollTo('intelligence')} className="hover:text-white transition-colors cursor-pointer">
                  Forecasts and suggestions
                </button>
              </li>
              <li>
                <button onClick={() => scrollTo('trust')} className="hover:text-white transition-colors cursor-pointer">
                  Approvals and oversight
                </button>
              </li>
            </ul>
          </div>

          {/* Modules Column */}
          <div>
            <h4 className="text-xs font-mono font-semibold tracking-wider uppercase text-white mb-4">
              Inside the app
            </h4>
            <ul className="space-y-2.5 text-xs text-[#A3A3A3]">
              <li>
                <button onClick={() => onLaunchApp('login')} className="hover:text-white transition-colors cursor-pointer">
                  Dashboard
                </button>
              </li>
              <li>
                <button onClick={() => onLaunchApp('login')} className="hover:text-white transition-colors cursor-pointer">
                  Billing counter
                </button>
              </li>
              <li>
                <button onClick={() => onLaunchApp('login')} className="hover:text-white transition-colors cursor-pointer">
                  Suppliers and orders
                </button>
              </li>
              <li>
                <button onClick={() => onLaunchApp('login')} className="hover:text-white transition-colors cursor-pointer">
                  Seasonal campaigns
                </button>
              </li>
              <li>
                <button onClick={() => onLaunchApp('login')} className="hover:text-white transition-colors cursor-pointer">
                  Stock history
                </button>
              </li>
            </ul>
          </div>

          {/* Access & Security Column */}
          <div>
            <h4 className="text-xs font-mono font-semibold tracking-wider uppercase text-white mb-4">
              Access
            </h4>
            <ul className="space-y-2.5 text-xs text-[#A3A3A3]">
              <li>
                <button onClick={() => onLaunchApp('login')} className="hover:text-white transition-colors cursor-pointer flex items-center gap-1">
                  <span>Sign in</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </li>
              <li>
                <button onClick={() => onLaunchApp('register')} className="hover:text-white transition-colors cursor-pointer flex items-center gap-1">
                  <span>Create an account</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </li>
              <li>
                <button onClick={() => scrollTo('trust')} className="hover:text-white transition-colors cursor-pointer">
                  Approvals and oversight
                </button>
              </li>
              <li>
                <span className="text-[11px] text-[#737373] block pt-2">
                  Version 2.0
                </span>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Strip */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#737373]">
          <p>© {new Date().getFullYear()} RetailMind AI. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span className="hover:text-white transition-colors cursor-pointer" onClick={() => scrollTo('trust')}>Approvals and oversight</span>
            <span className="hover:text-white transition-colors cursor-pointer" onClick={() => onLaunchApp('login')}>Sign in</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
