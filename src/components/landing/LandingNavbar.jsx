import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ArrowRight, ChevronRight } from 'lucide-react';

export default function LandingNavbar({ onLaunchApp }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Platform', href: '#platform' },
    { label: 'Features', href: '#features' },
    { label: 'Insights', href: '#intelligence' },
    { label: 'How it works', href: '#workflow' },
    { label: 'Trust', href: '#trust' },
  ];

  const handleScrollTo = (e, href) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="sticky top-0 z-50 w-full transition-all duration-300">
      {/* Main Floating / Sticky Navbar */}
      <header
        className={`w-full transition-all duration-300 ${isScrolled
          ? 'bg-black/90 backdrop-blur-2xl border-b border-white/[0.12] shadow-[0_10px_30px_rgba(0,0,0,0.8)] py-3'
          : 'bg-black/75 backdrop-blur-md border-b border-white/[0.06] py-4'
          }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">

          {/* Left Brand Identity */}
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-3 group select-none cursor-pointer"
            title="RetailMind AI Home"
          >
            <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-white/20 flex items-center justify-center p-1 shadow-md group-hover:border-white/40 group-hover:scale-105 transition-all duration-200 overflow-hidden">
              <img
                src="/retailmind-logo.png"
                alt="RetailMind AI Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="text-[17px] font-bold tracking-tight text-white group-hover:text-zinc-200 transition-colors">
                RetailMind
              </span>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-white text-black shadow-xs">
                AI
              </span>
            </div>
          </a>

          {/* Center Navigation Links with Pill Hover States */}
          <nav className="hidden md:flex items-center gap-1 bg-zinc-950/80 border border-white/10 px-3 py-1.5 rounded-full shadow-inner">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleScrollTo(e, link.href)}
                className="text-xs font-medium text-zinc-300 hover:text-white px-3.5 py-1.5 rounded-full hover:bg-white/10 transition-all duration-150"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right Action CTAs */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => onLaunchApp('login')}
              type="button"
              className="text-xs font-medium text-zinc-300 hover:text-white px-4 py-2 rounded-full hover:bg-white/10 transition-all cursor-pointer"
            >
              Sign In
            </button>

            <button
              onClick={() => onLaunchApp('register')}
              type="button"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-white text-black hover:bg-zinc-200 transition-all shadow-[0_0_25px_rgba(255,255,255,0.2)] hover:shadow-[0_0_35px_rgba(255,255,255,0.3)] active:scale-95 cursor-pointer group"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              type="button"
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-xl bg-zinc-900 text-zinc-300 hover:text-white border border-white/10 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden border-t border-white/10 bg-zinc-950/98 backdrop-blur-3xl px-6 py-5 overflow-hidden shadow-2xl mt-2"
            >
              <nav className="flex flex-col gap-2 text-sm font-medium text-zinc-200">
                {navLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleScrollTo(e, link.href)}
                    className="py-2.5 px-3 rounded-xl hover:bg-white/10 transition-colors"
                  >
                    {link.label}
                  </a>
                ))}
                <div className="pt-4 border-t border-white/10 flex flex-col gap-2.5 mt-2">
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLaunchApp('login');
                    }}
                    type="button"
                    className="w-full py-3 rounded-xl text-xs font-semibold border border-white/15 text-white hover:bg-white/5 text-center"
                  >
                    Sign in
                  </button>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLaunchApp('register');
                    }}
                    type="button"
                    className="w-full py-3 rounded-xl text-xs font-semibold bg-white text-black text-center shadow-lg"
                  >
                    Create an account
                  </button>
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </div>
  );
}
