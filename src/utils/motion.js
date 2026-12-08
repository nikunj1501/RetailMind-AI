// src/utils/motion.js
export const ANIMATION_SPEEDS = {
  fast: 0.15,
  normal: 0.25,
  smooth: 0.35,
  slow: 0.5,
};

export const EASINGS = {
  standard: [0.22, 1, 0.36, 1],
  soft: 'easeOut',
  emphasis: [0.16, 1, 0.3, 1],
  spring: { type: 'spring', stiffness: 260, damping: 28, mass: 1 },
};

/**
 * Standard Fade In + Slight Upward Movement (Enterprise SaaS Standard)
 */
export const fadeInUpVariant = {
  initial: { opacity: 0, y: 12 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: ANIMATION_SPEEDS.smooth,
      ease: EASINGS.standard,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: {
      duration: ANIMATION_SPEEDS.normal,
      ease: EASINGS.standard,
    },
  },
};

/**
 * Clean Fade In
 */
export const fadeInVariant = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: {
      duration: ANIMATION_SPEEDS.normal,
      ease: EASINGS.soft,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: ANIMATION_SPEEDS.fast,
      ease: EASINGS.soft,
    },
  },
};

/**
 * Stagger Container for Lists (Cards, Table Rows)
 */
export const staggerContainerVariant = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

/**
 * Child item for staggered lists
 */
export const staggerItemVariant = {
  initial: { opacity: 0, y: 12 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: ANIMATION_SPEEDS.smooth,
      ease: EASINGS.standard,
    },
  },
};

/**
 * Modal Entrance
 */
export const modalVariant = {
  initial: { opacity: 0, scale: 0.97, y: 8 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: ANIMATION_SPEEDS.normal,
      ease: EASINGS.standard,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 4,
    transition: {
      duration: ANIMATION_SPEEDS.fast,
      ease: EASINGS.standard,
    },
  },
};

/**
 * Dropdown Entrance
 */
export const dropdownVariant = {
  initial: { opacity: 0, y: -4 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: ANIMATION_SPEEDS.fast,
      ease: EASINGS.standard,
    },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: {
      duration: ANIMATION_SPEEDS.fast,
      ease: EASINGS.standard,
    },
  },
};

/**
 * Auth Transition: Smooth cross-fade, slight zoom & blur for auth <-> app transitions
 */
export const authPageVariant = {
  initial: {
    opacity: 0,
    scale: 0.98,
    filter: 'blur(6px)',
  },
  animate: {
    opacity: 1,
    scale: 1,
    filter: 'blur(0px)',
    transition: {
      duration: 0.45,
      ease: EASINGS.standard,
    },
  },
  exit: {
    opacity: 0,
    scale: 1.02,
    filter: 'blur(6px)',
    transition: {
      duration: 0.35,
      ease: EASINGS.standard,
    },
  },
};

/**
 * Auth Card Stagger Variant
 */
export const authStaggerVariant = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

export const authItemVariant = {
  initial: { opacity: 0, y: 14 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: EASINGS.standard,
    },
  },
};

