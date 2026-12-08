const DAY = 24 * 60 * 60 * 1000;

export const fmtINR = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v || 0);

export const fmtCompactINR = (v) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(v || 0);

export const fmtNum = (v) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(v || 0);

export const pctChange = (curr, prev) =>
  prev > 0 ? Math.round(((curr - prev) / prev) * 1000) / 10 : null;

export const isoDay = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// revenueTrend entries ({date:'YYYY-MM-DD', revenue, orders}) -> sorted ms points
export const toPoints = (trend = []) =>
  trend
    .map((d) => ({ t: new Date(`${d.date}T00:00:00`).getTime(), revenue: d.revenue || 0, orders: d.orders || 0 }))
    .filter((p) => !Number.isNaN(p.t))
    .sort((a, b) => a.t - b.t);

export const sumWindow = (points, fromMs, toMs) =>
  points.reduce(
    (acc, p) => {
      if (p.t >= fromMs && p.t < toMs) {
        acc.revenue += p.revenue;
        acc.orders += p.orders;
      }
      return acc;
    },
    { revenue: 0, orders: 0 }
  );

// -> [{ key:'YYYY-MM', label:'Jan 25', revenue, orders, prevYearRevenue }]
export const bucketMonths = (points, monthsBack = 12) => {
  const now = new Date();
  const totals = new Map();
  for (const p of points) {
    const d = new Date(p.t);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const cur = totals.get(key) || { revenue: 0, orders: 0 };
    cur.revenue += p.revenue;
    cur.orders += p.orders;
    totals.set(key, cur);
  }
  const out = [];
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const py = new Date(d.getFullYear() - 1, d.getMonth(), 1);
    const pyKey = `${py.getFullYear()}-${String(py.getMonth() + 1).padStart(2, '0')}`;
    const cur = totals.get(key) || { revenue: 0, orders: 0 };
    out.push({
      key,
      label: d.toLocaleString('en-IN', { month: 'short' }) + ` '${String(d.getFullYear()).slice(2)}`,
      revenue: cur.revenue,
      orders: cur.orders,
      prevYearRevenue: totals.get(pyKey)?.revenue ?? null,
    });
  }
  return out;
};

// Joins recent actuals with the ML daily forecast into one chart series.
export const buildForecastSeries = (points, dailyForecasts = [], actualDays = 60) => {
  const cutoff = Date.now() - actualDays * DAY;
  const series = points
    .filter((p) => p.t >= cutoff)
    .map((p) => ({ date: isoDay(p.t), actual: p.revenue, forecast: null, band: null }));

  const bridge = series[series.length - 1];
  (dailyForecasts || []).forEach((f, idx) => {
    series.push({
      date: f.date,
      actual: null,
      forecast: f.predictedRevenue,
      band: [f.lowerBound, f.upperBound],
    });
    if (idx === 0 && bridge) bridge.forecast = bridge.actual;
  });
  return series;
};

export const WINDOWS = (() => {
  const now = Date.now();
  return {
    curr30: [now - 30 * DAY, now + DAY],
    prev30: [now - 60 * DAY, now - 30 * DAY],
    yoy30: [now - 395 * DAY, now - 365 * DAY],
  };
})();
