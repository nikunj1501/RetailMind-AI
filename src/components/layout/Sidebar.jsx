import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Package,
  Tag,
  Boxes,
  CreditCard,
  Users,
  Building2,
  ShoppingCart,
  Sparkles,
  CalendarDays,
  BrainCircuit,
  BarChart3,
  Bell,
  Settings,
  ShieldCheck,
  Truck,
  LogOut,
  Pin,
  PinOff,
  X,
} from 'lucide-react';
import { cn } from '../../utils/utils';
import UserAvatar from '../ui/UserAvatar';

// â”€â”€ Custom Toggle Icons â”€â”€
// Collapse Icon [|<]
export function AtlasCollapseIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="12" height="12" rx="2" />
      <line x1="10" y1="2" x2="10" y2="14" />
      <path d="M7 6L5 8L7 10" />
    </svg>
  );
}

// Expand Icon [>|]
export function AtlasExpandIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="12" height="12" rx="2" />
      <line x1="6" y1="2" x2="6" y2="14" />
      <path d="M9 6L11 8L9 10" />
    </svg>
  );
}

// Triangle Accordion Indicator
function TriangleIndicator({ isExpanded, className = "w-2.5 h-2.5" }) {
  return (
    <motion.svg
      viewBox="0 0 10 8"
      className={cn("fill-current shrink-0 text-muted-foreground/70 group-hover:text-foreground transition-colors", className)}
      animate={{ rotate: isExpanded ? 0 : 180 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
    >
      <path d="M5 1L9 7H1L5 1Z" />
    </motion.svg>
  );
}

// â”€â”€ Application Navigation Structure â”€â”€
const APP_NAV_SECTIONS = [
  {
    id: 'core',
    label: 'CORE SYSTEM',
    icon: Boxes,
    flyoutTitle: 'Core Operations',
    items: [
      { id: 'products', label: 'Products' },
      { id: 'categories', label: 'Categories' },
      { id: 'inventory', label: 'Inventory' },
      { id: 'stock-audit', label: 'Stock Audit Trail' },
      { id: 'billing', label: 'Sales & POS' },
      { id: 'customers', label: 'Customers' },
    ],
    flyoutGroups: [
      {
        id: 'catalog-sales',
        title: 'CATALOG & SALES',
        items: [
          { id: 'products', label: 'Products' },
          { id: 'categories', label: 'Categories' },
          { id: 'billing', label: 'Sales & POS' },
          { id: 'customers', label: 'Customers' },
        ]
      },
      {
        id: 'stock-mgmt',
        title: 'INVENTORY ACCESS',
        items: [
          { id: 'inventory', label: 'Inventory' },
          { id: 'stock-audit', label: 'Stock Audit Trail' },
        ]
      }
    ]
  },
  {
    id: 'supply-chain',
    label: 'SUPPLY CHAIN',
    icon: Building2,
    flyoutTitle: 'Supply Chain & SCM',
    items: [
      { id: 'suppliers', label: 'Suppliers' },
      { id: 'purchases', label: 'Purchases & SCM' },
    ],
    flyoutGroups: [
      {
        id: 'scm-groups',
        title: 'PROCUREMENT',
        items: [
          { id: 'suppliers', label: 'Suppliers' },
          { id: 'purchases', label: 'Purchases & SCM' },
        ]
      }
    ]
  },
  {
    id: 'intelligence',
    label: 'INTELLIGENCE',
    icon: BrainCircuit,
    flyoutTitle: 'AI Engine & Insights',
    items: [
      { id: 'insights', label: 'AI Business Insights' },
      { id: 'ai-marketing', label: 'AI Marketing' },
      { id: 'festivals', label: 'Festival Campaigns' },
    ],
    flyoutGroups: [
      {
        id: 'ai-services-group',
        title: 'AI SERVICES',
        items: [
          { id: 'insights', label: 'AI Business Insights' },
          { id: 'ai-marketing', label: 'AI Marketing' },
          { id: 'festivals', label: 'Festival Campaigns' },
        ]
      }
    ]
  },
  {
    id: 'system',
    label: 'SYSTEM & PLATFORM',
    icon: ShieldCheck,
    flyoutTitle: 'System & Security',
    items: [
      { id: 'analytics', label: 'Analytics' },
      { id: 'notifications', label: 'Notifications' },
      { id: 'employees', label: 'Employee Management' },
      { id: 'settings', label: 'Settings' },
    ],
    flyoutGroups: [
      {
        id: 'sys-metrics',
        title: 'MONITORING',
        items: [
          { id: 'analytics', label: 'Analytics' },
          { id: 'notifications', label: 'Notifications' },
        ]
      },
      {
        id: 'sys-security',
        title: 'SECURITY & ACCESS',
        items: [
          { id: 'employees', label: 'Employee Management' },
          { id: 'settings', label: 'Settings' },
        ]
      }
    ]
  }
];

// Supplier portal specific navigation
const SUPPLIER_NAV_SECTIONS = [
  {
    id: 'vendor-ops',
    label: 'VENDOR PORTAL',
    icon: Truck,
    flyoutTitle: 'Vendor Operations',
    items: [
      { id: 'purchases', label: 'Purchase Orders' },
    ],
    flyoutGroups: [
      {
        id: 'vendor-orders',
        title: 'PURCHASE ORDERS',
        items: [
          { id: 'purchases', label: 'Purchase Orders' },
        ]
      }
    ]
  },
  {
    id: 'vendor-sys',
    label: 'SETTINGS & ALERTS',
    icon: ShieldCheck,
    flyoutTitle: 'Vendor Settings',
    items: [
      { id: 'notifications', label: 'Alerts' },
      { id: 'settings', label: 'Vendor Profile' },
    ],
    flyoutGroups: [
      {
        id: 'vendor-alerts-group',
        title: 'SYSTEM ALERTS',
        items: [
          { id: 'notifications', label: 'Alerts' },
          { id: 'settings', label: 'Vendor Profile' },
        ]
      }
    ]
  }
];

function findActiveCategory(tabId, sections) {
  if (tabId === 'dashboard' || tabId === 'overview') {
    return null;
  }
  for (const sec of sections) {
    if (sec.items.some((item) => item.id === tabId)) {
      return sec.id;
    }
  }
  return null;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  user,
  onLogout,
  isMobileOpen = false,
  onMobileClose,
  isCollapsed = false,
  onToggleCollapse,
}) {
  const normalizedRole = (user?.role || '').toString().trim().toLowerCase();
  const isSupplier = normalizedRole === 'supplier';
  const isStaff = normalizedRole === 'staff';
  const staffPermissions =
    Array.isArray(user?.permissions) && user.permissions.length > 0
      ? user.permissions
      : ['dashboard', 'products', 'categories', 'inventory', 'stock-audit', 'billing', 'customers', 'analytics', 'notifications', 'settings'];

  const sections = isSupplier
    ? SUPPLIER_NAV_SECTIONS
    : isStaff
    ? APP_NAV_SECTIONS.filter((sec) => sec.id === 'core' || sec.id === 'system')
        .map((sec) => ({
          ...sec,
          items: sec.items.filter((item) => item.id !== 'employees' && staffPermissions.includes(item.id)),
          flyoutGroups: sec.flyoutGroups
            .map((grp) => ({
              ...grp,
              items: grp.items.filter((item) => item.id !== 'employees' && staffPermissions.includes(item.id)),
            }))
            .filter((grp) => grp.items.length > 0),
        }))
        .filter((sec) => sec.items.length > 0)
    : APP_NAV_SECTIONS;
  const activeCategoryId = findActiveCategory(activeTab, sections);
  const isDashboardActive = activeTab === (isSupplier ? 'supplier-portal' : 'dashboard') || activeTab === 'overview';

  // Section accordions open state in expanded mode
  const [expandedSections, setExpandedSections] = useState({
    core: true,
    'supply-chain': true,
    intelligence: true,
    system: true,
    'vendor-ops': true,
    'vendor-sys': true,
  });

  // Flyout drawer sub-group accordions open state
  const [expandedFlyoutGroups, setExpandedFlyoutGroups] = useState({
    'catalog-sales': true,
    'stock-mgmt': true,
    'scm-groups': true,
    'ai-services-group': true,
    'sys-metrics': true,
    'sys-security': true,
    'vendor-orders': true,
    'vendor-alerts-group': true,
  });

  // Secondary flyout drawer in collapsed rail mode
  const [activeFlyoutCategory, setActiveFlyoutCategory] = useState(null);
  const [isFlyoutPinned, setIsFlyoutPinned] = useState(() => {
    return localStorage.getItem('retailmind_flyout_pinned') === 'true';
  });

  const flyoutRef = useRef(null);
  const hoverTimeoutRef = useRef(null);

  // Toggle expanded section accordion
  const toggleSection = (sectionId) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  // Toggle flyout sub-group accordion
  const toggleFlyoutGroup = (groupId) => {
    setExpandedFlyoutGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  // Toggle pinning secondary drawer
  const toggleFlyoutPin = () => {
    setIsFlyoutPinned((prev) => {
      const next = !prev;
      localStorage.setItem('retailmind_flyout_pinned', String(next));
      return next;
    });
  };

  // Hover on a rail icon in collapsed mode â€” open flyout
  const handleRailIconHover = useCallback((section) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setActiveFlyoutCategory(section.id);
  }, []);

  // Mouse leaves the entire rail+flyout area â€” close after short delay (if not pinned)
  const handleRailLeave = useCallback(() => {
    if (isFlyoutPinned) return;
    hoverTimeoutRef.current = setTimeout(() => {
      setActiveFlyoutCategory(null);
    }, 180);
  }, [isFlyoutPinned]);

  // Mouse enters flyout â€” cancel pending close
  const handleFlyoutEnter = useCallback(() => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
  }, []);

  // Keep legacy click handler for pinned mode toggle via pin button
  const handleRailIconClick = (section) => {
    if (activeFlyoutCategory === section.id) {
      if (!isFlyoutPinned) setActiveFlyoutCategory(null);
    } else {
      setActiveFlyoutCategory(section.id);
    }
  };

  // Select navigation item
  const handleItemSelect = (tabId) => {
    setActiveTab(tabId);
    if (!isFlyoutPinned && isCollapsed) {
      setActiveFlyoutCategory(null);
    }
    if (onMobileClose) {
      onMobileClose();
    }
  };

  // Close flyout when clicking outside (if unpinned)
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        isCollapsed &&
        !isFlyoutPinned &&
        activeFlyoutCategory &&
        flyoutRef.current &&
        !flyoutRef.current.contains(event.target)
      ) {
        setActiveFlyoutCategory(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isCollapsed, isFlyoutPinned, activeFlyoutCategory]);

  // Keep flyout updated with active category if pinned
  useEffect(() => {
    if (isCollapsed && isFlyoutPinned && activeCategoryId) {
      setActiveFlyoutCategory(activeCategoryId);
    }
  }, [activeCategoryId, isCollapsed, isFlyoutPinned]);

  const currentFlyoutSection = sections.find((s) => s.id === activeFlyoutCategory);

  return (
    <>
      {/* â”€â”€ DESKTOP SIDEBAR (>= 1024px) â”€â”€ */}
      <div className="hidden lg:flex shrink-0 relative z-30 select-none" onMouseLeave={isCollapsed ? handleRailLeave : undefined}>
        {/* Main Sidebar or Icon Rail with Framer Motion spring width animation */}
        <motion.aside
          initial={false}
          animate={{
            width: isCollapsed ? 64 : 260,
          }}
          transition={{
            type: "spring",
            stiffness: 340,
            damping: 32,
            mass: 0.85,
          }}
          className="h-screen sticky top-0 flex flex-col bg-card text-foreground border-r border-border shrink-0 z-30 select-none overflow-hidden transition-colors"
        >
          {/* â”€â”€ 1. Top Brand Header â”€â”€ */}
          <div
            className={cn(
              "h-14 flex items-center border-b border-border shrink-0 px-3 cursor-pointer hover:bg-muted/40 transition-colors",
              isCollapsed ? "justify-center" : "justify-between"
            )}
            onClick={() => handleItemSelect(isSupplier ? 'supplier-portal' : 'dashboard')}
            title="RetailMind AI"
          >
            <div className="flex items-center gap-2.5 overflow-hidden">
              <img
                src="/retailmind-logo.png"
                alt="RetailMind AI"
                className="w-8 h-8 rounded-lg object-cover border border-border shadow-xs shrink-0"
              />
              <AnimatePresence initial={false}>
                {!isCollapsed && (
                  <motion.div
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="truncate whitespace-nowrap overflow-hidden"
                  >
                    <h1 className="text-[15px] font-bold tracking-tight text-foreground truncate leading-tight">
                      RetailMind AI
                    </h1>
                    <p className="text-[10px] text-muted-foreground font-mono truncate leading-tight">
                      {isSupplier ? 'Vendor Portal' : 'Enterprise Platform'}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* â”€â”€ 2. Top Navigation: Dashboard â”€â”€ */}
          <div className={cn("border-b border-border transition-all", isCollapsed ? "pt-2 pb-1 flex justify-center" : "px-3 pt-3 pb-2")}>
            <AnimatePresence mode="wait" initial={false}>
              {!isCollapsed ? (
                <motion.div
                  key="expanded-dashboard"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => handleItemSelect(isSupplier ? 'supplier-portal' : 'dashboard')}
                  className={cn(
                    "relative flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer transition-colors group",
                    isDashboardActive
                      ? "bg-muted text-foreground font-semibold"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  {/* Active Indicator Bar */}
                  {isDashboardActive && (
                    <motion.div
                      layoutId="sidebarActiveIndicator"
                      className="absolute left-0 top-1 bottom-1 w-1 bg-primary rounded-r shadow-xs"
                      transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    />
                  )}

                  <div className="flex items-center gap-2.5 min-w-0">
                    <LayoutDashboard
                      className={cn(
                        "w-4 h-4 shrink-0 transition-transform group-hover:scale-105",
                        isDashboardActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                      )}
                    />
                    <span className="text-[13px] tracking-wide truncate">
                      {isSupplier ? 'Supplier Hub' : 'Dashboard'}
                    </span>
                  </div>

                  {/* Settings Gear Quick Action */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleItemSelect('settings');
                    }}
                    className="p-1 text-muted-foreground hover:text-foreground hover:bg-muted/80 rounded transition-colors"
                    title="Settings"
                  >
                    <Settings className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              ) : (
                <motion.button
                  key="collapsed-dashboard"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.15 }}
                  type="button"
                  onClick={() => {
                    handleItemSelect(isSupplier ? 'supplier-portal' : 'dashboard');
                    setActiveFlyoutCategory(null);
                  }}
                  title={isSupplier ? 'Supplier Hub' : 'Dashboard'}
                  className={cn(
                    "relative w-10 h-10 rounded-lg flex items-center justify-center transition-all cursor-pointer group",
                    isDashboardActive
                      ? "bg-muted text-primary font-semibold"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  )}
                >
                  {isDashboardActive && (
                    <div className="absolute left-0 top-2 bottom-2 w-1 bg-primary rounded-r shadow-xs" />
                  )}
                  <LayoutDashboard className="w-4 h-4 transition-transform group-hover:scale-110" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          {/* â”€â”€ 3. Navigation Sections / Accordions â”€â”€ */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden sidebar-scrollbar py-2">
            <AnimatePresence mode="wait" initial={false}>
              {!isCollapsed ? (
                /* Expanded Mode: Section Accordions */
                <motion.div
                  key="expanded-sections"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-1"
                >
                  {sections.map((sec) => {
                    const Icon = sec.icon;
                    const isExpanded = !!expandedSections[sec.id];
                    const hasActiveChild = activeCategoryId === sec.id;

                    return (
                      <div key={sec.id} className="mb-1">
                        {/* Section Header Button */}
                        <button
                          type="button"
                          onClick={() => toggleSection(sec.id)}
                          className={cn(
                            "w-full flex items-center justify-between px-3 py-2 text-left transition-colors cursor-pointer group select-none",
                            hasActiveChild ? "bg-muted/30" : "hover:bg-muted/40"
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon className="w-4 h-4 text-foreground/80 shrink-0 group-hover:scale-105 transition-transform" />
                            <span className="text-[11px] font-bold tracking-wider text-muted-foreground group-hover:text-foreground uppercase truncate">
                              {sec.label}
                            </span>
                          </div>
                          <span className="p-1">
                            <TriangleIndicator isExpanded={isExpanded} className="w-2.5 h-2.5" />
                          </span>
                        </button>

                        {/* Section Sub-items (Expandable with animation) */}
                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                              className="overflow-hidden"
                            >
                              <div className="space-y-0.5 py-1">
                                {sec.items.map((item) => {
                                  const isActive = activeTab === item.id;

                                  return (
                                    <button
                                      key={item.id}
                                      type="button"
                                      onClick={() => handleItemSelect(item.id)}
                                      className={cn(
                                        "relative w-full text-left pl-9 pr-3 py-1.5 text-[13px] transition-colors cursor-pointer group select-none flex items-center justify-between",
                                        isActive
                                          ? "bg-muted text-foreground font-semibold"
                                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                                      )}
                                    >
                                      {/* Active Indicator Bar on Left */}
                                      {isActive && (
                                        <motion.div
                                          layoutId="sidebarActiveIndicator"
                                          className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r shadow-xs"
                                          transition={{ type: "spring", stiffness: 350, damping: 30 }}
                                        />
                                      )}
                                      <span className="truncate">{item.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </motion.div>
              ) : (
                /* Collapsed Rail Mode: Vertical Icon Column */
                <motion.div
                  key="collapsed-rail"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex flex-col items-center space-y-2 py-1"
                >
                  {sections.map((sec) => {
                    const Icon = sec.icon;
                    const isCurrentActive = activeCategoryId === sec.id;
                    const isFlyoutOpen = activeFlyoutCategory === sec.id;

                    return (
                      <div key={sec.id} className="relative group">
                        <button
                          type="button"
                          onMouseEnter={() => handleRailIconHover(sec)}
                          onClick={() => handleRailIconClick(sec)}
                          title={sec.label}
                          className={cn(
                            "relative w-10 h-10 rounded-lg flex items-center justify-center transition-all cursor-pointer",
                            isFlyoutOpen || isCurrentActive
                              ? "bg-muted text-primary font-semibold"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                          )}
                        >
                          {/* Active category vertical indicator bar */}
                          {(isCurrentActive || isFlyoutOpen) && (
                            <motion.div
                              layoutId="sidebarRailActiveIndicator"
                              className="absolute left-0 top-2 bottom-2 w-1 bg-primary rounded-r shadow-xs"
                              transition={{ type: "spring", stiffness: 350, damping: 30 }}
                            />
                          )}
                          <Icon className="w-5 h-5 transition-transform group-hover:scale-110" />
                        </button>

                        {/* Tooltip on Hover */}
                        <div className="pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-popover text-popover-foreground text-xs rounded-md border border-border shadow-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-50">
                          {sec.label}
                        </div>
                      </div>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* â”€â”€ 4. Bottom Toolbar â”€â”€ */}
          <div className="border-t border-border p-2 shrink-0 bg-card">
            <AnimatePresence mode="wait" initial={false}>
              {!isCollapsed ? (
                /* Expanded Bottom Row: User Info + Collapse Icon */
                <motion.div
                  key="expanded-bottom"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center justify-between px-2 py-1"
                >
                  <div
                    onClick={onLogout}
                    className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity truncate max-w-[160px]"
                    title={`Logged in as ${user?.name || 'User'} (${user?.role || 'Admin'}) - Click to Logout`}
                  >
                    <UserAvatar user={user} className="w-7 h-7 text-xs" />
                    <div className="truncate text-left">
                      <p className="text-xs font-semibold text-foreground truncate leading-tight">{user?.name || 'User'}</p>
                      <p className="text-[10px] text-muted-foreground truncate leading-tight">{user?.role || 'Admin'}</p>
                    </div>
                  </div>

                  {/* Collapse Icon Button [|<] */}
                  <button
                    type="button"
                    onClick={onToggleCollapse}
                    className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors cursor-pointer"
                    title="Collapse sidebar"
                  >
                    <AtlasCollapseIcon className="w-4 h-4 text-muted-foreground" />
                  </button>
                </motion.div>
              ) : (
                /* Collapsed Bottom Row: Avatar + Expand Icon */
                <motion.div
                  key="collapsed-bottom"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex flex-col items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={onLogout}
                    className="w-8 h-8 rounded-full bg-primary/10 hover:bg-destructive/15 text-primary hover:text-destructive flex items-center justify-center text-xs font-bold transition-colors cursor-pointer overflow-hidden"
                    title={`Logged in as ${user?.name || 'User'} - Click to Logout`}
                  >
                    {user?.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={`${user?.name || 'User'} profile photo`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      user?.name?.charAt(0) || 'U'
                    )}
                  </button>

                  {/* Expand Icon Button [>|] */}
                  <button
                    type="button"
                    onClick={onToggleCollapse}
                    className="w-10 h-10 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-lg transition-colors cursor-pointer"
                    title="Expand sidebar"
                  >
                    <AtlasExpandIcon className="w-4 h-4 text-muted-foreground" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.aside>

        {/* â”€â”€ 5. Secondary Flyout Submenu Panel â”€â”€ */}
        <AnimatePresence>
          {isCollapsed && activeFlyoutCategory && currentFlyoutSection && (
            <motion.div
              ref={flyoutRef}
              onMouseEnter={handleFlyoutEnter}
              onMouseLeave={handleRailLeave}
              initial={{ x: -16, opacity: 0, filter: "blur(8px)", scale: 0.98 }}
              animate={{ x: 0, opacity: 1, filter: "blur(0px)", scale: 1 }}
              exit={{ x: -16, opacity: 0, filter: "blur(8px)", scale: 0.98 }}
              transition={{ type: "spring", damping: 30, stiffness: 360, mass: 0.7 }}
              className={cn(
                "h-screen flex flex-col bg-popover/95 text-popover-foreground border-r border-border w-[240px] z-40 select-none shadow-2xl backdrop-blur-xl",
                isFlyoutPinned ? "relative" : "absolute left-[64px] top-0"
              )}
            >
              {/* Flyout Header */}
              <div className="h-14 px-3.5 flex items-center justify-between shrink-0 border-b border-border">
                <div>
                  <h3 className="text-sm font-bold text-foreground truncate" title={currentFlyoutSection.flyoutTitle}>
                    {currentFlyoutSection.flyoutTitle}
                  </h3>
                  <p className="text-[10px] font-medium mt-0.5 text-muted-foreground">Navigation Menu</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={toggleFlyoutPin}
                    className={cn(
                      "p-1.5 rounded-md transition-colors cursor-pointer",
                      isFlyoutPinned
                        ? "text-primary bg-primary/15 hover:bg-primary/25"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    )}
                    title={isFlyoutPinned ? "Unpin submenu drawer" : "Pin submenu drawer alongside rail"}
                  >
                    {isFlyoutPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setActiveFlyoutCategory(null)}
                    className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors cursor-pointer"
                    title="Close submenu"
                  >
                    <X className="w-3.5 h-3.5" />
                  </motion.button>
                </div>
              </div>

              {/* Flyout Sub-Accordions */}
              <div className="flex-1 overflow-y-auto sidebar-scrollbar py-4 space-y-5">
                {(currentFlyoutSection.flyoutGroups || []).map((group, groupIdx) => {
                  const isGroupExpanded = expandedFlyoutGroups[group.id] !== false;

                  return (
                    <motion.div
                      key={group.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: groupIdx * 0.07, duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-0.5"
                    >
                      {/* Sub-Group Header */}
                      <motion.button
                        type="button"
                        whileHover={{ x: 2 }}
                        transition={{ duration: 0.15 }}
                        onClick={() => toggleFlyoutGroup(group.id)}
                        className="w-full flex items-center justify-between px-3.5 py-1.5 text-left cursor-pointer group"
                      >
                        <span className="text-[10px] font-bold tracking-widest uppercase truncate text-muted-foreground transition-colors duration-150 group-hover:text-foreground">
                          {group.title}
                        </span>
                        <motion.span
                          className="p-0.5 text-muted-foreground/70 transition-colors group-hover:text-foreground"
                          animate={{ rotate: isGroupExpanded ? 0 : 180 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        >
                          <TriangleIndicator isExpanded={isGroupExpanded} className="w-2.5 h-2.5" />
                        </motion.span>
                      </motion.button>

                      {/* Sub-Group Items */}
                      <AnimatePresence initial={false}>
                        {isGroupExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="space-y-0.5 pt-1 pb-1 px-2">
                              {group.items.map((subItem, itemIdx) => {
                                const isActive = activeTab === subItem.id;

                                return (
                                  <motion.button
                                    key={subItem.id}
                                    type="button"
                                    initial={{ opacity: 0, x: -6 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: itemIdx * 0.045, duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                                    whileHover={{ x: 5, transition: { duration: 0.15, ease: "easeOut" } }}
                                    whileTap={{ scale: 0.97, x: 2 }}
                                    onClick={() => handleItemSelect(subItem.id)}
                                    className={cn(
                                      "relative w-full text-left pl-3.5 pr-3 py-2 text-[13px] cursor-pointer flex items-center rounded-lg",
                                      "transition-all duration-150",
                                      isActive
                                        ? "font-semibold text-primary bg-primary/10 ring-1 ring-primary/25"
                                        : "font-normal text-muted-foreground hover:text-foreground hover:bg-muted"
                                    )}
                                  >
                                    {/* Active glow bar */}
                                    {isActive && (
                                      <motion.div
                                        layoutId="flyoutActiveIndicator"
                                        className="absolute left-0 top-1 bottom-1 w-[3px] rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary)/0.7)]"
                                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                      />
                                    )}
                                    <span className="truncate">{subItem.label}</span>
                                  </motion.button>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* â”€â”€ 6. MOBILE DRAWER (< 1024px) â”€â”€ */}
      <AnimatePresence>
        {isMobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              onClick={onMobileClose}
            />

            {/* Slide-out Drawer */}
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 26, stiffness: 260 }}
              className="relative w-72 max-w-[85vw] h-full bg-card text-foreground border-r border-border shadow-2xl flex flex-col z-10 select-none"
            >
              {/* Mobile Header */}
              <div className="h-14 border-b border-border px-4 flex items-center justify-between shrink-0">
                <div
                  className="flex items-center gap-2.5 cursor-pointer"
                  onClick={() => handleItemSelect(isSupplier ? 'supplier-portal' : 'dashboard')}
                >
                  <img
                    src="/retailmind-logo.png"
                    alt="RetailMind AI"
                    className="w-7 h-7 rounded-lg object-cover border border-border shadow-xs shrink-0"
                  />
                  <span className="text-base font-bold text-foreground tracking-tight">RetailMind AI</span>
                </div>
                <button
                  type="button"
                  onClick={onMobileClose}
                  className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Dashboard Item */}
              <div className="p-3 border-b border-border">
                <div
                  onClick={() => handleItemSelect(isSupplier ? 'supplier-portal' : 'dashboard')}
                  className={cn(
                    "relative flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors",
                    isDashboardActive
                      ? "bg-muted text-foreground font-semibold"
                      : "text-muted-foreground hover:bg-muted/50"
                  )}
                >
                  {isDashboardActive && (
                    <div className="absolute left-0 top-1 bottom-1 w-1 bg-primary rounded-r shadow-xs" />
                  )}
                  <LayoutDashboard className="w-4 h-4 text-primary" />
                  <span className="text-sm">{isSupplier ? 'Supplier Hub' : 'Dashboard'}</span>
                </div>
              </div>

              {/* Mobile Accordion List */}
              <div className="flex-1 overflow-y-auto sidebar-scrollbar py-2 px-1">
                {sections.map((sec) => {
                  const Icon = sec.icon;
                  const isExpanded = !!expandedSections[sec.id];

                  return (
                    <div key={sec.id} className="mb-1">
                      <button
                        type="button"
                        onClick={() => toggleSection(sec.id)}
                        className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-muted/40 transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 text-foreground/80" />
                          <span className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                            {sec.label}
                          </span>
                        </div>
                        <TriangleIndicator isExpanded={isExpanded} className="w-2.5 h-2.5" />
                      </button>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="space-y-0.5 py-1">
                              {sec.items.map((item) => {
                                const isActive = activeTab === item.id;

                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => handleItemSelect(item.id)}
                                    className={cn(
                                      "relative w-full text-left pl-8 pr-3 py-2 text-xs transition-colors flex items-center justify-between",
                                      isActive
                                        ? "bg-muted text-foreground font-semibold"
                                        : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                                    )}
                                  >
                                    {isActive && (
                                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r" />
                                    )}
                                    <span>{item.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              {/* Mobile Footer */}
              <div className="border-t border-border p-3 shrink-0 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserAvatar user={user} className="w-7 h-7 text-xs" />
                  <div className="truncate">
                    <p className="text-xs font-semibold text-foreground truncate">{user?.name || 'User'}</p>
                    <p className="text-[10px] text-muted-foreground">{user?.role || 'Admin'}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="p-1.5 text-muted-foreground hover:text-destructive rounded transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
