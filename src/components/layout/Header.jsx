import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { modalVariant } from '../../utils/motion';
import { 
  Search, 
  Bell, 
  Sun, 
  Moon, 
  Menu, 
  X,
  CreditCard,
  Package,
  ShoppingCart,
  Boxes
} from 'lucide-react';
import { cn } from '../../utils/utils';

export default function Header({ 
  title, 
  theme, 
  toggleTheme, 
  onNavigate,
  onToggleMobileSidebar,
  user
}) {
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const isStaff = (user?.role || '').toLowerCase() === 'staff';
  const isSupplier = (user?.role || '').toLowerCase() === 'supplier';

  const quickNavItems = isSupplier
    ? [
        { label: 'Supplier Portal', id: 'supplier-portal', icon: ShoppingCart },
        { label: 'Purchase Orders', id: 'purchases', icon: Package },
      ]
    : isStaff
    ? [
        { label: 'POS & Billing', id: 'billing', icon: CreditCard },
        { label: 'Products Catalog', id: 'products', icon: Package },
        { label: 'Inventory Management', id: 'inventory', icon: Boxes },
      ]
    : [
        { label: 'POS & Billing', id: 'billing', icon: CreditCard },
        { label: 'Products Catalog', id: 'products', icon: Package },
        { label: 'Purchase Orders', id: 'purchases', icon: ShoppingCart },
      ];

  return (
    <>
      <header className="h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-30 flex items-center justify-between px-3 sm:px-6 shrink-0 gap-2">
        {/* Left Section: Mobile Menu Toggle & Title */}
        <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 flex-1">
          {/* Mobile Hamburger Toggle (< lg) */}
          <button
            onClick={onToggleMobileSidebar}
            className="p-2 -ml-1 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors lg:hidden shrink-0 cursor-pointer"
            title="Open navigation menu"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Module Title */}
          <div className="h-6 overflow-hidden min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.h1
                key={title}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="text-xs sm:text-sm font-bold uppercase tracking-wider text-foreground select-none truncate"
              >
                {title}
              </motion.h1>
            </AnimatePresence>
          </div>
        </div>

        {/* Right Section: Search & System Actions */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Desktop Search Bar */}
          <button
            onClick={() => setShowSearchModal(true)}
            className="hidden md:flex items-center gap-2.5 w-48 lg:w-64 px-3 py-1.5 text-xs text-muted-foreground bg-muted/40 hover:bg-background rounded-lg border border-border/60 transition-all duration-300 group cursor-pointer hover:border-primary/40 hover:shadow-xs focus-visible:outline-none"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="flex-1 text-left truncate">Search resources...</span>
            <kbd className="hidden lg:inline-block text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted border border-border text-muted-foreground">⌘K</kbd>
          </button>

          {/* Mobile Search Icon Button (< md) */}
          <button
            onClick={() => setShowSearchModal(true)}
            className="md:hidden w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Search resources"
            aria-label="Search resources"
          >
            <Search className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1 sm:gap-1.5 border-l border-border/50 pl-1.5 sm:pl-3">
            {/* Theme Toggle */}
            <button
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              onClick={toggleTheme}
              title="Toggle dark/light theme"
              aria-label="Toggle dark/light theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications Button */}
            <button 
              onClick={() => onNavigate && onNavigate('notifications')}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors relative cursor-pointer"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              <motion.span 
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.5, 1], opacity: 1 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-primary"
              />
            </button>
          </div>
        </div>
      </header>

      {/* Quick Search Command Palette Modal */}
      <AnimatePresence>
        {showSearchModal && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 bg-background/80 backdrop-blur-sm"
              onClick={() => setShowSearchModal(false)}
            />
            <motion.div
              variants={modalVariant}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative bg-card w-full max-w-lg rounded-2xl border border-border shadow-2xl overflow-hidden flex flex-col z-10"
            >
              <div className="p-4 border-b border-border flex items-center gap-3">
                <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, orders, customers..."
                  className="w-full bg-transparent text-sm text-foreground focus:outline-none placeholder:text-muted-foreground"
                />
                <button
                  onClick={() => setShowSearchModal(false)}
                  className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Navigation suggestions */}
              <div className="p-3 bg-muted/20 border-b border-border/50 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Quick Navigation
              </div>
              <div className="p-2 space-y-1">
                {quickNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setShowSearchModal(false);
                        if (onNavigate) onNavigate(item.id);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg hover:bg-muted transition-colors text-left text-foreground cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-primary shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-3 text-[11px] text-muted-foreground text-center border-t border-border bg-muted/10">
                Press <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono">ESC</kbd> to close
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
