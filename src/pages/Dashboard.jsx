import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import AnimatedNumber from '../components/motion/AnimatedNumber';
import {
  getDashboardStats,
} from '../api';
import { 
  IndianRupee, 
  ShoppingCart, 
  PackageSearch, 
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  CreditCard,
  Plus,
  Sparkles,
  Lightbulb,
  BarChart3,
  AreaChart as AreaChartIcon,
  Calendar,
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  AreaChart,
  Area,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { cn } from '../utils/utils';
import CustomSelect from '../components/ui/CustomSelect';

const PERIOD_OPTIONS = [
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: 'this_month', label: 'This Month' },
  { id: 'this_year', label: 'This Year' },
  { id: 'all', label: 'All Time' },
];

function getYAxisConfig(chartData = [], metric = 'revenue') {
  const maxVal = Math.max(...chartData.map((d) => Number(d[metric]) || 0), 0);

  if (metric === 'orders') {
    if (maxVal <= 0) {
      return { domain: [0, 4], ticks: [0, 1, 2, 3, 4], width: 30 };
    }
    if (maxVal <= 4) {
      const top = Math.max(maxVal, 4);
      const ticks = Array.from({ length: top + 1 }, (_, i) => i);
      return { domain: [0, top], ticks, width: 30 };
    }
    // Calculate a clean integer step
    const roughStep = maxVal / 4;
    const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
    const normalized = roughStep / magnitude;
    let step = 1 * magnitude;
    if (normalized <= 1.2) step = 1 * magnitude;
    else if (normalized <= 2.5) step = 2 * magnitude;
    else if (normalized <= 5) step = 5 * magnitude;
    else step = 10 * magnitude;
    step = Math.max(1, Math.round(step));

    const top = Math.ceil(maxVal / step) * step;
    const ticks = [];
    for (let v = 0; v <= top; v += step) {
      ticks.push(v);
    }
    return {
      domain: [0, top],
      ticks,
      width: top >= 1000 ? 46 : top >= 100 ? 38 : 30,
    };
  }

  // metric === 'revenue'
  if (maxVal <= 0) {
    return { domain: [0, 1000], ticks: [0, 250, 500, 750, 1000], width: 48 };
  }

  const roughStep = maxVal / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  let step = 1 * magnitude;
  if (normalized <= 1.2) step = 1 * magnitude;
  else if (normalized <= 2.5) step = 2 * magnitude;
  else if (normalized <= 5) step = 5 * magnitude;
  else step = 10 * magnitude;

  const top = Math.ceil(maxVal / step) * step;
  const ticks = [];
  for (let v = 0; v <= top; v += step) {
    ticks.push(v);
  }

  let width = 52;
  if (top >= 10000000) width = 64;
  else if (top >= 100000) width = 56;
  else if (top >= 1000) width = 52;
  else width = 46;

  return { domain: [0, top], ticks, width };
}

function MetricCard({ title, value, subtitle, icon: Icon, trend, trendUp, index = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2, scale: 1.01, transition: { duration: 0.2 } }}
      className="p-5 rounded-xl border border-border bg-card shadow-xs hover:shadow-md transition-shadow duration-200 group"
    >
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
        <div className="p-2 rounded-lg bg-muted text-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">{value}</h2>
        <div className="flex items-center gap-2 text-xs">
          {trend && (
            <span className={cn("flex items-center font-medium", trendUp ? "text-emerald-500" : "text-rose-500")}>
              {trendUp ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingUp className="w-3 h-3 mr-1 rotate-180" />}
              {trend}
            </span>
          )}
          {subtitle && <span className="text-muted-foreground">{subtitle}</span>}
        </div>
      </div>
    </motion.div>
  );
}

export default function Dashboard({ onNavigate }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState('7d');
  const [metric, setMetric] = useState('revenue'); // 'revenue' | 'orders'
  const [chartType, setChartType] = useState('bar'); // 'bar' | 'area'


  const isInitialRef = React.useRef(true);

  const fetchStats = async (selectedPeriod = period, isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      else setChartLoading(true);

      const data = await getDashboardStats({ period: selectedPeriod });
      setStats(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
      if (isInitial) {
        setError('Could not connect to database. Make sure backend is running.');
      }
    } finally {
      if (isInitial) setLoading(false);
      else setChartLoading(false);
    }
  };

  useEffect(() => {
    fetchStats(period, isInitialRef.current);
    if (isInitialRef.current) {
      isInitialRef.current = false;
    }
  }, [period]);


  const { 
    totalRevenue = 0, 
    totalOrders = 0, 
    totalProducts = 0, 
    totalCustomers = 0, 
    lowStockCount = 0, 
    lowStockItems = [], 
    recentSales = [],
    periodRevenue = 0,
    periodOrders = 0,
    chartData = []
  } = stats || {};

  const yAxisConfig = React.useMemo(() => {
    return getYAxisConfig(chartData, metric);
  }, [chartData, metric]);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val || 0);
  };

  const formatYAxisTick = (value) => {
    if (metric === 'orders') {
      return `${Math.round(value)}`;
    }
    if (value === 0) return '₹0';
    if (value >= 10000000) return `₹${(value / 10000000).toFixed(value % 10000000 === 0 ? 0 : 1)}Cr`;
    if (value >= 100000) return `₹${(value / 100000).toFixed(value % 100000 === 0 ? 0 : 1)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
    return `₹${value}`;
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-4">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-muted-foreground animate-pulse">Loading dashboard metrics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 border border-destructive/50 bg-destructive/10 rounded-xl text-center max-w-md mx-auto mt-12">
        <AlertTriangle className="w-8 h-8 text-destructive mx-auto mb-3" />
        <h3 className="font-semibold text-destructive mb-2">Connection Error</h3>
        <p className="text-sm text-muted-foreground mb-4">{error}</p>
        <button 
          onClick={() => fetchStats(period, true)}
          className="px-4 py-2 bg-background border border-border rounded-md text-sm font-medium hover:bg-muted transition-colors"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Overview</h2>
          <p className="text-sm text-muted-foreground">Real-time enterprise metrics for your store.</p>
        </div>
        <button 
          onClick={() => onNavigate('billing')}
          className="inline-flex items-center justify-center px-4 py-2 bg-primary text-primary-foreground font-medium text-sm rounded-lg hover:bg-primary/90 transition-colors shadow-sm gap-2 cursor-pointer"
        >
          <CreditCard className="w-4 h-4" />
          Open POS Counter
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard 
          index={0}
          title="Total Revenue" 
          value={<AnimatedNumber value={totalRevenue || 0} prefix="₹" format={(val) => Math.round(val).toLocaleString('en-IN')} />} 
          subtitle="Live database total"
          icon={IndianRupee}
        />
        <MetricCard 
          index={1}
          title="Sales Orders" 
          value={<AnimatedNumber value={totalOrders || 0} />} 
          subtitle={<><AnimatedNumber value={totalCustomers || 0} /> active customers</>}
          icon={ShoppingCart}
        />
        <MetricCard 
          index={2}
          title="Total Catalog" 
          value={<AnimatedNumber value={totalProducts || 0} />} 
          subtitle="Active products"
          icon={PackageSearch}
        />
        <MetricCard 
          index={3}
          title="Low Stock Alerts" 
          value={<AnimatedNumber value={lowStockCount || 0} />} 
          subtitle={lowStockCount > 0 ? 'Require restocking' : null}
          icon={AlertTriangle}
          trend={lowStockCount > 0 ? "Action needed" : "All good"}
          trendUp={lowStockCount === 0}
        />
      </div>


      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Section */}
        <motion.div 
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-2 p-6 rounded-xl border border-border bg-card shadow-sm flex flex-col"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-lg">Sales Performance</h3>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-semibold">
                  {metric === 'revenue' ? formatCurrency(periodRevenue) : `${periodOrders} Orders`}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {metric === 'revenue' ? 'Revenue trend' : 'Order volume'} for{' '}
                <span className="font-medium text-foreground">
                  {PERIOD_OPTIONS.find((p) => p.id === period)?.label}
                </span>
              </p>
            </div>

            {/* Filter and Metric Controls */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Metric Toggle */}
              <div className="flex items-center p-0.5 bg-muted/60 border border-border rounded-lg text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setMetric('revenue')}
                  className={cn(
                    'px-2.5 py-1 rounded-md transition-all',
                    metric === 'revenue' 
                      ? 'bg-card text-foreground shadow-xs font-semibold' 
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  ₹ Revenue
                </button>
                <button
                  type="button"
                  onClick={() => setMetric('orders')}
                  className={cn(
                    'px-2.5 py-1 rounded-md transition-all',
                    metric === 'orders' 
                      ? 'bg-card text-foreground shadow-xs font-semibold' 
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Orders
                </button>
              </div>

              {/* Timeframe Filter Dropdown */}
              <CustomSelect
                value={period}
                onChange={setPeriod}
                icon={Calendar}
                size="sm"
                className="min-w-[130px]"
                options={PERIOD_OPTIONS.map((p) => ({ value: p.id, label: p.label }))}
              />

              {/* Chart Type Toggle */}
              <div className="flex items-center p-0.5 bg-muted/60 border border-border rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setChartType('bar')}
                  className={cn(
                    'p-1.5 rounded-md transition-all',
                    chartType === 'bar' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground hover:text-foreground'
                  )}
                  title="Bar Chart"
                >
                  <BarChart3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setChartType('area')}
                  className={cn(
                    'p-1.5 rounded-md transition-all',
                    chartType === 'area' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground hover:text-foreground'
                  )}
                  title="Area Trend"
                >
                  <AreaChartIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-[300px] relative">
            {chartLoading && (
              <div className="absolute inset-0 bg-card/60 backdrop-blur-[1px] flex items-center justify-center z-10 rounded-lg">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
            
            {chartData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <p className="text-sm font-medium text-muted-foreground">No sales data in this period</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'bar' ? (
                  <BarChart data={chartData} margin={{ top: 10, right: 35, left: 10, bottom: 15 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.6} />
                    <XAxis 
                      dataKey="label" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} 
                      dy={10} 
                      padding={{ left: 15, right: 20 }}
                      interval={chartData.length > 15 ? Math.ceil(chartData.length / 8) : 0}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} 
                      domain={yAxisConfig.domain}
                      ticks={yAxisConfig.ticks}
                      allowDecimals={false}
                      width={yAxisConfig.width}
                      tickFormatter={formatYAxisTick}
                    />
                    <Tooltip 
                      cursor={{ fill: 'hsl(var(--muted)/0.3)' }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const item = payload[0].payload;
                          return (
                            <div className="bg-card/95 backdrop-blur-md border border-border p-3 rounded-xl shadow-xl text-xs space-y-1">
                              <p className="font-semibold text-foreground">{item.fullDate || item.label}</p>
                              <div className="flex items-center gap-2 pt-0.5">
                                <span className="w-2 h-2 rounded-full bg-primary"></span>
                                <span className="text-muted-foreground">Revenue:</span>
                                <span className="font-bold text-foreground">₹{Number(item.revenue || 0).toLocaleString('en-IN')}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                                <span className="text-muted-foreground">Orders:</span>
                                <span className="font-bold text-foreground">{item.orders || 0}</span>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar 
                      dataKey={metric === 'revenue' ? 'revenue' : 'orders'} 
                      fill="hsl(var(--primary))" 
                      radius={[4, 4, 0, 0]} 
                      maxBarSize={48} 
                    />
                  </BarChart>
                ) : (
                  <AreaChart data={chartData} margin={{ top: 10, right: 35, left: 10, bottom: 15 }}>
                    <defs>
                      <linearGradient id="dashboardAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.6} />
                    <XAxis 
                      dataKey="label" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} 
                      dy={10} 
                      padding={{ left: 15, right: 20 }}
                      interval={chartData.length > 15 ? Math.ceil(chartData.length / 8) : 0}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} 
                      domain={yAxisConfig.domain}
                      ticks={yAxisConfig.ticks}
                      allowDecimals={false}
                      width={yAxisConfig.width}
                      tickFormatter={formatYAxisTick}
                    />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const item = payload[0].payload;
                          return (
                            <div className="bg-card/95 backdrop-blur-md border border-border p-3 rounded-xl shadow-xl text-xs space-y-1">
                              <p className="font-semibold text-foreground">{item.fullDate || item.label}</p>
                              <div className="flex items-center gap-2 pt-0.5">
                                <span className="w-2 h-2 rounded-full bg-primary"></span>
                                <span className="text-muted-foreground">Revenue:</span>
                                <span className="font-bold text-foreground">₹{Number(item.revenue || 0).toLocaleString('en-IN')}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                                <span className="text-muted-foreground">Orders:</span>
                                <span className="font-bold text-foreground">{item.orders || 0}</span>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey={metric === 'revenue' ? 'revenue' : 'orders'} 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2.5} 
                      fill="url(#dashboardAreaGrad)" 
                      dot={{ r: 3, fill: 'hsl(var(--primary))', stroke: 'hsl(var(--background))', strokeWidth: 1.5 }}
                      activeDot={{ r: 5, fill: 'hsl(var(--primary))', stroke: 'hsl(var(--background))', strokeWidth: 2 }}
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
        </motion.div>

        {/* Low Stock Widget */}
        <motion.div 
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="p-6 rounded-xl border border-border bg-card shadow-sm flex flex-col"
        >
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="font-semibold text-lg">Restock Alerts</h3>
              <p className="text-sm text-muted-foreground">{lowStockCount} items running low</p>
            </div>
            <button 
              onClick={() => onNavigate('inventory')}
              className="p-2 hover:bg-muted rounded-lg transition-colors text-muted-foreground cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 scrollbar-thin">
            {lowStockItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-4">
                <div className="w-12 h-12 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mb-3">
                  <PackageSearch className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium">Inventory looks good</p>
                <p className="text-xs text-muted-foreground">All products are well stocked.</p>
              </div>
            ) : (
              lowStockItems.slice(0, 6).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-lg border border-border/50 hover:bg-muted/50 transition-colors">
                  <div className="min-w-0 pr-3">
                    <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{item.category}</p>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-full bg-destructive/10 text-destructive text-xs font-semibold">
                    {item.stock} left
                  </span>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions Table */}
        <motion.div 
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-2 p-6 rounded-xl border border-border bg-card shadow-sm"
        >
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-semibold text-lg">Recent Transactions</h3>
            <button 
              onClick={() => onNavigate('analytics')}
              className="text-sm text-primary hover:underline font-medium cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="overflow-x-auto scrollbar-thin overflow-touch">
            <table className="w-full min-w-[420px] text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50">
                <tr>
                  <th className="px-4 py-3 font-medium rounded-tl-lg rounded-bl-lg">Order #</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium text-right">Amount</th>
                  <th className="px-4 py-3 font-medium text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentSales.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="px-4 py-8 text-center text-muted-foreground">
                      No sales transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  recentSales.slice(0, 5).map((sale) => (
                    <tr key={sale._id} className="hover:bg-muted/30 transition-colors group">
                      <td className="px-4 py-3 font-medium text-foreground">
                        {sale.orderNumber || sale.billNumber || sale._id.slice(-6).toUpperCase()}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {sale.customerName || 'Walk-in Customer'}
                      </td>
                      <td className="px-4 py-3 font-medium text-right">
                        {formatCurrency(sale.grandTotal || sale.totalAmount || sale.subTotal)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={cn(
                          "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                          (sale.paymentStatus === 'Completed' || sale.paymentStatus === 'Paid')
                            ? "bg-emerald-500/10 text-emerald-500"
                            : "bg-amber-500/10 text-amber-500"
                        )}>
                          {sale.paymentStatus || 'Paid'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Quick Actions Panel */}
        <motion.div 
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="p-6 rounded-xl border border-border bg-card shadow-sm"
        >
          <h3 className="font-semibold text-lg mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <button 
              onClick={() => onNavigate('products')}
              className="w-full flex items-center p-3 rounded-lg border border-border hover:border-primary/50 hover:bg-primary/5 transition-all group text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center mr-3 group-hover:bg-background group-hover:text-primary transition-colors">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-medium">Add New Product</p>
                <p className="text-xs text-muted-foreground">Update your catalog</p>
              </div>
            </button>
            <button 
              onClick={() => onNavigate('ai-marketing')}
              className="w-full flex items-center p-3 rounded-lg border border-border hover:border-primary/50 hover:bg-primary/5 transition-all group text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center mr-3 group-hover:bg-background group-hover:text-primary transition-colors">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-medium">Generate Promo</p>
                <p className="text-xs text-muted-foreground">AI marketing copy</p>
              </div>
            </button>
            <button 
              onClick={() => onNavigate('insights')}
              className="w-full flex items-center p-3 rounded-lg border border-border hover:border-primary/50 hover:bg-primary/5 transition-all group text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center mr-3 group-hover:bg-background group-hover:text-primary transition-colors">
                <Lightbulb className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-medium">Business Insights</p>
                <p className="text-xs text-muted-foreground">AI strategic analysis</p>
              </div>
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}