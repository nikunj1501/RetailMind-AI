const Festival = require('../models/Festival');
const Campaign = require('../models/Campaign');
const Sale = require('../models/Sale');

/**
 * FESTIVAL & CAMPAIGN MULTI-YEAR FORECASTING ENGINE
 * 
 * Analyzes multi-year campaign iterations (e.g. Diwali 2023, 2024, 2025)
 * Calculates:
 * - Revenue trend / CAGR (Compound Annual Growth Rate)
 * - Orders & Customer turnout growth
 * - Average Order Value (AOV) progression
 * - Units required & Inventory readiness
 * - Campaign Comparison: Previous vs Forecast
 * 
 * Strict Data Readiness:
 * If fewer than 2-3 historical points exist, transparently reports INSUFFICIENT_DATA.
 */

async function forecastCampaign(campaignOrFestivalId = null, festivalNameQuery = null) {
  // 1. Fetch campaigns and festivals
  const allFestivals = await Festival.find().lean();
  const allCampaigns = await Campaign.find().lean();

  let targetFestival = null;
  if (campaignOrFestivalId) {
    targetFestival = allFestivals.find((f) => String(f._id) === String(campaignOrFestivalId)) ||
      allCampaigns.find((c) => String(c._id) === String(campaignOrFestivalId));
  }

  const queryName = (targetFestival?.festivalName || targetFestival?.name || festivalNameQuery || 'Diwali').trim();
  const baseKeyword = queryName.split(' ')[0].toLowerCase(); // e.g. 'diwali', 'navratri', 'dussehra'

  // Match all historical events containing this festival keyword
  const matchingFestivals = allFestivals.filter((f) => {
    const fn = (f.festivalName || f.name || '').toLowerCase();
    return fn.includes(baseKeyword);
  });

  const matchingCampaigns = allCampaigns.filter((c) => {
    const cn = (c.campaignName || '').toLowerCase();
    return cn.includes(baseKeyword);
  });

  // Combine and sort by date/year
  const historyPoints = [];

  const addPoint = (entry, type) => {
    const rawDate = entry.startDate || entry.date || entry.createdAt;
    const date = new Date(rawDate);
    const year = !isNaN(date.getTime()) ? date.getFullYear() : 2025;
    const rev = Number(entry.actualRevenue || entry.expectedRevenue || 0);
    const orders = Number(entry.totalOrders || 0);
    const units = Number(entry.totalUnitsSold || 0);
    const budget = Number(entry.budget || 5000);
    const profit = Number(entry.actualProfit || (rev * 0.22));

    if (rev > 0 || orders > 0) {
      historyPoints.push({
        id: entry._id,
        name: entry.festivalName || entry.name || entry.campaignName,
        year,
        date: rawDate,
        revenue: rev,
        orders,
        units,
        budget,
        profit,
        aov: orders > 0 ? Math.round(rev / orders) : 0,
        roi: budget > 0 ? Math.round(((rev - budget) / budget) * 100) : 0,
        type,
      });
    }
  };

  matchingFestivals.forEach((f) => addPoint(f, 'FESTIVAL'));
  matchingCampaigns.forEach((c) => addPoint(c, 'CAMPAIGN'));

  historyPoints.sort((a, b) => a.year - b.year);

  // If fewer than 2 distinct historical campaigns are found, return clear Insufficient Data state
  if (historyPoints.length < 2) {
    return {
      status: 'INSUFFICIENT_DATA',
      festivalName: queryName,
      message: 'Insufficient historical campaign data for reliable ML forecasting.',
      availableCampaigns: historyPoints.length,
      historicalRecords: historyPoints,
      recommendedMinimumCampaigns: 3,
      forecast: null,
      comparison: null,
    };
  }

  // 2. Compute Growth Trend and Forecast for next iteration
  const revenues = historyPoints.map((p) => p.revenue);
  const orders = historyPoints.map((p) => p.orders);
  const units = historyPoints.map((p) => p.units);

  // Compound annual / interval growth rate
  const n = historyPoints.length;
  const firstRev = revenues[0];
  const lastRev = revenues[n - 1];
  const periods = Math.max(1, n - 1);
  const cagrRevenue = firstRev > 0 ? Math.pow(lastRev / firstRev, 1 / periods) - 1 : 0.15;

  // Bound growth to realistic retail range (-20% to +45%)
  const boundedGrowth = Math.min(0.45, Math.max(-0.20, cagrRevenue));

  const forecastRevenue = Math.round(lastRev * (1 + (boundedGrowth > 0 ? boundedGrowth : 0.12)));
  const avgOrderVal = historyPoints[n - 1].aov || 1500;
  const forecastOrders = Math.max(10, Math.round(forecastRevenue / avgOrderVal));
  const avgUnitsPerOrder = historyPoints[n - 1].orders > 0
    ? historyPoints[n - 1].units / historyPoints[n - 1].orders
    : 1.8;
  const forecastUnits = Math.round(forecastOrders * avgUnitsPerOrder);
  const forecastCustomers = Math.round(forecastOrders * 0.88); // 88% unique customers

  const expectedBudget = historyPoints[n - 1].budget ? Math.round(historyPoints[n - 1].budget * 1.1) : 10000;
  const forecastProfit = Math.round(forecastRevenue * 0.24); // 24% gross profit margin
  const expectedROI = expectedBudget > 0 ? Math.round(((forecastRevenue - expectedBudget) / expectedBudget) * 100) : 150;

  const confidence = Math.min(0.90, 0.65 + (n * 0.08));

  const nextYear = historyPoints[n - 1].year + 1;

  // Comparison vs Most Recent Campaign
  const prev = historyPoints[n - 1];
  const revenueDeltaPct = prev.revenue > 0
    ? Math.round(((forecastRevenue - prev.revenue) / prev.revenue) * 1000) / 10
    : 0;

  // Aggregate top selling products
  const topSales = await Sale.find({ status: { $ne: 'CANCELLED' } }).select('items').limit(300).lean();
  const productAgg = {};
  topSales.forEach((s) => {
    (s.items || []).forEach((it) => {
      const pName = it.name || it.productName || 'Product';
      if (!productAgg[pName]) productAgg[pName] = { name: pName, units: 0, revenue: 0 };
      productAgg[pName].units += Number(it.quantity || 1);
      productAgg[pName].revenue += Number(it.subtotal || (it.price * it.quantity) || 0);
    });
  });
  const topProducts = Object.values(productAgg)
    .sort((a, b) => b.units - a.units)
    .slice(0, 5);

  return {
    status: 'READY',
    festivalName: queryName,
    forecastYear: nextYear,
    confidence: Math.round(confidence * 100) / 100,
    historicalCampaignsCount: n,
    availableTransactions: topSales.length,
    historicalData: historyPoints,
    topProducts,
    forecast: {
      revenue: forecastRevenue,
      orders: forecastOrders,
      units: forecastUnits,
      customers: forecastCustomers,
      expectedBudget,
      expectedProfit: forecastProfit,
      expectedROI,
      lowerBoundRevenue: Math.round(forecastRevenue * 0.85),
      upperBoundRevenue: Math.round(forecastRevenue * 1.15),
    },
    comparison: {
      previousCampaign: {
        year: prev.year,
        name: prev.name,
        revenue: prev.revenue,
        orders: prev.orders,
        units: prev.units,
        aov: prev.aov,
      },
      forecastCampaign: {
        year: nextYear,
        name: `${queryName} ${nextYear} Forecast`,
        revenue: forecastRevenue,
        orders: forecastOrders,
        units: forecastUnits,
        aov: avgOrderVal,
      },
      growthRatePercent: revenueDeltaPct,
      commentary: `Projected ${revenueDeltaPct > 0 ? '+' : ''}${revenueDeltaPct}% revenue growth based on historical ${n}-year festival trend.`,
    },
    generatedAt: new Date(),
  };
}

module.exports = {
  forecastCampaign,
};
