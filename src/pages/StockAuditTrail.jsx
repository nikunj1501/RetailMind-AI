import React, { useState, useEffect, useMemo } from 'react';
import { getInventoryLogs } from '../api';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  AlertCircle,
  Search,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  PackageCheck,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  User,
  Hash,
  Clock,
  RotateCcw,
  ArrowUpDown,
  X,
  Filter,
} from 'lucide-react';
import { cn } from '../utils/utils';
import CustomSelect from '../components/ui/CustomSelect';

const PAGE_SIZE = 15;

const TYPE_CONFIG = {
  STOCK_IN: { label: 'Stock In', color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', icon: ArrowDownRight },
  'Stock In': { label: 'Stock In', color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', icon: ArrowDownRight },
  STOCK_OUT: { label: 'Stock Out', color: 'text-red-400', bg: 'bg-red-400/10', border: 'border-red-400/20', icon: ArrowUpRight },
  'Stock Out': { label: 'Stock Out', color: 'text-red-400', bg: 'bg-red-400/10', border: 'border-red-400/20', icon: ArrowUpRight },
  ADJUSTMENT: { label: 'Adjustment', color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20', icon: AlertCircle },
  ADJUSTMENT_OVERRIDE: { label: 'Adjustment', color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20', icon: AlertCircle },
};

const getTypeConfig = (type) =>
  TYPE_CONFIG[type] || { label: type, color: 'text-muted-foreground', bg: 'bg-muted/40', border: 'border-border', icon: Activity };

function StatCard({ icon: Icon, label, value, sub, colorClass }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-4 shadow-sm">
      <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center shrink-0', colorClass)}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xl font-bold text-foreground leading-tight">{value}</p>
        {sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}

export default function StockAuditTrail({ onBack }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [timeframeFilter, setTimeframeFilter] = useState('ALL'); // 'ALL' | 'TODAY' | '7D' | '30D'
  const [sortBy, setSortBy] = useState('DATE_DESC'); // 'DATE_DESC' | 'DATE_ASC' | 'QTY_DESC'
  const [page, setPage] = useState(1);

  const load = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);
      const data = await getInventoryLogs().catch(() => []);
      setLogs(Array.isArray(data) ? data : []);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const getLogCategory = (log) => {
    const t = (log.type || log.movementType || '').toUpperCase().replace(/[\s_-]+/g, '_');
    if (t === 'STOCK_IN' || t === 'PURCHASE_RECEIPT' || t === 'TRANSFER_IN' || t === 'SALES_RETURN') return 'STOCK_IN';
    if (t === 'STOCK_OUT' || t === 'SALE' || t === 'TRANSFER_OUT' || t === 'DAMAGE' || t === 'EXPIRY' || t === 'PURCHASE_RETURN') return 'STOCK_OUT';
    if (t === 'ADJUSTMENT' || t === 'ADJUSTMENT_OVERRIDE' || t === 'STOCK_ADJUSTMENT') return 'ADJUSTMENT';
    return 'ADJUSTMENT';
  };

  const stats = useMemo(() => {
    const stockIn = logs.filter((l) => getLogCategory(l) === 'STOCK_IN');
    const stockOut = logs.filter((l) => getLogCategory(l) === 'STOCK_OUT');
    const adjustments = logs.filter((l) => getLogCategory(l) === 'ADJUSTMENT');
    const totalQtyIn = stockIn.reduce((s, l) => s + (Number(l.quantity) || 0), 0);
    const totalQtyOut = stockOut.reduce((s, l) => s + (Number(l.quantity) || 0), 0);
    return { total: logs.length, stockIn: stockIn.length, stockOut: stockOut.length, adjustments: adjustments.length, totalQtyIn, totalQtyOut };
  }, [logs]);

  const hasActiveFilters = search || typeFilter !== 'ALL' || timeframeFilter !== 'ALL' || sortBy !== 'DATE_DESC';

  const handleClearFilters = () => {
    setSearch('');
    setTypeFilter('ALL');
    setTimeframeFilter('ALL');
    setSortBy('DATE_DESC');
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    const thirtyDaysAgo = now.getTime() - 30 * 24 * 60 * 60 * 1000;

    let list = logs.filter((log) => {
      const name = (log.productName || log.productId?.title || '').toLowerCase();
      const reason = (log.reason || '').toLowerCase();
      const by = (log.performedBy || '').toLowerCase();
      const matchSearch = !q || name.includes(q) || reason.includes(q) || by.includes(q);
      const matchType = typeFilter === 'ALL' || getLogCategory(log) === typeFilter;

      let matchTime = true;
      if (timeframeFilter !== 'ALL') {
        const logTime = new Date(log.createdAt).getTime();
        if (timeframeFilter === 'TODAY') matchTime = logTime >= startOfToday;
        else if (timeframeFilter === '7D') matchTime = logTime >= sevenDaysAgo;
        else if (timeframeFilter === '30D') matchTime = logTime >= thirtyDaysAgo;
      }

      return matchSearch && matchType && matchTime;
    });

    if (sortBy === 'DATE_DESC') {
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } else if (sortBy === 'DATE_ASC') {
      list.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    } else if (sortBy === 'QTY_DESC') {
      list.sort((a, b) => (b.quantity || 0) - (a.quantity || 0));
    }

    return list;
  }, [logs, search, typeFilter, timeframeFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSearchChange = (e) => { setSearch(e.target.value); setPage(1); };
  const handleTypeFilter = (t) => { setTypeFilter(t); setPage(1); };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const formatTime = (d) => d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : '';
  const stockDelta = (log) => {
    const prev = log.previousStock ?? null;
    const next = log.newStock ?? null;
    return prev !== null && next !== null ? next - prev : null;
  };

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
    .reduce((acc, p, i, arr) => {
      if (i > 0 && p - arr[i - 1] > 1) acc.push('…');
      acc.push(p);
      return acc;
    }, []);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {onBack && (
            <button onClick={onBack} className="p-2 rounded-lg border border-border hover:bg-muted transition-colors" title="Back to Inventory">
              <ChevronLeft className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
          <div>
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Activity className="w-6 h-6 text-primary" />
              Stock Audit Trail
            </h2>
            <p className="text-sm text-muted-foreground">Complete history of all inventory movements &amp; adjustments.</p>
          </div>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium text-sm rounded-lg hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-60"
        >
          <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={PackageCheck} label="Total Events"     value={stats.total}       colorClass="bg-primary/10 text-primary" />
        <StatCard icon={TrendingDown} label="Stock In Events"  value={stats.stockIn}     sub={`+${stats.totalQtyIn} units`}  colorClass="bg-emerald-500/10 text-emerald-500" />
        <StatCard icon={TrendingUp}   label="Stock Out Events" value={stats.stockOut}    sub={`-${stats.totalQtyOut} units`} colorClass="bg-red-400/10 text-red-400" />
        <StatCard icon={AlertCircle}  label="Adjustments"      value={stats.adjustments} colorClass="bg-amber-400/10 text-amber-400" />
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 bg-card p-3 rounded-xl border border-border shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search product, reason, performed by…"
              value={search}
              onChange={handleSearchChange}
              className="w-full pl-9 pr-8 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition"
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
            {/* Timeframe Filter Select */}
            <CustomSelect
              value={timeframeFilter}
              onChange={(val) => {
                setTimeframeFilter(val);
                setPage(1);
              }}
              icon={CalendarDays}
              className="min-w-[150px]"
              options={[
                { value: 'ALL', label: 'All Time' },
                { value: 'TODAY', label: 'Today' },
                { value: '7D', label: 'Last 7 Days' },
                { value: '30D', label: 'Last 30 Days' },
              ]}
            />

            {/* Event Type Filter Select */}
            <CustomSelect
              value={typeFilter}
              onChange={(val) => {
                setTypeFilter(val);
                setPage(1);
              }}
              icon={Filter}
              className="min-w-[160px]"
              options={[
                { value: 'ALL', label: `All Events (${stats.total})` },
                { value: 'STOCK_IN', label: `Stock In (${stats.stockIn})` },
                { value: 'STOCK_OUT', label: `Stock Out (${stats.stockOut})` },
                { value: 'ADJUSTMENT', label: `Adjustment (${stats.adjustments})` },
              ]}
            />

            {/* Sort Select */}
            <CustomSelect
              value={sortBy}
              onChange={(val) => {
                setSortBy(val);
                setPage(1);
              }}
              icon={ArrowUpDown}
              className="min-w-[170px]"
              options={[
                { value: 'DATE_DESC', label: 'Newest Events First' },
                { value: 'DATE_ASC', label: 'Oldest Events First' },
                { value: 'QTY_DESC', label: 'Highest Quantity' },
              ]}
            />

            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                title="Reset all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="h-64 flex items-center justify-center">
            <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-muted-foreground gap-3">
            <Activity className="w-12 h-12 opacity-15" />
            <p className="text-sm font-medium text-foreground">No audit records match your filters</p>
            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-xs font-semibold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto scrollbar-thin overflow-touch">
              <table className="w-full min-w-[850px] text-sm text-left">
                <thead className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground bg-muted/50 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3 w-8">#</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Reason / Notes</th>
                    <th className="px-4 py-3 text-center">Qty Change</th>
                    <th className="px-4 py-3 text-center">Prev Stock</th>
                    <th className="px-4 py-3 text-center">New Stock</th>
                    <th className="px-4 py-3">Performed By</th>
                    <th className="px-4 py-3">Date &amp; Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginated.map((log, idx) => {
                    const cfg = getTypeConfig(log.type);
                    const Icon = cfg.icon;
                    const delta = stockDelta(log);
                    const rowNum = (page - 1) * PAGE_SIZE + idx + 1;
                    return (
                      <tr key={log._id || idx} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3 text-xs text-muted-foreground">{rowNum}</td>
                        <td className="px-4 py-3">
                          <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide border', cfg.color, cfg.bg, cfg.border)}>
                            <Icon className="w-3 h-3" />
                            {cfg.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground leading-tight">
                            {log.productName || log.productId?.title || 'Unknown Product'}
                          </p>
                          {log.sku && (
                            <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                              <Hash className="w-2.5 h-2.5" />{log.sku}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground max-w-[200px]">
                          <span className="line-clamp-2">{log.reason || '—'}</span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {delta !== null ? (
                            <span className={cn('text-sm font-bold', delta > 0 ? 'text-emerald-500' : delta < 0 ? 'text-red-400' : 'text-muted-foreground')}>
                              {delta > 0 ? `+${delta}` : delta}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground font-semibold">{log.quantity != null ? `${log.quantity}` : '—'}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center text-sm text-muted-foreground">{log.previousStock ?? '—'}</td>
                        <td className="px-4 py-3 text-center">
                          <span className="text-sm font-semibold text-foreground">{log.newStock ?? '—'}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 text-xs text-foreground">
                            <User className="w-3 h-3 text-muted-foreground" />
                            {log.performedBy || 'System'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-xs text-foreground flex items-center gap-1">
                            <CalendarDays className="w-3 h-3 text-muted-foreground" />
                            {formatDate(log.createdAt)}
                          </p>
                          <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Clock className="w-2.5 h-2.5" />
                            {formatTime(log.createdAt)}
                          </p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20">
              <p className="text-xs text-muted-foreground">
                Showing <span className="font-medium text-foreground">{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)}</span> of{' '}
                <span className="font-medium text-foreground">{filtered.length}</span> records
              </p>
              <div className="flex items-center gap-1">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-md border border-border hover:bg-muted transition-colors disabled:opacity-40">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {pageNumbers.map((p, i) =>
                  p === '…' ? (
                    <span key={`dots-${i}`} className="px-1 text-muted-foreground text-xs">…</span>
                  ) : (
                    <button key={p} onClick={() => setPage(p)} className={cn('w-7 h-7 text-xs rounded-md border transition-colors', page === p ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-muted text-foreground')}>
                      {p}
                    </button>
                  )
                )}
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-md border border-border hover:bg-muted transition-colors disabled:opacity-40">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
