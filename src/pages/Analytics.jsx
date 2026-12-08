import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getAnalytics } from '../api';
import {
  TrendingUp,
  ShoppingBag,
  IndianRupee,
  Calendar,
  Layers,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  CreditCard,
  Search,
  X,
  Receipt,
  Smartphone,
  Banknote,
  Building2,
} from 'lucide-react';
import { cn } from '../utils/utils';
import CustomSelect from '../components/ui/CustomSelect';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  PieChart as RechartsPie,
  Pie,
  Cell,
} from 'recharts';

const PERIOD_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'this_month', label: 'This month' },
  { value: 'last_month', label: 'Last month' },
  { value: 'this_year', label: 'This year' },
  { value: 'all', label: 'All time' },
];

const TENDER_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6'];

export default function Analytics() {
  const [period, setPeriod] = useState('30d');
  const [category, setCategory] = useState('all');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [productTab, setProductTab] = useState('all'); // 'all' | 'top' | 'slow' | 'risk'
  const [productSearch, setProductSearch] = useState('');
  const [chartMetric, setChartMetric] = useState('revenue'); // 'revenue' | 'orders'

  const fetchAnalytics = useCallback(async (overrides = {}) => {
    try {
      setLoading(true);
      const activePeriod = overrides.period !== undefined ? overrides.period : period;
      const activeCategory = overrides.category !== undefined ? overrides.category : category;

      const params = {};
      if (activePeriod) params.period = activePeriod;
      if (activeCategory && activeCategory !== 'all') params.category = activeCategory;

      const res = await getAnalytics(params);
      setData(res);
    } catch (err) {
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  }, [period, category]);

  useEffect(() => {
    fetchAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const kpis = data?.kpis || {};
  const revenueTrend = data?.revenueTrend || [];
  const categoryPerformance = data?.categoryPerformance || [];
  const productPerformance = data?.productPerformance || {
    top: data?.topProducts || [],
    slow: data?.slowProducts || [],
    stockoutRisk: data?.stockoutRisk || [],
  };
  const salesByPaymentMethod = data?.salesByPaymentMethod || [];

  // Dynamic category options from live response
  const categoryOptions = useMemo(() => {
    const fromApi = data?.availableCategories || [];
    const fromCats = (data?.categoryPerformance || []).map((c) => c.name);
    const combined = Array.from(new Set([...fromApi, ...fromCats])).filter(Boolean).sort();
    return [
      { value: 'all', label: 'All Categories' },
      ...combined.map((c) => ({ value: c, label: c })),
    ];
  }, [data?.availableCategories, data?.categoryPerformance]);

  // Donut chart & tender data
  const pieData = useMemo(() => {
    return salesByPaymentMethod.map((item, idx) => ({
      name: item.method || 'Unknown',
      value: item.amount || 0,
      share: item.share || 0,
      color: TENDER_COLORS[idx % TENDER_COLORS.length],
    }));
  }, [salesByPaymentMethod]);

  const totalTenderAmount = useMemo(() => {
    return pieData.reduce((acc, curr) => acc + curr.value, 0);
  }, [pieData]);

  // Combined product catalog
  const allProducts = useMemo(() => {
    const top = productPerformance.top || data?.topProducts || [];
    const slow = productPerformance.slow || data?.slowProducts || [];
    const risk = productPerformance.stockoutRisk || data?.stockoutRisk || [];

    const map = new Map();
    [...top, ...slow, ...risk].forEach((p) => {
      const id = p.productId || p._id || p.name;
      if (!map.has(id)) map.set(id, p);
    });
    return Array.from(map.values());
  }, [productPerformance, data]);

  const activeProducts = useMemo(() => {
    let list = allProducts;
    if (productTab === 'top') list = productPerformance.top || data?.topProducts || [];
    else if (productTab === 'slow') list = productPerformance.slow || data?.slowProducts || [];
    else if (productTab === 'risk') list = productPerformance.stockoutRisk || data?.stockoutRisk || [];

    if (!productSearch.trim()) return list;
    const q = productSearch.toLowerCase().trim();
    return list.filter((p) => {
      const name = (p.name || p.productName || '').toLowerCase();
      const cat = (p.category || '').toLowerCase();
      return name.includes(q) || cat.includes(q);
    });
  }, [productTab, allProducts, productPerformance, data, productSearch]);

  const getTenderIcon = (method = '') => {
    const m = method.toLowerCase();
    if (m.includes('upi') || m.includes('qr') || m.includes('scan')) return Smartphone;
    if (m.includes('cash')) return Banknote;
    if (m.includes('card')) return CreditCard;
    if (m.includes('bank') || m.includes('net')) return Building2;
    return Receipt;
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full pb-12 px-2 sm:px-4">
      {/* ── 1. Clean Header with Minimal Controls ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h1 className="text-xl font-bold text-foreground tracking-tight">Analytics</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Sales overview, margins, category performance, and inventory health.
          </p>
        </div>

        {/* Date & Category Filters + Refresh */}
        <div className="flex flex-wrap items-center gap-2.5">
          <CustomSelect
            value={period}
            onChange={(val) => {
              setPeriod(val);
              fetchAnalytics({ period: val });
            }}
            icon={Calendar}
            size="sm"
            className="w-36"
            options={PERIOD_OPTIONS}
          />

          <CustomSelect
            value={category}
            onChange={(val) => {
              setCategory(val);
              fetchAnalytics({ category: val });
            }}
            icon={Layers}
            size="sm"
            className="w-40"
            options={categoryOptions}
          />

          <button
            onClick={() => fetchAnalytics()}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card hover:bg-muted border border-border text-xs font-medium text-foreground transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh analytics data"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin text-primary')} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {loading && !data ? (
        <div className="flex flex-col items-center justify-center min-h-[320px] text-muted-foreground gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-xs">Loading analytics...</span>
        </div>
      ) : (
        <>
          {/* ── 2. Primary 4 KPI Metrics ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Revenue */}
            <div className="bg-card border border-border rounded-xl p-4 shadow-xs">
              <div className="flex items-center justify-between text-muted-foreground mb-1.5">
                <span className="text-xs font-medium">Total Revenue</span>
                <IndianRupee className="w-4 h-4 text-primary" />
              </div>
              <div className="text-2xl font-bold text-foreground tracking-tight">
                {formatCurrency(kpis.grossRevenue)}
              </div>
              <div className="flex items-center gap-1.5 mt-2 text-xs">
                {kpis.revenueGrowth !== null && kpis.revenueGrowth !== undefined && (
                  <span
                    className={cn(
                      'inline-flex items-center font-medium',
                      kpis.revenueGrowth >= 0 ? 'text-emerald-500' : 'text-rose-500'
                    )}
                  >
                    {kpis.revenueGrowth >= 0 ? (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5" />
                    )}
                    {Math.abs(kpis.revenueGrowth)}%
                  </span>
                )}
                <span className="text-muted-foreground">vs previous period</span>
              </div>
            </div>

            {/* Gross Profit */}
            <div className="bg-card border border-border rounded-xl p-4 shadow-xs">
              <div className="flex items-center justify-between text-muted-foreground mb-1.5">
                <span className="text-xs font-medium">Gross Profit</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-foreground tracking-tight">
                {formatCurrency(kpis.grossProfit)}
              </div>
              <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                <span className="font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded text-[11px]">
                  {kpis.grossMarginPct || 0}% margin
                </span>
                <span>net of product cost</span>
              </div>
            </div>

            {/* Average Order Value */}
            <div className="bg-card border border-border rounded-xl p-4 shadow-xs">
              <div className="flex items-center justify-between text-muted-foreground mb-1.5">
                <span className="text-xs font-medium">Average Order Value</span>
                <ShoppingBag className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-2xl font-bold text-foreground tracking-tight">
                {formatCurrency(kpis.avgOrderValue)}
              </div>
              <div className="mt-2 text-xs text-muted-foreground">
                <strong className="text-foreground">{kpis.totalUnits || 0}</strong> total units sold
              </div>
            </div>

            {/* Orders */}
            <div className="bg-card border border-border rounded-xl p-4 shadow-xs">
              <div className="flex items-center justify-between text-muted-foreground mb-1.5">
                <span className="text-xs font-medium">Completed Orders</span>
                <Receipt className="w-4 h-4 text-purple-400" />
              </div>
              <div className="text-2xl font-bold text-foreground tracking-tight">
                {kpis.totalOrders || 0}
              </div>
              <div className="mt-2 text-xs text-muted-foreground">
                Across <strong className="text-foreground">{kpis.customerCount || 0}</strong> customers
              </div>
            </div>
          </div>

          {/* ── 3. Sales Trend Chart ── */}
          <div className="bg-card border border-border rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Sales Trend</h2>
                <p className="text-xs text-muted-foreground">Revenue and order volume over time.</p>
              </div>

              {/* Metric Toggle */}
              <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border border-border text-xs">
                <button
                  onClick={() => setChartMetric('revenue')}
                  className={cn(
                    'px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer',
                    chartMetric === 'revenue' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                  )}
                >
                  Revenue
                </button>
                <button
                  onClick={() => setChartMetric('orders')}
                  className={cn(
                    'px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer',
                    chartMetric === 'orders' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                  )}
                >
                  Orders
                </button>
              </div>
            </div>

            <div className="h-56 w-full">
              {revenueTrend.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                  No sales recorded in this period.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueTrend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                    <XAxis
                      dataKey="date"
                      stroke="#71717a"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      dy={5}
                      tickFormatter={(d) => {
                        if (!d) return '';
                        const p = d.split('-');
                        if (p.length === 3) {
                          const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
                          return `${parseInt(p[2], 10)} ${months[parseInt(p[1], 10) - 1]}`;
                        }
                        return d;
                      }}
                    />
                    <YAxis
                      stroke="#71717a"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) =>
                        chartMetric === 'revenue'
                          ? `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`
                          : v
                      }
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: '#18181b',
                        borderColor: '#27272a',
                        borderRadius: '0.5rem',
                        fontSize: '12px',
                        color: '#f4f4f5',
                      }}
                      formatter={(val) => [
                        chartMetric === 'revenue' ? `₹${Number(val || 0).toLocaleString('en-IN')}` : `${val} orders`,
                        chartMetric === 'revenue' ? 'Revenue' : 'Orders',
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey={chartMetric === 'revenue' ? 'revenue' : 'orders'}
                      stroke="#6366f1"
                      strokeWidth={2}
                      fill="url(#chartGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* ── 4. Category Performance & Payment Methods ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Category Performance Table (2 cols) */}
            <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5 shadow-xs flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Category Performance</h2>
                  <p className="text-xs text-muted-foreground">Sales distribution and gross margins per category.</p>
                </div>
                <span className="text-xs text-muted-foreground">
                  {categoryPerformance.length} categories
                </span>
              </div>

              <div className="overflow-x-auto scrollbar-thin overflow-touch flex-1">
                <table className="w-full min-w-[460px] text-xs text-left">
                  <thead className="text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                    <tr>
                      <th className="py-2 px-2.5">Category</th>
                      <th className="py-2 px-2.5 text-right">Revenue</th>
                      <th className="py-2 px-2.5 text-left pl-5">Share</th>
                      <th className="py-2 px-2.5 text-right">Units</th>
                      <th className="py-2 px-2.5 text-right">Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {categoryPerformance.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-muted-foreground">
                          No category data found for this period.
                        </td>
                      </tr>
                    ) : (
                      categoryPerformance.map((c, idx) => (
                        <tr key={idx} className="hover:bg-muted/20 transition-colors">
                          <td className="py-2.5 px-2.5 font-medium text-foreground">
                            {c.name}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-semibold text-foreground">
                            {formatCurrency(c.revenue)}
                          </td>
                          <td className="py-2.5 px-2.5 pl-5">
                            <div className="flex items-center gap-2 max-w-[120px]">
                              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-primary rounded-full"
                                  style={{ width: `${Math.min(100, Math.max(5, c.share))}%` }}
                                />
                              </div>
                              <span className="text-[11px] text-muted-foreground w-9 text-right">{c.share}%</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-muted-foreground">
                            {c.units}
                          </td>
                          <td className="py-2.5 px-2.5 text-right">
                            <span
                              className={cn(
                                'text-[11px] font-semibold px-2 py-0.5 rounded',
                                c.margin >= 30
                                  ? 'text-emerald-400 bg-emerald-500/10'
                                  : c.margin >= 15
                                  ? 'text-blue-400 bg-blue-500/10'
                                  : 'text-amber-400 bg-amber-500/10'
                              )}
                            >
                              {c.margin}%
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Payment Methods (1 col) */}
            <div className="bg-card border border-border rounded-xl p-5 shadow-xs flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Payment Methods</h2>
                  <p className="text-xs text-muted-foreground">Tender distribution across transactions.</p>
                </div>
                <span className="text-xs font-semibold text-foreground">
                  {formatCurrency(totalTenderAmount)}
                </span>
              </div>

              {pieData.length === 0 ? (
                <div className="h-44 flex items-center justify-center text-xs text-muted-foreground">
                  No payment data available.
                </div>
              ) : (
                <div className="flex flex-col gap-3 flex-1 justify-center">
                  {/* Clean Minimal Donut */}
                  <div className="relative h-36 w-full flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPie>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={46}
                          outerRadius={62}
                          paddingAngle={pieData.length > 1 ? 3 : 0}
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="#18181b" strokeWidth={2} />
                          ))}
                        </Pie>
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: '#18181b',
                            borderColor: '#27272a',
                            borderRadius: '0.5rem',
                            fontSize: '11px',
                          }}
                          formatter={(v, name) => [`₹${Number(v || 0).toLocaleString('en-IN')}`, name]}
                        />
                      </RechartsPie>
                    </ResponsiveContainer>

                    {/* Minimal Center Label */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                        Total
                      </span>
                      <span className="text-sm font-bold text-foreground">
                        {formatCurrency(totalTenderAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Clean List */}
                  <div className="space-y-1.5 pt-2 border-t border-border/60">
                    {pieData.map((item) => {
                      const Icon = getTenderIcon(item.name);
                      return (
                        <div key={item.name} className="flex items-center justify-between text-xs py-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                            <span className="text-foreground font-medium">{item.name}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-foreground">{formatCurrency(item.value)}</span>
                            <span className="text-muted-foreground w-9 text-right text-[11px]">{item.share}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── 5. Product Performance Table ── */}
          <div className="bg-card border border-border rounded-xl p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Product Performance</h2>
                <p className="text-xs text-muted-foreground">Demand velocity and current stock status.</p>
              </div>

              {/* Filter Tabs & Quick Search */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border border-border text-xs">
                  <button
                    onClick={() => setProductTab('all')}
                    className={cn(
                      'px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer',
                      productTab === 'all' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                    )}
                  >
                    All ({allProducts.length})
                  </button>
                  <button
                    onClick={() => setProductTab('top')}
                    className={cn(
                      'px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer',
                      productTab === 'top' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                    )}
                  >
                    Top ({productPerformance.top?.length || 0})
                  </button>
                  <button
                    onClick={() => setProductTab('slow')}
                    className={cn(
                      'px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer',
                      productTab === 'slow' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                    )}
                  >
                    Slow Moving ({productPerformance.slow?.length || 0})
                  </button>
                  <button
                    onClick={() => setProductTab('risk')}
                    className={cn(
                      'px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer',
                      productTab === 'risk' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                    )}
                  >
                    Low Stock ({productPerformance.stockoutRisk?.length || 0})
                  </button>
                </div>

                {/* Search */}
                <div className="relative w-44">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search product..."
                    className="w-full pl-8 pr-7 py-1 text-xs bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  {productSearch && (
                    <button
                      onClick={() => setProductSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Clean Products Table */}
            <div className="overflow-x-auto scrollbar-thin overflow-touch">
              <table className="w-full min-w-[620px] text-xs text-left">
                <thead className="text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                  <tr>
                    <th className="py-2.5 px-3">Product</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3 text-right">Units Sold</th>
                    <th className="py-2.5 px-3 text-right">Revenue</th>
                    <th className="py-2.5 px-3 text-right">Current Stock</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {activeProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-muted-foreground">
                        {productSearch ? `No products matching "${productSearch}".` : 'No products found.'}
                      </td>
                    </tr>
                  ) : (
                    activeProducts.map((p, idx) => (
                      <tr key={p.productId || idx} className="hover:bg-muted/20 transition-colors">
                        <td className="py-2.5 px-3 font-medium text-foreground">
                          {p.name || p.productName || 'Product'}
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground">
                          {p.category || 'General'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium text-foreground">
                          {p.unitsSold}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-foreground">
                          {formatCurrency(p.revenue)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-muted-foreground">
                          <span
                            className={cn(
                              'font-medium',
                              p.currentStock <= 10 ? 'text-rose-400 font-semibold' : 'text-foreground'
                            )}
                          >
                            {p.currentStock}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span
                            className={cn(
                              'inline-block px-2 py-0.5 rounded text-[11px] font-medium',
                              p.classification === 'TOP_PERFORMER'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : p.classification === 'STOCKOUT_RISK'
                                ? 'bg-rose-500/10 text-rose-400'
                                : p.classification === 'SLOW_MOVING'
                                ? 'bg-amber-500/10 text-amber-400'
                                : 'bg-muted text-muted-foreground'
                            )}
                          >
                            {p.classification === 'TOP_PERFORMER'
                              ? 'Top Selling'
                              : p.classification === 'STOCKOUT_RISK'
                              ? 'Low Stock'
                              : p.classification === 'SLOW_MOVING'
                              ? 'Slow Moving'
                              : 'Normal'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
