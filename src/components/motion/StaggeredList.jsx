import React from 'react';
import { motion } from 'framer-motion';
import { staggerContainerVariant, staggerItemVariant } from '../../utils/motion';

/**
 * StaggeredList
 * Wraps children in a staggered animation container.
 */
export function StaggeredList({ children, className = '' }) {
  return (
    <motion.div
      variants={staggerContainerVariant}
      initial="initial"
      animate="animate"
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * StaggeredItem
 * Must be a direct child (or deep child wrapped in motion.div) of StaggeredList.
 */
export function StaggeredItem({ children, className = '' }) {
  return (
    <motion.div variants={staggerItemVariant} className={className}>
      {children}
    </motion.div>
  );
}
