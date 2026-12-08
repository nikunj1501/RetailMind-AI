import React, { useEffect, useState } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';
import { ANIMATION_SPEEDS, EASINGS } from '../../utils/motion';

/**
 * AnimatedNumber
 * Smoothly animates a numeric value from old to new.
 * Usage: <AnimatedNumber value={25000} prefix="₹" format={(val) => val.toLocaleString()} />
 */
export default function AnimatedNumber({ 
  value, 
  prefix = '', 
  suffix = '', 
  format = (val) => Math.round(val).toString(),
  className = '' 
}) {
  const [displayValue, setDisplayValue] = useState(value);
  
  const spring = useSpring(value, {
    stiffness: 200,
    damping: 30,
    mass: 1,
  });

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  useEffect(() => {
    if (typeof spring.on === 'function') {
      return spring.on('change', (latest) => {
        setDisplayValue(latest);
      });
    }
    if (typeof spring.onChange === 'function') {
      return spring.onChange((latest) => {
        setDisplayValue(latest);
      });
    }
  }, [spring]);

  const renderValue = () => {
    if (typeof format === 'function') {
      return format(displayValue);
    }
    if (typeof displayValue === 'number') {
      return Math.round(displayValue).toLocaleString('en-IN');
    }
    return displayValue;
  };

  return (
    <span className={className}>
      {prefix}{renderValue()}{suffix}
    </span>
  );
}
