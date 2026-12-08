import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getMeApi, loginUserApi } from './api';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import PageTransition from './components/layout/PageTransition';
import Auth from './pages/Auth';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Categories from './pages/Categories';
import Inventory from './pages/Inventory';
import StockAuditTrail from './pages/StockAuditTrail';
import Suppliers from './pages/Suppliers';
import Customers from './pages/Customers';
import Billing from './pages/Billing';
import Purchases from './pages/Purchases';
import AIMarketing from './pages/AIMarketing';
import FestivalCalendar from './pages/FestivalCalendar';
import Analytics from './pages/Analytics';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import Employees from './pages/Employees';
import AIBusinessInsights from './pages/AIBusinessInsights';
import SupplierPortal from './pages/SupplierPortal';
import AccessRestricted from './components/layout/AccessRestricted';
import ConfirmModal from './components/ui/ConfirmModal';
import AuthTransitionOverlay from './components/motion/AuthTransitionOverlay';
import { LogOut } from 'lucide-react';

export const normalizeRole = (role) => {
  if (!role || typeof role !== 'string') return '';
  return role.trim().toLowerCase();
};

const DEFAULT_STAFF_TABS = [
  'dashboard',
  'products',
  'categories',
  'inventory',
  'stock-audit',
  'billing',
  'customers',
  'analytics',
  'notifications',
  'settings',
];

export const isTabAllowedForRole = (userOrRole, tabId) => {
  const role = typeof userOrRole === 'string'
    ? normalizeRole(userOrRole)
    : normalizeRole(userOrRole?.role);
  if (!role || role === 'admin') return true;
  if (role === 'supplier') {
    return ['supplier-portal', 'purchases', 'notifications', 'settings'].includes(tabId);
  }
  if (role === 'staff') {
    const permissions =
      typeof userOrRole === 'object' &&
      Array.isArray(userOrRole?.permissions) &&
      userOrRole.permissions.length > 0
        ? userOrRole.permissions
        : DEFAULT_STAFF_TABS;
    return DEFAULT_STAFF_TABS.includes(tabId) && permissions.includes(tabId);
  }
  return false;
};

const VALID_TABS = [
  'dashboard', 'products', 'categories', 'inventory', 'stock-audit',
  'billing', 'customers', 'suppliers', 'purchases', 'ai-marketing',
  'festivals', 'insights', 'analytics', 'notifications', 'settings',
  'employees', 'supplier-portal', 'overview'
];

const getTabFromPath = (pathname) => {
  const withoutQuery = (pathname || '').split('?')[0];
  const cleanPath = withoutQuery.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!cleanPath) return 'overview';
  if (cleanPath === 'dashboard') return 'dashboard';
  if (cleanPath === 'pos' || cleanPath === 'sales') return 'billing';
  if (VALID_TABS.includes(cleanPath)) return cleanPath;
  return null;
};

const getPathFromTab = (tabId) => {
  if (tabId === 'overview') return '/';
  if (tabId === 'dashboard') return '/dashboard';
  return `/${tabId}`;
};

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('retailmind_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      return null;
    }
  });

  const [authMode, setAuthMode] = useState(() => {
    return window.location.pathname === '/register' ? 'register' : 'login';
  });

  const [isAuthView, setIsAuthView] = useState(() => {
    return window.location.pathname === '/login' || window.location.pathname === '/auth' || window.location.pathname === '/register';
  });

  const [activeTab, setActiveTab] = useState(() => {
    const tabFromUrl = getTabFromPath(window.location.pathname);
    if (tabFromUrl && tabFromUrl !== 'overview') return tabFromUrl;
    return localStorage.getItem('retailmind_active_tab') || 'dashboard';
  });

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarCollapsed, setIsDesktopSidebarCollapsed] = useState(() => {
    return localStorage.getItem('retailmind_sidebar_collapsed') === 'true';
  });

  const toggleDesktopSidebar = () => {
    setIsDesktopSidebarCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('retailmind_sidebar_collapsed', String(next));
      return next;
    });
  };

  const handleTabChange = (tabId, pushHistory = true) => {
    if (user && !isTabAllowedForRole(user, tabId)) {
      console.warn(`[Permissions] Role ${user.role} is not permitted to access ${tabId}`);
      return;
    }
    setActiveTab(tabId);
    setIsMobileSidebarOpen(false);
    localStorage.setItem('retailmind_active_tab', tabId);

    const targetPath = getPathFromTab(tabId);
    if (pushHistory && window.location.pathname !== targetPath) {
      window.history.pushState({ tab: tabId }, '', targetPath);
    }
  };

  // Enforce role permission if activeTab is restricted for the current user
  useEffect(() => {
    if (user && !isTabAllowedForRole(user, activeTab)) {
      const role = normalizeRole(user.role);
      const fallbackTab =
        role === 'supplier'
          ? 'supplier-portal'
          : role === 'staff' && Array.isArray(user.permissions) && user.permissions.length > 0
          ? user.permissions[0]
          : 'dashboard';
      setActiveTab(fallbackTab);
      localStorage.setItem('retailmind_active_tab', fallbackTab);
      const targetPath = getPathFromTab(fallbackTab);
      window.history.replaceState({ tab: fallbackTab }, '', targetPath);
    }
  }, [user, activeTab]);

  useEffect(() => {
    if (!user) {
      const handleUnauthPopState = () => {
        const path = window.location.pathname;
        if (path === '/login' || path === '/auth') {
          setIsAuthView(true);
          setAuthMode('login');
        } else if (path === '/register') {
          setIsAuthView(true);
          setAuthMode('register');
        } else {
          setIsAuthView(false);
        }
      };

      window.addEventListener('popstate', handleUnauthPopState);
      return () => window.removeEventListener('popstate', handleUnauthPopState);
    }

    const currentTabFromUrl = getTabFromPath(window.location.pathname);
    const targetTab = currentTabFromUrl || activeTab;
    const targetPath = getPathFromTab(targetTab);

    window.history.replaceState({ tab: targetTab }, '', targetPath);

    const handlePopState = (event) => {
      const tabFromState = event.state?.tab;
      const tabFromUrl = getTabFromPath(window.location.pathname);
      const newTab = tabFromState || tabFromUrl || 'dashboard';

      if (VALID_TABS.includes(newTab)) {
        setActiveTab(newTab);
        localStorage.setItem('retailmind_active_tab', newTab);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [user]);

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('retailmind_theme') || 'dark';
  });

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const applyTheme = (currentTheme) => {
    if (currentTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.body.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
      document.body.setAttribute('data-theme', 'light');
    }
  };

  useEffect(() => {
    // Landing and auth views are authored dark-only, so the saved theme
    // only takes effect once a session is active.
    applyTheme(user ? theme : 'dark');
  }, [theme, user]);

  useEffect(() => {
    const verifyUserSession = async () => {
      const token = localStorage.getItem('retailmind_token');
      if (!token) {
        setUser(null);
        localStorage.removeItem('retailmind_user');
        return;
      }
      try {
        const freshUser = await getMeApi();
        const fullUser = { ...freshUser, token };
        setUser(fullUser);
        localStorage.setItem('retailmind_user', JSON.stringify(fullUser));
      } catch (err) {
        console.warn('Session check failed or server offline:', err);
        // Only invalidate if token was rejected by server (401/403)
        if (err.status === 401 || err.status === 403 || (err.message && err.message.includes('401'))) {
          localStorage.removeItem('retailmind_user');
          localStorage.removeItem('retailmind_token');
          localStorage.removeItem('retailmind_active_tab');
          setUser(null);
        }
      }
    };

    verifyUserSession();
  }, []);

  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('retailmind_theme', next);
      return next;
    });
  };

  const [transitionState, setTransitionState] = useState({
    active: false,
    type: 'login', // 'login' | 'logout'
    user: null,
  });

  const handleLoginSuccess = (userData) => {
    const role = normalizeRole(userData.role);
    const normalizedUser = { ...userData, role };
    localStorage.setItem('retailmind_user', JSON.stringify(normalizedUser));
    if (normalizedUser.token) {
      localStorage.setItem('retailmind_token', normalizedUser.token);
    }
    let landingTab = 'dashboard';
    if (role === 'supplier') {
      landingTab = 'supplier-portal';
    } else if (role === 'staff' && Array.isArray(normalizedUser.permissions) && normalizedUser.permissions.length > 0) {
      landingTab = normalizedUser.permissions.includes('dashboard') ? 'dashboard' : normalizedUser.permissions[0];
    }
    setActiveTab(landingTab);
    localStorage.setItem('retailmind_active_tab', landingTab);
    window.history.replaceState({ tab: landingTab }, '', getPathFromTab(landingTab));

    setTransitionState({
      active: true,
      type: 'login',
      user: normalizedUser,
    });
  };

  const handleLoginTransitionComplete = () => {
    if (transitionState.user) {
      setUser(transitionState.user);
    }
    setTransitionState({ active: false, type: 'login', user: null });
  };



  const handleLogout = () => {
    setShowLogoutModal(false);
    setTransitionState({
      active: true,
      type: 'logout',
      user: user,
    });
  };

  const handleLogoutTransitionComplete = () => {
    localStorage.removeItem('retailmind_user');
    localStorage.removeItem('retailmind_token');
    localStorage.removeItem('retailmind_active_tab');
    setUser(null);
    setIsAuthView(true);
    setTransitionState({ active: false, type: 'logout', user: null });
  };

  const handleUpdateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('retailmind_user', JSON.stringify(updatedUser));
  };



  const getModuleTitle = (tab) => {
    switch (tab) {
      case 'dashboard': return 'Executive Dashboard';
      case 'products': return 'Product Catalog';
      case 'categories': return 'Category Taxonomy';
      case 'inventory': return 'Inventory Management';
      case 'stock-audit': return 'Stock Audit Trail';
      case 'billing': return 'Sales & POS';
      case 'customers': return 'Customers';
      case 'suppliers': return 'Suppliers Directory';
      case 'purchases': return 'Supply Chain & Purchase Orders';
      case 'supplier-portal': return 'Supplier Hub & PO Fulfillment';
      case 'ai-marketing': return 'AI Marketing Studio';
      case 'festivals': return 'Festival Campaigns';
      case 'insights': return 'Business Insights';
      case 'analytics': return 'Analytics';
      case 'notifications': return 'Notifications';
      case 'employees': return 'Employee Management';
      case 'settings': return 'Settings';
      case 'overview': return 'RetailMind Overview & Showcase';
      default: return 'RetailMind AI';
    }
  };

  const renderActiveTab = () => {
    if (user && !isTabAllowedForRole(user, activeTab)) {
      return <AccessRestricted role={user.role} onNavigate={handleTabChange} />;
    }
    switch (activeTab) {
      case 'overview': return <LandingPage onLaunchApp={() => handleTabChange('dashboard')} />;
      case 'dashboard': return <Dashboard onNavigate={handleTabChange} />;
      case 'products': return <Products />;
      case 'categories': return <Categories />;
      case 'inventory': return <Inventory onNavigate={handleTabChange} user={user} />;
      case 'stock-audit': return <StockAuditTrail onBack={() => handleTabChange('inventory')} />;
      case 'suppliers': return <Suppliers />;
      case 'customers': return <Customers />;
      case 'billing': return <Billing />;
      case 'purchases': return <Purchases />;
      case 'supplier-portal': return <SupplierPortal user={user} />;
      case 'ai-marketing': return <AIMarketing onNavigate={handleTabChange} />;
      case 'festivals': return <FestivalCalendar onNavigate={handleTabChange} />;
      case 'analytics': return <Analytics />;
      case 'notifications': return <Notifications />;
      case 'employees': return <Employees user={user} />;
      case 'settings': return <Settings user={user} onUpdateUser={handleUpdateUser} />;
      case 'insights': return <AIBusinessInsights onNavigate={handleTabChange} />;
      default: return normalizeRole(user?.role) === 'supplier' ? <SupplierPortal user={user} /> : <Dashboard onNavigate={handleTabChange} />;
    }
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-x-clip selection:bg-primary/30">
      {/* Global Auth / Logout Transition Overlay */}
      <AnimatePresence>
        {transitionState.active && (
          <AuthTransitionOverlay
            type={transitionState.type}
            duration={transitionState.type === 'login' ? 1100 : 950}
            onComplete={
              transitionState.type === 'login'
                ? handleLoginTransitionComplete
                : handleLogoutTransitionComplete
            }
          />
        )}
      </AnimatePresence>

      {/* Root Views with Smooth Cross-Fade & Blur */}
      <AnimatePresence mode="wait">
        {!user ? (
          <motion.div
            key="unauthenticated-root"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="min-h-screen w-full"
          >
            <AnimatePresence mode="wait">
              {isAuthView ? (
                <motion.div
                  key="auth"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="min-h-screen w-full bg-black text-foreground flex items-center justify-center"
                >
                  <Auth 
                    initialMode={authMode}
                    onLoginSuccess={handleLoginSuccess} 
                    onBackToLanding={() => {
                      setIsAuthView(false);
                      window.history.pushState({}, '', '/');
                    }} 
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="landing"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                >
                  <LandingPage 
                    onLaunchApp={(mode = 'login') => {
                      setAuthMode(mode);
                      setIsAuthView(true);
                      window.history.pushState({}, '', mode === 'register' ? '/register' : '/login');
                    }} 
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            key="authenticated-app"
            initial={{ opacity: 0, scale: 0.98, filter: 'blur(6px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.98, filter: 'blur(6px)' }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-h-screen bg-background text-foreground overflow-hidden selection:bg-primary/30 bg-ambient-pattern"
          >
            <Sidebar 
              activeTab={activeTab} 
              setActiveTab={handleTabChange} 
              user={user} 
              onLogout={() => setShowLogoutModal(true)} 
              isMobileOpen={isMobileSidebarOpen}
              onMobileClose={() => setIsMobileSidebarOpen(false)}
              isCollapsed={isDesktopSidebarCollapsed}
              onToggleCollapse={toggleDesktopSidebar}
            />
            
            <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
              <Header 
                title={getModuleTitle(activeTab)} 
                theme={theme} 
                toggleTheme={toggleTheme} 
                onNavigate={handleTabChange}
                onToggleMobileSidebar={() => setIsMobileSidebarOpen(prev => !prev)}
                user={user}
              />
              
              <main className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin overflow-touch bg-ambient-pattern">
                <div className="p-3 sm:p-5 md:p-6 lg:p-8 max-w-[1600px] mx-auto min-h-full">
                  <AnimatePresence mode="wait" initial={false}>
                    <PageTransition key={activeTab}>
                      {renderActiveTab()}
                    </PageTransition>
                  </AnimatePresence>
                </div>
              </main>
            </div>

            <ConfirmModal
              isOpen={showLogoutModal}
              onClose={() => setShowLogoutModal(false)}
              onConfirm={handleLogout}
              title="Confirm Logout"
              message="Are you sure you want to log out of RetailMind AI? You will need to sign in again to access your store workspace."
              confirmText="Yes, Log Out"
              cancelText="Cancel"
              variant="warning"
              icon={LogOut}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}