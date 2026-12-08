import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { dropdownVariant } from '../../utils/motion';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '../../utils/utils';

export default function CustomSelect({
  value,
  onChange,
  options: optionsProp,
  children,
  placeholder = 'Select option...',
  icon: Icon,
  className = '',
  dropdownClassName = '',
  align = 'left',
  disabled = false,
  size = 'md', // 'sm' | 'md'
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Parse options either from options prop or from children <option> elements
  const options = React.useMemo(() => {
    if (Array.isArray(optionsProp)) {
      return optionsProp.map((opt) =>
        typeof opt === 'object' && opt !== null
          ? { value: opt.value, label: opt.label || opt.name || opt.value, count: opt.count, disabled: opt.disabled }
          : { value: opt, label: String(opt) }
      );
    }
    if (children) {
      const extracted = [];
      React.Children.forEach(children, (child) => {
        if (React.isValidElement(child) && child.type === 'option') {
          extracted.push({
            value: child.props.value !== undefined ? child.props.value : child.props.children,
            label: child.props.children,
            disabled: child.props.disabled,
          });
        }
      });
      return extracted;
    }
    return [];
  }, [optionsProp, children]);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (optVal) => {
    if (typeof onChange === 'function') {
      onChange(optVal);
    }
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={cn('relative inline-block text-left select-none', className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          'flex items-center justify-between gap-2 w-full bg-background border border-border rounded-xl font-medium text-foreground transition-all duration-150 shadow-xs hover:border-primary/40 hover:bg-muted/30 focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer',
          size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-1.5 text-xs',
          isOpen && 'border-primary/50 ring-2 ring-primary/20 bg-muted/20',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <div className="flex items-center gap-2 truncate">
          {Icon && <Icon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
          <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        </div>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-muted-foreground transition-transform duration-200 shrink-0 ml-1',
            isOpen && 'rotate-180 text-foreground'
          )}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            variants={dropdownVariant}
            initial="initial"
            animate="animate"
            exit="exit"
            className={cn(
              'absolute z-50 mt-1.5 min-w-[12rem] w-max max-w-xs max-h-64 overflow-y-auto p-1.5 bg-card/95 backdrop-blur-md border border-border rounded-xl shadow-2xl scrollbar-thin ring-1 ring-black/5 dark:ring-white/5',
              align === 'right' ? 'right-0' : 'left-0',
              dropdownClassName
            )}
          >
            {options.length === 0 ? (
              <div className="px-3 py-2 text-xs text-muted-foreground text-center">No options available</div>
            ) : (
              options.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => handleSelect(opt.value)}
                    className={cn(
                      'flex items-center justify-between w-full px-2.5 py-1.5 text-xs rounded-lg font-medium transition-colors text-left cursor-pointer',
                      isSelected
                        ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                        : 'text-foreground hover:bg-muted/80 hover:text-foreground',
                      opt.disabled && 'opacity-40 cursor-not-allowed'
                    )}
                  >
                    <span className="truncate pr-2">{opt.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0 ml-2 text-primary-foreground" />}
                  </button>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
