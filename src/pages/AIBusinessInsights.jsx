import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  getAnalytics,
  getAISalesForecast,
  getStructuredAIInsights,
  getAIAnomalies,
  generateStructuredInsights,
  updateInsightStatus,
  executeInsightAction,
  getAIProductDemandForecast,
  getAICustomerSegments,
  getAIProductAssociations,
  triggerAIAutoReplenish,
} from '../api';
import {
  IndianRupee,
  ShoppingBag,
  Receipt,
  Percent,
  RefreshCw,
  Sparkles,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  XCircle,
  Zap,
  BrainCircuit,
  TrendingUp,
  LineChart,
  Package,
  Users,
  Link2,
} from 'lucide-react';
import { cn } from '../utils/utils';
import DemandPanel from '../components/insights/DemandPanel';
import SegmentsPanel from '../components/insights/SegmentsPanel';
import BasketPanel from '../components/insights/BasketPanel';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  fmtINR,
  fmtCompactINR,
  fmtNum,
  pctChange,
  isoDay,
  toPoints,
  sumWindow,
  bucketMonths,
  buildForecastSeries,
  WINDOWS,
} from '../utils/insights';

const AXIS_TICK = { fontSize: 10, fill: 'hsl(var(--muted-foreground))' };

const TABS = [
  { id: 'overview', label: 'Overview', icon: LineChart },
  { id: 'demand', label: 'Demand & Stock', icon: Package },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'basket', label: 'Cross-sell', icon: Link2 },
];

const ASSOC_BROAD = { minSupport: 0.02, minConfidence: 0.1, minLift: 1 };

const PRIORITY_STYLES = {
  CRITICAL: 'bg-destructive/10 text-destructive',
  HIGH: 'bg-amber-500/10 text-amber-500',
  MEDIUM: 'bg-primary/10 text-primary',
  LOW: 'bg-muted text-muted-foreground',
};

function DeltaChip({ label, value }) {
  if (value === null || value === undefined) {
    return (
      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
        {label} —
      </span>
    );
  }
  const up = value >= 0;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded',
        up ? 'bg-emerald-500/10 text-emerald-500' : 'bg-destructive/10 text-destructive'
      )}
      title={label}
    >
      {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
      {Math.abs(value)}%
      <span className="font-semibold text-muted-foreground ml-0.5">{label}</span>
    </span>
  );
}

function KpiCard({ icon: Icon, label, value, sub, mom, yoy, accent }) {
  return (
    <div className="bg-card border border-border p-5 rounded-xl shadow-xs relative overflow-hidden group">
      <div className={cn('absolute top-0 right-0 w-24 h-24 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110', accent)} />
      <div className="flex items-center justify-between mb-2 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <Icon className="w-4 h-4" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
        </div>
      </div>
      <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
        <DeltaChip label="MoM" value={mom} />
        <DeltaChip label="YoY" value={yoy} />
      </div>
      {sub && <p className="text-[11px] text-muted-foreground mt-1.5">{sub}</p>}
    </div>
  );
}

function ChartTooltip({ active, payload, label, money = true }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-lg text-xs space-y-1">
      <p className="font-semibold text-foreground">{label}</p>
      {payload
        .filter((p) => p.value !== null && p.value !== undefined)
        .map((p) => (
          <p key={p.dataKey} className="text-muted-foreground">
            {p.name}: <span className="text-foreground font-semibold">{money && p.dataKey !== 'orders' ? fmtINR(Array.isArray(p.value) ? p.value[1] : p.value) : fmtNum(p.value)}</span>
          </p>
        ))}
    </div>
  );
}

function GrowthTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload || {};
  const yoy = pctChange(row.revenue, row.prevYearRevenue);
  return (
    <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-lg text-xs space-y-1">
      <p className="font-semibold text-foreground">{label}</p>
      <p className="text-muted-foreground">
        Revenue: <span className="text-foreground font-semibold">{fmtINR(row.revenue)}</span>
      </p>
      <p className="text-muted-foreground">
        Orders: <span className="text-foreground font-semibold">{fmtNum(row.orders)}</span>
      </p>
      {yoy !== null && (
        <p className="text-muted-foreground">
          vs same month last year:{' '}
          <span className={cn('font-semibold', yoy >= 0 ? 'text-emerald-500' : 'text-destructive')}>
            {yoy >= 0 ? '+' : ''}{yoy}%
          </span>
        </p>
      )}
    </div>
  );
}

function InsightCard({ insight, busy, onAck, onDismiss, onExecute }) {
  const actionable = insight.actionType && insight.actionType !== 'NONE';
  return (
    <div className="bg-card border border-border rounded-xl p-4 shadow-xs flex flex-col gap-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider', PRIORITY_STYLES[insight.priority] || PRIORITY_STYLES.MEDIUM)}>
            {insight.priority || insight.severity || 'MEDIUM'}
          </span>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground uppercase tracking-wider">
            {insight.insightType || insight.category}
          </span>
          {insight.status !== 'NEW' && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary uppercase tracking-wider">
              {insight.status}
            </span>
          )}
        </div>
        <span className="text-[10px] text-muted-foreground shrink-0">
          {Math.round((insight.confidence || 0) * 100)}% conf
        </span>
      </div>

      <div>
        <h4 className="text-sm font-bold text-foreground leading-snug">{insight.title}</h4>
        {insight.description && <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{insight.description}</p>}
      </div>

      {insight.reason && (
        <p className="text-[11px] text-muted-foreground bg-muted/50 rounded-lg px-2.5 py-1.5">
          <span className="font-semibold text-foreground">Why: </span>{insight.reason}
        </p>
      )}
      {insight.recommendation && (
        <p className="text-[11px] text-muted-foreground">
          <span className="font-semibold text-foreground">Do: </span>{insight.recommendation}
        </p>
      )}
      {insight.estimatedImpact && (
        <p className="text-[11px] font-semibold text-emerald-500">{insight.estimatedImpact}</p>
      )}

      <div className="flex items-center gap-2 pt-1 flex-wrap">
        {actionable && insight.status === 'NEW' && (
          <button
            onClick={() => onExecute(insight)}
            disabled={busy}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
          >
            <Zap className="w-3 h-3" />
            Execute
          </button>
        )}
        {insight.status === 'NEW' && (
          <button
            onClick={() => onAck(insight)}
            disabled={busy}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-3 h-3" />
            Acknowledge
          </button>
        )}
        {(insight.status === 'NEW' || insight.status === 'ACKNOWLEDGED') && (
          <button
            onClick={() => onDismiss(insight)}
            disabled={busy}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg text-muted-foreground hover:text-destructive transition-colors cursor-pointer disabled:opacity-50"
          >
            <XCircle className="w-3 h-3" />
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}

export default function AIBusinessInsights() {
  const [kpis, setKpis] = useState(null);
  const [points, setPoints] = useState([]);
  const [forecast, setForecast] = useState(null);
  const [insights, setInsights] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [regenerating, setRegenerating] = useState(false);
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState('overview');
  const [demand, setDemand] = useState(null);
  const [horizon, setHorizon] = useState(90);
  const [segments, setSegments] = useState(null);
  const [basket, setBasket] = useState(null);
  const [broad, setBroad] = useState(false);
  const [tabLoading, setTabLoading] = useState(false);
  const [replenishing, setReplenishing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const seriesStart = new Date();
    seriesStart.setMonth(seriesStart.getMonth() - 25);

    const [kpiRes, seriesRes, fcRes, insRes, anRes] = await Promise.all([
      getAnalytics({ period: '30d' }).catch(() => null),
      getAnalytics({ period: 'custom', startDate: isoDay(seriesStart.getTime()), endDate: isoDay(Date.now()) }).catch(() => null),
      getAISalesForecast({ horizon: 90 }).catch(() => null),
      getStructuredAIInsights().catch(() => null),
      getAIAnomalies().catch(() => null),
    ]);

    setOffline(!kpiRes && !seriesRes && !fcRes && !insRes);
    setKpis(kpiRes?.kpis || null);
    setPoints(toPoints(seriesRes?.revenueTrend || kpiRes?.revenueTrend || []));
    setForecast(fcRes?.dailyForecasts ? fcRes : null);
    setInsights(insRes?.insights || insRes?.data || []);
    setAnomalies(anRes?.anomalies || []);
    setLastUpdated(new Date());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loadDemand = useCallback(async (h) => {
    setTabLoading(true);
    const res = await getAIProductDemandForecast('', { horizon: h }).catch(() => null);
    setDemand(res || { status: 'UNAVAILABLE', forecasts: [] });
    setTabLoading(false);
  }, []);

  const loadSegments = useCallback(async () => {
    setTabLoading(true);
    const res = await getAICustomerSegments().catch(() => null);
    setSegments(res || { status: 'UNAVAILABLE', customers: [], segments: {} });
    setTabLoading(false);
  }, []);

  const loadBasket = useCallback(async (isBroad) => {
    setTabLoading(true);
    const res = await getAIProductAssociations(isBroad ? ASSOC_BROAD : {}).catch(() => null);
    setBasket(res || { status: 'UNAVAILABLE', rules: [], frequentItemsets: [] });
    setTabLoading(false);
  }, []);

  useEffect(() => {
    if (tab === 'demand' && !demand) loadDemand(horizon);
  }, [tab, demand, horizon, loadDemand]);

  useEffect(() => {
    if (tab === 'customers' && !segments) loadSegments();
  }, [tab, segments, loadSegments]);

  useEffect(() => {
    if (tab === 'basket' && !basket) loadBasket(broad);
  }, [tab, basket, broad, loadBasket]);

  const changeHorizon = (h) => {
    setHorizon(h);
    loadDemand(h);
  };

  const toggleBroad = () => {
    const next = !broad;
    setBroad(next);
    loadBasket(next);
  };

  const handleReplenish = async () => {
    setReplenishing(true);
    setNotice('');
    try {
      const res = await triggerAIAutoReplenish();
      setNotice(res?.message || 'Purchase requests created.');
    } catch (err) {
      setNotice(err?.message || 'Could not create purchase requests.');
    } finally {
      setReplenishing(false);
    }
  };

  const handleRefresh = () => {
    if (tab === 'demand') return loadDemand(horizon);
    if (tab === 'customers') return loadSegments();
    if (tab === 'basket') return loadBasket(broad);
    return load();
  };

  const deltas = useMemo(() => {
    const curr = sumWindow(points, ...WINDOWS.curr30);
    const prev = sumWindow(points, ...WINDOWS.prev30);
    const yoy = sumWindow(points, ...WINDOWS.yoy30);
    const aov = (w) => (w.orders > 0 ? w.revenue / w.orders : 0);
    return {
      revenue: { mom: pctChange(curr.revenue, prev.revenue), yoy: pctChange(curr.revenue, yoy.revenue) },
      orders: { mom: pctChange(curr.orders, prev.orders), yoy: pctChange(curr.orders, yoy.orders) },
      aov: { mom: pctChange(aov(curr), aov(prev)), yoy: pctChange(aov(curr), aov(yoy)) },
    };
  }, [points]);

  const months = useMemo(() => bucketMonths(points, 12), [points]);

  const forecastSeries = useMemo(
    () => buildForecastSeries(points, forecast?.dailyForecasts || [], 60),
    [points, forecast]
  );

  const agg = forecast?.aggregatedForecast;

  const refreshInsights = async () => {
    const res = await getStructuredAIInsights().catch(() => null);
    setInsights(res?.insights || res?.data || []);
  };

  const runInsightAction = async (insight, fn) => {
    setBusyId(insight._id);
    setNotice('');
    try {
      const res = await fn();
      setNotice(res?.message || '');
      await refreshInsights();
    } catch (err) {
      setNotice(err?.message || 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await generateStructuredInsights();
      await refreshInsights();
    } catch (err) {
      setNotice(err?.message || 'Could not regenerate insights.');
    } finally {
      setRegenerating(false);
    }
  };

  const openInsights = insights.filter((i) => i.status === 'NEW' || i.status === 'ACKNOWLEDGED');

  return (
    <div className="flex flex-col h-full gap-6 max-w-7xl mx-auto w-full pb-10">
      {/* ── Header ─ */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">AI Business Insights</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Growth, forecasts and recommended actions{lastUpdated ? ` · updated ${lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : ''}
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading || tabLoading}
          className="inline-flex items-center gap-2 self-start px-4 py-2 rounded-lg border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={cn('w-3.5 h-3.5', (loading || tabLoading) && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {/* ── Tab bar ── */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-card border border-border w-fit max-w-full overflow-x-auto">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer',
                active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {active && (
                <motion.span
                  layoutId="insightsTabPill"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-primary"
                />
              )}
              <Icon className="relative z-10 w-3.5 h-3.5" />
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="text-xs font-medium px-3.5 py-2.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
          {notice}
        </div>
      )}

      {offline && (
        <div className="text-xs font-medium px-3.5 py-2.5 rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
          Backend unreachable — insights, forecasts and deltas need the API server running.
        </div>
      )}

      {/* ── Anomaly ribbon ── */}
      {tab === 'overview' && anomalies.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {anomalies.slice(0, 8).map((a, i) => (
            <div key={i} className="shrink-0 flex items-center gap-2 px-3 py-2 rounded-lg bg-card border border-border">
              <AlertTriangle
                className={cn(
                  'w-3.5 h-3.5',
                  a.severity === 'CRITICAL' ? 'text-destructive' : a.severity === 'HIGH' ? 'text-amber-500' : 'text-muted-foreground'
                )}
              />
              <span className="text-[11px] font-semibold text-foreground">{a.title}</span>
              {a.deviationPct !== undefined && (
                <span className="text-[10px] font-bold text-muted-foreground">{a.deviationPct}%</span>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'demand' && (
        <DemandPanel
          data={demand}
          loading={tabLoading}
          horizon={horizon}
          onHorizonChange={changeHorizon}
          onReplenish={handleReplenish}
          replenishing={replenishing}
        />
      )}

      {tab === 'customers' && <SegmentsPanel data={segments} loading={tabLoading} />}

      {tab === 'basket' && (
        <BasketPanel data={basket} loading={tabLoading} broad={broad} onToggleBroad={toggleBroad} />
      )}

      {tab === 'overview' && (loading && !kpis ? (
        <div className="flex-1 flex flex-col items-center justify-center space-y-4 min-h-[400px]">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground animate-pulse">Crunching sales history & ML models...</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* ── KPI strip with MoM / YoY deltas ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              icon={IndianRupee}
              label="Revenue"
              value={fmtINR(kpis?.grossRevenue)}
              sub="Last 30 days"
              mom={deltas.revenue.mom}
              yoy={deltas.revenue.yoy}
              accent="bg-emerald-500/10"
            />
            <KpiCard
              icon={ShoppingBag}
              label="Orders"
              value={fmtNum(kpis?.totalOrders)}
              sub={`${fmtNum(kpis?.totalUnits)} units sold`}
              mom={deltas.orders.mom}
              yoy={deltas.orders.yoy}
              accent="bg-primary/10"
            />
            <KpiCard
              icon={Receipt}
              label="Avg Order Value"
              value={fmtINR(kpis?.avgOrderValue)}
              sub="Revenue per order"
              mom={deltas.aov.mom}
              yoy={deltas.aov.yoy}
              accent="bg-blue-500/10"
            />
            <KpiCard
              icon={Percent}
              label="Gross Margin"
              value={`${kpis?.grossMarginPct ?? 0}%`}
              sub={fmtINR(kpis?.grossProfit) + ' gross profit'}
              mom={null}
              yoy={null}
              accent="bg-amber-500/10"
            />
          </div>

          {/* ── Growth & forecast charts ── */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="bg-card border border-border rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-foreground">Monthly Revenue — 12 Months</h3>
                <TrendingUp className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={months} margin={{ top: 4, right: 4, left: -14, bottom: 0 }}>
                    <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={fmtCompactINR} />
                    <Tooltip content={<GrowthTooltip />} cursor={{ fill: 'hsl(var(--muted) / 0.4)' }} />
                    <Bar dataKey="revenue" name="Revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-foreground">Actuals vs 90-Day Forecast</h3>
                <BrainCircuit className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={forecastSeries} margin={{ top: 4, right: 4, left: -14, bottom: 0 }}>
                    <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" tick={AXIS_TICK} axisLine={false} tickLine={false} minTickGap={48} />
                    <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={fmtCompactINR} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="band"
                      name="Forecast range"
                      stroke="none"
                      fill="#10b981"
                      fillOpacity={0.12}
                    />
                    <Area
                      type="monotone"
                      dataKey="actual"
                      name="Actual"
                      stroke="#6366f1"
                      strokeWidth={2}
                      fill="#6366f1"
                      fillOpacity={0.15}
                    />
                    <Line
                      type="monotone"
                      dataKey="forecast"
                      name="Forecast"
                      stroke="#10b981"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              {agg && (
                <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-border">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Next 90d</p>
                    <p className="text-sm font-bold text-foreground mt-0.5">{fmtINR(agg.totalRevenue)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Range</p>
                    <p className="text-sm font-bold text-foreground mt-0.5">
                      {fmtCompactINR(agg.lowerBound)}–{fmtCompactINR(agg.upperBound)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Model R²</p>
                    <p className="text-sm font-bold text-foreground mt-0.5">
                      {forecast?.validationScore !== undefined ? Number(forecast.validationScore).toFixed(2) : '—'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── AI action feed ── */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-foreground">
                AI Action Feed
                <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                  {openInsights.length} open
                </span>
              </h3>
              <button
                onClick={handleRegenerate}
                disabled={regenerating}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-[11px] font-semibold text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-50"
              >
                <Sparkles className={cn('w-3.5 h-3.5', regenerating && 'animate-pulse')} />
                Regenerate analysis
              </button>
            </div>

            {openInsights.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center p-8 bg-card border border-border border-dashed rounded-xl min-h-[180px] gap-3">
                <BrainCircuit className="w-6 h-6 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">No open insights right now.</p>
                <button
                  onClick={handleRegenerate}
                  disabled={regenerating}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Run analysis
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {openInsights.slice(0, 12).map((insight) => (
                  <InsightCard
                    key={insight._id}
                    insight={insight}
                    busy={busyId === insight._id}
                    onAck={(i) => runInsightAction(i, () => updateInsightStatus(i._id, 'ACKNOWLEDGED'))}
                    onDismiss={(i) => runInsightAction(i, () => updateInsightStatus(i._id, 'DISMISSED'))}
                    onExecute={(i) => runInsightAction(i, () => executeInsightAction(i._id))}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
