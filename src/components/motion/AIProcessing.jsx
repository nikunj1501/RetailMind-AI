import React from 'react';
import { motion } from 'framer-motion';

/**
 * AIProcessing
 * A reusable subtle AI processing status component.
 */
export default function AIProcessing({ text = 'Analyzing data...', className = '' }) {
  return (
    <div className={`flex items-center gap-3 text-sm font-medium text-fuchsia-400 ${className}`}>
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        className="relative flex items-center justify-center w-4 h-4"
      >
        <span className="absolute inset-0 border-[1.5px] border-fuchsia-500/20 rounded-full" />
        <span className="absolute inset-0 border-[1.5px] border-transparent border-t-fuchsia-400 rounded-full" />
      </motion.div>
      
      <span className="relative flex items-center">
        {text}
        <span className="flex ml-1 w-4">
          <motion.span
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, times: [0, 0.5, 1], delay: 0 }}
          >.</motion.span>
          <motion.span
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, times: [0, 0.5, 1], delay: 0.2 }}
          >.</motion.span>
          <motion.span
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, times: [0, 0.5, 1], delay: 0.4 }}
          >.</motion.span>
        </span>
      </span>
    </div>
  );
}
