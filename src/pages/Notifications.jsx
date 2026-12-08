import React, { useState, useEffect, useMemo } from 'react';
import { getNotifications, markNotificationRead, clearNotifications } from '../api';
import { 
  Bell, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  BellDot,
  Search,
  Filter,
  RotateCcw,
  X,
  CheckCheck,
  ArrowUpDown
} from 'lucide-react';
import { cn } from '../utils/utils';
import CustomSelect from '../components/ui/CustomSelect';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'UNREAD' | 'READ'
  const [typeFilter, setTypeFilter] = useState('ALL'); // 'ALL' | 'LOW_STOCK' | 'SCM' | 'SYSTEM'
  const [sortBy, setSortBy] = useState('NEWEST');

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const data = await getNotifications();
      setNotifications(data);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications(notifications.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const unread = notifications.filter(n => !n.isRead);
      await Promise.all(unread.map(n => markNotificationRead(n._id)));
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('Clear all notification alerts from the system?')) {
      try {
        await clearNotifications();
        setNotifications([]);
      } catch (err) {
        alert('Clear error: ' + err.message);
      }
    }
  };

  const getIcon = (type, severity) => {
    if (severity === 'high' || type === 'LOW_STOCK') return <AlertTriangle className="w-5 h-5 text-destructive" />;
    if (severity === 'medium') return <BellDot className="w-5 h-5 text-amber-500" />;
    return <Info className="w-5 h-5 text-primary" />;
  };

  const getNotificationCategory = (n) => {
    const t = (n.type || '').toUpperCase();
    if (t === 'LOW_STOCK' || n.severity === 'high') return 'LOW_STOCK';
    if (t.includes('PO') || t.includes('SUPPLIER') || t.includes('SCM') || t.includes('PURCHASE')) return 'SCM';
    return 'SYSTEM';
  };

  const counts = useMemo(() => {
    let unread = 0;
    let stock = 0;
    let scm = 0;
    let system = 0;

    notifications.forEach((n) => {
      if (!n.isRead) unread++;
      const cat = getNotificationCategory(n);
      if (cat === 'LOW_STOCK') stock++;
      else if (cat === 'SCM') scm++;
      else system++;
    });

    return { total: notifications.length, unread, stock, scm, system };
  }, [notifications]);

  const hasActiveFilters = search || statusFilter !== 'ALL' || typeFilter !== 'ALL' || sortBy !== 'NEWEST';

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setTypeFilter('ALL');
    setSortBy('NEWEST');
  };

  const handleAlertFilterChange = (val) => {
    if (val === 'UNREAD') {
      setStatusFilter('UNREAD');
      setTypeFilter('ALL');
    } else if (val === 'LOW_STOCK') {
      setStatusFilter('ALL');
      setTypeFilter('LOW_STOCK');
    } else if (val === 'SCM') {
      setStatusFilter('ALL');
      setTypeFilter('SCM');
    } else {
      setStatusFilter('ALL');
      setTypeFilter('ALL');
    }
  };

  const filtered = useMemo(() => {
    let list = notifications.filter((n) => {
      const q = search.toLowerCase();
      const matchSearch = !q || (n.title || '').toLowerCase().includes(q) || (n.message || '').toLowerCase().includes(q);

      let matchStatus = true;
      if (statusFilter === 'UNREAD') matchStatus = !n.isRead;
      else if (statusFilter === 'READ') matchStatus = n.isRead;

      let matchType = true;
      if (typeFilter !== 'ALL') {
        matchType = getNotificationCategory(n) === typeFilter;
      }

      return matchSearch && matchStatus && matchType;
    });

    if (sortBy === 'NEWEST') {
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } else if (sortBy === 'OLDEST') {
      list.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    }

    return list;
  }, [notifications, search, statusFilter, typeFilter, sortBy]);

  return (
    <div className="flex flex-col h-full gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight">System Alerts</h2>
            {counts.unread > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                {counts.unread} Unread
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">Manage your low stock warnings, sales alerts, and supply chain updates.</p>
        </div>
        <div className="flex items-center gap-2">
          {counts.unread > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-muted hover:bg-muted/80 text-foreground font-medium text-xs rounded-lg transition-colors border border-border"
            >
              <CheckCheck className="w-3.5 h-3.5 text-primary" />
              Mark All Read
            </button>
          )}
          {notifications.length > 0 && (
            <button 
              onClick={handleClearAll}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-destructive/10 text-destructive font-medium text-xs rounded-lg hover:bg-destructive/20 transition-colors shadow-xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 bg-card border border-border rounded-xl shadow-sm flex flex-col min-h-0 overflow-hidden">
        {/* Search & Filter Header */}
        <div className="p-3 border-b border-border bg-muted/20 flex flex-col gap-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search alerts by title or content..."
                className="w-full pl-9 pr-8 py-1.5 bg-background border border-border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Alert Category Dropdown */}
              <CustomSelect
                value={
                  statusFilter === 'UNREAD'
                    ? 'UNREAD'
                    : typeFilter === 'LOW_STOCK'
                    ? 'LOW_STOCK'
                    : typeFilter === 'SCM'
                    ? 'SCM'
                    : 'ALL'
                }
                onChange={handleAlertFilterChange}
                icon={Bell}
                className="min-w-[170px]"
                options={[
                  { value: 'ALL', label: `All Alerts (${counts.total})` },
                  { value: 'UNREAD', label: `Unread (${counts.unread})` },
                  { value: 'LOW_STOCK', label: `Stock Warnings (${counts.stock})` },
                  { value: 'SCM', label: `Supply Chain (${counts.scm})` },
                ]}
              />

              <CustomSelect
                value={sortBy}
                onChange={setSortBy}
                icon={ArrowUpDown}
                className="min-w-[165px]"
                options={[
                  { value: 'NEWEST', label: 'Newest Alerts First' },
                  { value: 'OLDEST', label: 'Oldest Alerts First' },
                ]}
              />

              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                  title="Reset filters"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex-1 overflow-auto scrollbar-thin p-4 sm:p-6">
          {loading ? (
            <div className="h-full flex items-center justify-center space-y-4 min-h-[250px]">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-center min-h-[250px] p-6">
              <Bell className="w-12 h-12 mb-3 opacity-20" />
              <p className="text-base font-semibold text-foreground">No alerts match your filter</p>
              <p className="text-xs mt-1">Try switching categories or clearing search keywords.</p>
              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-md text-xs font-semibold transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3 max-w-4xl mx-auto">
              {filtered.map((n) => (
                <div
                  key={n._id}
                  className={cn(
                    "relative flex gap-4 p-4 rounded-xl border transition-all duration-200",
                    !n.isRead 
                      ? "bg-background border-primary/30 shadow-sm" 
                      : "bg-muted/30 border-border/50 opacity-75 grayscale-[0.3]"
                  )}
                >
                  {!n.isRead && (
                    <span className="absolute top-4 right-4 w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_rgba(var(--primary),0.5)] animate-pulse" />
                  )}
                  
                  <div className="shrink-0 mt-0.5">
                    {getIcon(n.type, n.severity)}
                  </div>
                  
                  <div className="flex-1 min-w-0 pr-6">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-sm font-semibold text-foreground tracking-tight">{n.title}</h4>
                      <span className={cn(
                        "text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full border",
                        (n.severity === 'high' || n.type === 'LOW_STOCK') 
                          ? "bg-destructive/10 text-destructive border-destructive/20" 
                          : "bg-muted text-muted-foreground border-border"
                      )}>
                        {n.type || 'Alert'}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                      {n.message}
                    </p>
                    
                    <div className="flex items-center justify-between mt-auto">
                      <span className="text-xs font-medium text-muted-foreground/70">
                        {new Date(n.createdAt).toLocaleDateString(undefined, { 
                          weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' 
                        })}
                      </span>
                      
                      {!n.isRead && (
                        <button 
                          onClick={() => handleMarkRead(n._id)}
                          className="text-xs font-medium text-primary hover:text-primary/80 flex items-center gap-1.5 transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
