import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { modalVariant } from '../../utils/motion';
import { AlertTriangle, LogOut, Trash2, X, AlertCircle } from 'lucide-react';
import { cn } from '../../utils/utils';

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message = 'This operation requires your confirmation to proceed.',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger', // 'danger' | 'warning' | 'info'
  isProcessing = false,
  icon: CustomIcon = null,
}) {
  const getVariantStyles = () => {
    switch (variant) {
      case 'danger':
        return {
          iconBg: 'bg-red-500/10 text-red-500 border-red-500/20',
          btn: 'bg-red-600 hover:bg-red-700 text-white shadow-sm',
          defaultIcon: Trash2,
        };
      case 'warning':
        return {
          iconBg: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
          btn: 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm',
          defaultIcon: AlertTriangle,
        };
      case 'info':
      default:
        return {
          iconBg: 'bg-primary/10 text-primary border-primary/20',
          btn: 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm',
          defaultIcon: AlertCircle,
        };
    }
  };

  const styles = getVariantStyles();
  const IconComponent = CustomIcon || styles.defaultIcon;

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div 
            variants={modalVariant}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative w-[calc(100vw-2rem)] sm:w-full max-w-md max-h-[88vh] overflow-y-auto bg-card border border-border rounded-2xl shadow-2xl z-10"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-border/60">
              <div className="flex items-center gap-3">
                <div className={cn("p-2.5 rounded-xl border flex items-center justify-center shrink-0", styles.iconBg)}>
                  <IconComponent className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-foreground">{title}</h3>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {message}
              </p>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border/60 bg-muted/20">
              <button
                type="button"
                onClick={onClose}
                disabled={isProcessing}
                className="px-4 py-2 bg-background border border-border text-foreground hover:bg-muted text-sm font-semibold rounded-xl transition-all disabled:opacity-50 cursor-pointer"
              >
                {cancelText}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={isProcessing}
                className={cn(
                  "px-5 py-2 text-sm font-semibold rounded-xl transition-all flex items-center gap-2 active:scale-[0.98] disabled:opacity-50 cursor-pointer",
                  styles.btn
                )}
              >
                {isProcessing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Processing…
                  </>
                ) : (
                  confirmText
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}

