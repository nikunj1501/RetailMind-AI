import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';

export default function AuthTransitionOverlay({
  type = 'login', // 'login' | 'logout'
  onComplete,
  duration = 1100, // ms
}) {
  const isLogin = type === 'login';

  useEffect(() => {
    const timer = setTimeout(() => {
      if (onComplete) onComplete();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02, filter: 'blur(10px)' }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-2xl text-foreground select-none overflow-hidden"
    >
      {/* Ambient background glow effects */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center">
        {isLogin ? (
          <>
            <motion.div
              animate={{ scale: [1, 1.25, 1], opacity: [0.18, 0.32, 0.18] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute w-[520px] h-[520px] rounded-full bg-gradient-to-tr from-purple-600/30 via-indigo-600/25 to-pink-500/20 blur-3xl"
            />
            <motion.div
              animate={{ scale: [1.2, 0.95, 1.2], opacity: [0.15, 0.28, 0.15] }}
              transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
              className="absolute w-[440px] h-[440px] rounded-full bg-gradient-to-br from-cyan-500/20 via-blue-600/20 to-purple-700/25 blur-3xl"
            />
          </>
        ) : (
          <>
            <motion.div
              animate={{ scale: [1, 1.15, 1], opacity: [0.12, 0.24, 0.12] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-amber-600/20 via-orange-600/20 to-red-600/15 blur-3xl"
            />
            <motion.div
              animate={{ scale: [1.1, 0.95, 1.1], opacity: [0.1, 0.2, 0.1] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
              className="absolute w-[400px] h-[400px] rounded-full bg-gradient-to-bl from-slate-600/20 via-zinc-700/20 to-neutral-800/30 blur-3xl"
            />
          </>
        )}

        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.04] bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:3rem_3rem]"
          style={{ maskImage: 'radial-gradient(ellipse at center, white, transparent 75%)' }}
        />
      </div>

      {/* Center emblem + single title */}
      <motion.div
        initial={{ scale: 0.9, y: 16, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, y: -10, opacity: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center"
      >
        {/* Emblem */}
        <div className="relative mb-8 flex items-center justify-center">
          {/* Rotating conic ring */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }}
            className={`absolute -inset-3 rounded-full blur-[2px] ${
              isLogin
                ? 'bg-[conic-gradient(from_0deg,transparent_0%,rgba(168,85,247,0.9)_28%,rgba(34,211,238,0.9)_52%,transparent_78%)]'
                : 'bg-[conic-gradient(from_0deg,transparent_0%,rgba(245,158,11,0.85)_30%,rgba(239,68,68,0.7)_55%,transparent_80%)]'
            }`}
          />
          {/* Breathing halo */}
          <motion.div
            animate={{ scale: [1, 1.35, 1], opacity: [0.25, 0.5, 0.25] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className={`absolute -inset-6 rounded-full blur-xl ${
              isLogin ? 'bg-purple-500/30' : 'bg-amber-500/25'
            }`}
          />
          <motion.div
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            className={`relative w-20 h-20 rounded-3xl bg-zinc-900/90 border flex items-center justify-center shadow-2xl ${
              isLogin ? 'border-purple-500/40' : 'border-amber-500/40'
            }`}
          >
            {isLogin ? (
              <img
                src="/retailmind-logo.png"
                alt="RetailMind AI"
                className="w-12 h-12 rounded-2xl object-cover ring-2 ring-purple-500/40"
              />
            ) : (
              <motion.div
                animate={{ y: [0, -3, 0], opacity: [1, 0.7, 1] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                <Lock className="w-9 h-9 text-amber-400 stroke-[2.2]" />
              </motion.div>
            )}
          </motion.div>
        </div>

        {/* Title — slides through, one word only */}
        <div className="h-9 flex items-center justify-center overflow-hidden">
          <motion.h2
            key={type}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
            className={`text-2xl font-bold tracking-tight ${
              isLogin
                ? 'bg-gradient-to-r from-purple-300 via-pink-200 to-indigo-300 bg-clip-text text-transparent'
                : 'bg-gradient-to-r from-amber-300 via-orange-200 to-red-300 bg-clip-text text-transparent'
            }`}
          >
            {isLogin ? 'Signing in' : 'Signing out'}
            <motion.span
              animate={{ opacity: [1, 0.15, 1] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            >
              …
            </motion.span>
          </motion.h2>
        </div>

        {/* Progress bar */}
        <div className="mt-7 w-60 bg-zinc-800/80 rounded-full h-1.5 overflow-hidden p-0.5 border border-white/5 relative">
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: duration / 1000, ease: [0.16, 1, 0.3, 1] }}
            className={`h-full rounded-full ${
              isLogin
                ? 'bg-gradient-to-r from-purple-500 via-indigo-400 to-emerald-400 shadow-[0_0_12px_rgba(168,85,247,0.7)]'
                : 'bg-gradient-to-r from-amber-500 via-orange-400 to-red-400 shadow-[0_0_12px_rgba(245,158,11,0.6)]'
            }`}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
