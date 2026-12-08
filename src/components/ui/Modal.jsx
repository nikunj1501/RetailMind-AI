import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../utils/utils';

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-2xl',
  footer,
  onSubmit,
  formId,
  className = '',
}) {
  // Handle ESC key and lock body scroll
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const content = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-hidden">
      {/* Dimmed backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 bg-background/80 backdrop-blur-md"
        onClick={onClose}
      />

      {/* Modal Card Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          "relative bg-card w-full rounded-2xl border border-border shadow-2xl flex flex-col z-10 overflow-hidden",
          "max-h-[88vh] sm:max-h-[85vh]", // Fits completely on screen regardless of resolution
          maxWidth,
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border shrink-0 bg-card">
          <div className="pr-4">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">{title}</h2>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 sm:p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-colors cursor-pointer shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form or Body Wrap */}
        {onSubmit ? (
          <form
            id={formId}
            onSubmit={onSubmit}
            className="flex flex-col flex-1 min-h-0 overflow-hidden"
          >
            <div className="px-5 sm:px-6 py-4 sm:py-5 overflow-y-auto overflow-x-hidden scrollbar-thin flex-1 min-h-0 space-y-4">
              {children}
            </div>
            {footer && (
              <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-t border-border shrink-0 flex items-center justify-end gap-3 bg-muted/25">
                {footer}
              </div>
            )}
          </form>
        ) : (
          <>
            <div className="px-5 sm:px-6 py-4 sm:py-5 overflow-y-auto overflow-x-hidden scrollbar-thin flex-1 min-h-0 space-y-4">
              {children}
            </div>
            {footer && (
              <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-t border-border shrink-0 flex items-center justify-end gap-3 bg-muted/25">
                {footer}
              </div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );

  return createPortal(content, document.body);
}
