const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const PurchaseOrder = require('../models/PurchaseOrder');
const Campaign = require('../models/Campaign');

// ─── Helper: Build date filter ─────────────────────────────────────────────────
function buildDateRange(query) {
  const { startDate, endDate, period } = query;
  const now = new Date();
  let start, end;

  if (startDate || endDate) {
    start = startDate ? new Date(startDate) : new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    end = endDate ? new Date(endDate) : new Date(now);
    end.setHours(23, 59, 59, 999);
  } else {
    switch (period) {
      case 'custom':
        start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        end = now;
        break;
      case 'today':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        end = now;
        break;
      case 'yesterday':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);
        break;
      case '7d':
        start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        end = now;
        break;
      case '30d':
        start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        end = now;
        break;
      case 'this_month':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        end = now;
        break;
      case 'last_month':
        start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
        break;
      case 'this_quarter': {
        const qm = Math.floor(now.getMonth() / 3) * 3;
        start = new Date(now.getFullYear(), qm, 1);
        end = now;
        break;
      }
      case 'this_year':
        start = new Date(now.getFullYear(), 0, 1);
        end = now;
        break;
      default: // 'all' or undefined – return all time
        start = new Date(2000, 0, 1);
        end = now;
    }
  }
  return { start, end };
}

// ─── Helper: Previous period for growth calculation ─────────────────────────────
function getPreviousPeriod(start, end) {
  const duration = end.getTime() - start.getTime();
  return {
    start: new Date(start.getTime() - duration),
    end: new Date(start.getTime() - 1),
  };
}

// ─── Main Analytics Endpoint ────────────────────────────────────────────────────
const getAnalytics = async (req, res) => {
  try {
    const { start, end } = buildDateRange(req.query);
    const prev = getPreviousPeriod(start, end);
    const { category, paymentMethod, customerType, search } = req.query;

    // Build filter query for sales
    const saleQuery = {
      createdAt: { $gte: start, $lte: end },
    };

    if (paymentMethod && paymentMethod !== 'all') {
      saleQuery.$or = [
        { paymentMethod: new RegExp(`^${paymentMethod}$`, 'i') },
        { paymentMode: new RegExp(`^${paymentMethod}$`, 'i') },
      ];
    }

    if (customerType === 'walk-in') {
      saleQuery.$or = [
        { customerId: { $exists: false } },
        { customerId: null },
        { customerId: 'walk-in' },
        { customerId: '' },
      ];
    } else if (customerType === 'registered') {
      saleQuery.customerId = { $exists: true, $ne: null, $nin: ['', 'walk-in'] };
    }

    // Fetch current period sales
    const sales = await Sale.find(saleQuery).lean();

    // Fetch previous period sales for growth comparisons
    const prevSales = await Sale.find({
      createdAt: { $gte: prev.start, $lte: prev.end },
    }).lean();

    // Fetch all products (needed for cost/profit calculations)
    const products = await Product.find().lean();
    const productMap = {};
    products.forEach(p => {
      productMap[String(p._id)] = p;
    });

    // Fetch customers
    const allCustomers = await Customer.find().lean();

    // ── KPIs ──────────────────────────────────────────────────────────────────
    let grossRevenue = 0;
    let totalDiscounts = 0;
    let totalTax = 0;
    let totalCost = 0;
    let totalUnits = 0;
    let matchingOrdersCount = 0;
    const paymentMethods = {};
    const salesByDay = {};
    const salesByHour = {};
    const categoryMetrics = {};
    const productMetrics = {};
    const customerSpend = {};

    const isCategoryFilterActive = category && category !== 'all';
    const targetCategoryLower = isCategoryFilterActive ? category.toLowerCase().trim() : null;

    for (const sale of sales) {
      let saleCategoryRevenue = 0;
      let hasMatchingItemInSale = false;

      // Item-level metrics
      if (sale.items && sale.items.length > 0) {
        for (const item of sale.items) {
          const pid = String(item.productId || item.product || '');
          const prod = productMap[pid];
          const itemCat = (prod?.categoryName || prod?.category || item.category || 'General').trim();
          
          if (isCategoryFilterActive && itemCat.toLowerCase() !== targetCategoryLower) {
            continue;
          }

          hasMatchingItemInSale = true;
          const qty = item.quantity || 0;
          const itemRevenue = item.subtotal || (item.price || 0) * qty;
          const itemCost = prod ? (prod.costPrice || prod.supplierCostPrice || 0) * qty : 0;

          saleCategoryRevenue += itemRevenue;
          totalUnits += qty;
          totalCost += itemCost;

          // Product metrics
          if (pid) {
            if (!productMetrics[pid]) {
              productMetrics[pid] = {
                productId: pid,
                name: prod?.title || prod?.name || item.productName || item.name || 'Unknown',
                category: itemCat,
                unitsSold: 0, revenue: 0, cost: 0,
                currentStock: prod?.currentStock ?? prod?.stockQuantity ?? 0,
                costPrice: prod?.costPrice || prod?.supplierCostPrice || 0,
                sellingPrice: prod?.sellingPrice || prod?.price || 0,
              };
            }
            productMetrics[pid].unitsSold += qty;
            productMetrics[pid].revenue += itemRevenue;
            productMetrics[pid].cost += itemCost;
          }

          // Category metrics
          if (!categoryMetrics[itemCat]) categoryMetrics[itemCat] = { revenue: 0, units: 0, orders: new Set(), cost: 0 };
          categoryMetrics[itemCat].revenue += itemRevenue;
          categoryMetrics[itemCat].units += qty;
          categoryMetrics[itemCat].orders.add(String(sale._id));
          categoryMetrics[itemCat].cost += itemCost;
        }
      } else if (!isCategoryFilterActive) {
        hasMatchingItemInSale = true;
        saleCategoryRevenue = sale.grandTotal || sale.totalAmount || sale.subTotal || 0;
      }

      if (hasMatchingItemInSale) {
        matchingOrdersCount += 1;
        const currentSaleRevenue = isCategoryFilterActive ? saleCategoryRevenue : (sale.grandTotal || sale.totalAmount || sale.subTotal || 0);
        grossRevenue += currentSaleRevenue;
        totalDiscounts += (!isCategoryFilterActive ? (sale.discountTotal || sale.discountAmount || 0) : 0);
        totalTax += (!isCategoryFilterActive ? (sale.taxAmount || sale.tax || 0) : 0);

        const payMethod = sale.paymentMethod || sale.paymentMode || 'UPI';
        paymentMethods[payMethod] = (paymentMethods[payMethod] || 0) + currentSaleRevenue;

        // Day bucket for trend
        const dayKey = new Date(sale.createdAt).toISOString().split('T')[0];
        if (!salesByDay[dayKey]) salesByDay[dayKey] = { revenue: 0, orders: 0, units: 0 };
        salesByDay[dayKey].revenue += currentSaleRevenue;
        salesByDay[dayKey].orders += 1;

        // Hour bucket
        const hour = new Date(sale.createdAt).getHours();
        salesByHour[hour] = (salesByHour[hour] || 0) + currentSaleRevenue;

        // Customer tracking
        const custId = sale.customerId ? String(sale.customerId) : 'walk-in';
        if (!customerSpend[custId]) customerSpend[custId] = { total: 0, orders: 0, name: sale.customerName || 'Walk-in' };
        customerSpend[custId].total += currentSaleRevenue;
        customerSpend[custId].orders += 1;
      }
    }

    const totalOrders = matchingOrdersCount;
    const avgOrderValue = totalOrders > 0 ? Math.round(grossRevenue / totalOrders) : 0;
    const grossProfit = grossRevenue - totalCost;
    const grossMarginPct = grossRevenue > 0 ? Math.round((grossProfit / grossRevenue) * 10000) / 100 : 0;


    // Inventory value
    let inventoryValue = 0;
    products.forEach(p => {
      const stock = p.currentStock ?? p.stockQuantity ?? 0;
      const cost = p.costPrice || p.supplierCostPrice || 0;
      inventoryValue += stock * cost;
    });

    // Purchase value in period (received POs)
    const receivedPOs = await PurchaseOrder.find({
      createdAt: { $gte: start, $lte: end },
      status: { $in: ['Received', 'RECEIVED', 'CLOSED'] },
    }).lean();
    const purchaseValue = receivedPOs.reduce((s, po) => s + (po.totalAmount || po.totalCost || 0), 0);

    // Unique customer count in period
    const uniqueCustomerIds = new Set();
    sales.forEach(s => { if (s.customerId) uniqueCustomerIds.add(String(s.customerId)); });

    // ── Previous period revenue for growth ──────────────────────────────────
    const prevRevenue = prevSales.reduce((s, sale) => s + (sale.grandTotal || sale.totalAmount || sale.subTotal || 0), 0);
    const revenueGrowth = prevRevenue > 0 ? Math.round(((grossRevenue - prevRevenue) / prevRevenue) * 10000) / 100 : null;

    // ── Category performance with growth ────────────────────────────────────
    // Previous period category metrics
    const prevCategoryRevenue = {};
    for (const sale of prevSales) {
      if (sale.items) {
        for (const item of sale.items) {
          const pid = String(item.productId || item.product || '');
          const prod = productMap[pid];
          const cat = prod?.categoryName || prod?.category || item.category || 'General';
          prevCategoryRevenue[cat] = (prevCategoryRevenue[cat] || 0) + (item.subtotal || (item.price || 0) * (item.quantity || 0));
        }
      }
    }

    const categoryPerformance = Object.entries(categoryMetrics).map(([name, m]) => {
      const profit = m.revenue - m.cost;
      const margin = m.revenue > 0 ? Math.round((profit / m.revenue) * 10000) / 100 : 0;
      const share = grossRevenue > 0 ? Math.round((m.revenue / grossRevenue) * 10000) / 100 : 0;
      const prevRev = prevCategoryRevenue[name] || 0;
      const growth = prevRev > 0 ? Math.round(((m.revenue - prevRev) / prevRev) * 10000) / 100 : null;
      return { name, revenue: m.revenue, units: m.units, orders: m.orders.size, profit, margin, share, growth };
    }).sort((a, b) => b.revenue - a.revenue);

    // ── Product performance with classification ─────────────────────────────
    const productPerformanceList = Object.values(productMetrics).map(pm => {
      const profit = pm.revenue - pm.cost;
      const margin = pm.revenue > 0 ? Math.round((profit / pm.revenue) * 10000) / 100 : 0;
      const inventoryVal = pm.currentStock * pm.costPrice;
      // Sales velocity = units sold per day in period
      const periodDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
      const salesVelocity = Math.round((pm.unitsSold / periodDays) * 100) / 100;
      const daysOfInventory = salesVelocity > 0 ? Math.round(pm.currentStock / salesVelocity) : pm.currentStock > 0 ? 999 : 0;

      let classification = 'NORMAL';
      if (pm.unitsSold >= 10 && margin >= 10) classification = 'TOP_PERFORMER';
      else if (pm.unitsSold < 3 && pm.currentStock > 20) classification = 'SLOW_MOVING';
      else if (pm.currentStock > pm.unitsSold * 5 && pm.currentStock > 30) classification = 'OVERSTOCKED';
      else if (pm.currentStock <= (productMap[pm.productId]?.reorderLevel || productMap[pm.productId]?.minStockAlertThreshold || 10)) classification = 'STOCKOUT_RISK';
      if (margin < 0) classification = 'LOSS_MAKING';

      return { ...pm, profit, margin, inventoryValue: inventoryVal, salesVelocity, daysOfInventory, classification };
    });

    const topProducts = [...productPerformanceList].sort((a, b) => b.revenue - a.revenue).slice(0, 10);
    const slowProducts = productPerformanceList.filter(p => p.classification === 'SLOW_MOVING').slice(0, 10);
    const stockoutRisk = productPerformanceList.filter(p => p.classification === 'STOCKOUT_RISK');
    const lossMaking = productPerformanceList.filter(p => p.classification === 'LOSS_MAKING');

    // ── Customer analytics ──────────────────────────────────────────────────
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const customerIds = Object.keys(customerSpend).filter(id => id !== 'walk-in');
    // New customers: first purchase in this period (simplified: check if their account was created in period)
    const newCustomers = allCustomers.filter(c => c.createdAt && new Date(c.createdAt) >= start && new Date(c.createdAt) <= end).length;
    const activeCustomers = allCustomers.filter(c => c.lastPurchaseDate && new Date(c.lastPurchaseDate) >= thirtyDaysAgo).length;
    const inactiveCustomers = allCustomers.length - activeCustomers;
    const avgCustomerSpend = customerIds.length > 0 ? Math.round(customerIds.reduce((s, id) => s + customerSpend[id].total, 0) / customerIds.length) : 0;
    const topCustomers = Object.entries(customerSpend)
      .filter(([id]) => id !== 'walk-in')
      .map(([id, d]) => ({ customerId: id, name: d.name, totalSpent: d.total, orders: d.orders }))
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 10);

    // ── Revenue trend (continuous daily buckets) ────────────────────────────
    const revenueTrend = [];
    const trendStart = new Date(start);
    const trendEnd = new Date(end);
    const spanDays = Math.ceil((trendEnd.getTime() - trendStart.getTime()) / (1000 * 60 * 60 * 24));

    if (spanDays <= 90 && spanDays > 0) {
      const cur = new Date(trendStart.getFullYear(), trendStart.getMonth(), trendStart.getDate());
      const stop = new Date(trendEnd.getFullYear(), trendEnd.getMonth(), trendEnd.getDate());
      while (cur <= stop) {
        const y = cur.getFullYear();
        const m = String(cur.getMonth() + 1).padStart(2, '0');
        const day = String(cur.getDate()).padStart(2, '0');
        const key = `${y}-${m}-${day}`;
        const dayData = salesByDay[key] || { revenue: 0, orders: 0, units: 0 };
        revenueTrend.push({ date: key, revenue: dayData.revenue, orders: dayData.orders, units: dayData.units });
        cur.setDate(cur.getDate() + 1);
      }
    } else {
      revenueTrend.push(...Object.entries(salesByDay)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, d]) => ({ date, revenue: d.revenue, orders: d.orders, units: d.units })));
    }

    // ── Sales by payment method ─────────────────────────────────────────────
    const salesByPaymentMethod = Object.entries(paymentMethods)
      .map(([method, amount]) => ({ method, amount, share: grossRevenue > 0 ? Math.round((amount / grossRevenue) * 10000) / 100 : 0 }))
      .sort((a, b) => b.amount - a.amount);

    // ── Sales by hour ───────────────────────────────────────────────────────
    const salesByHourArr = Object.entries(salesByHour)
      .map(([hour, revenue]) => ({ hour: Number(hour), revenue }))
      .sort((a, b) => a.hour - b.hour);

    // ── Campaign performance ────────────────────────────────────────────────
    const campaigns = await Campaign.find({
      $or: [
        { startDate: { $lte: end }, endDate: { $gte: start } },
        { status: { $in: ['ACTIVE', 'COMPLETED', 'ANALYSED'] } },
      ],
    }).lean().catch(() => []);

    const campaignPerformance = campaigns.map(c => ({
      _id: c._id,
      name: c.campaignName,
      type: c.campaignType,
      status: c.status,
      revenue: c.actualRevenue || 0,
      orders: c.totalOrders || 0,
      units: c.totalUnitsSold || 0,
      profit: c.actualProfit || 0,
      budget: c.budget || 0,
    }));

    // ── Categories & Tenders Available for Filter Selection ───────────────
    const availableCategories = Array.from(
      new Set([
        ...products.map(p => (p.categoryName || p.category || '').trim()).filter(Boolean),
        ...Object.keys(categoryMetrics)
      ])
    ).sort();

    const availablePaymentMethods = ['Cash', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Split'];

    // ── Optional Search Filtering on returned lists ────────────────────────
    let filteredTop = topProducts;
    let filteredSlow = slowProducts;
    let filteredRisk = stockoutRisk;
    let filteredCategories = categoryPerformance;

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filteredTop = topProducts.filter(p => p.name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q));
      filteredSlow = slowProducts.filter(p => p.name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q));
      filteredRisk = stockoutRisk.filter(p => p.name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q));
      filteredCategories = categoryPerformance.filter(c => c.name?.toLowerCase().includes(q));
    }

    // ── Assemble response ───────────────────────────────────────────────────
    res.json({
      period: { start, end, previousStart: prev.start, previousEnd: prev.end },
      filtersApplied: {
        period: req.query.period || '30d',
        category: category || 'all',
        paymentMethod: paymentMethod || 'all',
        customerType: customerType || 'all',
        search: search || '',
        startDate: req.query.startDate || '',
        endDate: req.query.endDate || '',
      },
      availableCategories,
      availablePaymentMethods,
      kpis: {
        grossRevenue,
        totalOrders,
        avgOrderValue,
        totalUnits,
        customerCount: uniqueCustomerIds.size,
        grossProfit,
        grossMarginPct,
        inventoryValue,
        purchaseValue,
        totalDiscounts,
        totalTax,
        revenueGrowth,
      },
      revenueTrend,
      categoryPerformance: filteredCategories,
      topProducts: filteredTop,
      slowProducts: filteredSlow,
      stockoutRisk: filteredRisk,
      lossMaking,
      salesByPaymentMethod,
      salesByHour: salesByHourArr,
      customerAnalytics: {
        totalCustomers: allCustomers.length,
        newCustomers,
        returningCustomers: uniqueCustomerIds.size - newCustomers,
        activeCustomers,
        inactiveCustomers,
        avgCustomerSpend,
        topCustomers,
      },
      campaignPerformance,
      // Legacy compatibility
      totalRevenue: grossRevenue,
      avgOrderValue,
      totalProducts: products.length,
      totalCustomers: allCustomers.length,
      categorySales: categoryMetrics ? Object.fromEntries(
        Object.entries(categoryMetrics).map(([k, v]) => [k, v.revenue])
      ) : {},
      salesCount: totalOrders,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── Product Performance Endpoint ───────────────────────────────────────────────
const getProductPerformance = async (req, res) => {
  try {
    const { start, end } = buildDateRange(req.query);
    const sales = await Sale.find({ createdAt: { $gte: start, $lte: end } }).lean();
    const products = await Product.find().lean();
    const productMap = {};
    products.forEach(p => { productMap[String(p._id)] = p; });

    const metrics = {};
    for (const sale of sales) {
      if (sale.items) {
        for (const item of sale.items) {
          const pid = String(item.productId || item.product || '');
          if (!pid) continue;
          const prod = productMap[pid];
          const qty = item.quantity || 0;
          const itemRevenue = item.subtotal || (item.price || 0) * qty;
          const itemCost = prod ? (prod.costPrice || 0) * qty : 0;
          if (!metrics[pid]) {
            metrics[pid] = {
              productId: pid, name: prod?.title || prod?.name || item.productName || 'Unknown',
              category: prod?.categoryName || prod?.category || 'General',
              brand: prod?.brand || 'Generic',
              unitsSold: 0, revenue: 0, cost: 0,
              currentStock: prod?.currentStock ?? prod?.stockQuantity ?? 0,
              costPrice: prod?.costPrice || 0,
              sellingPrice: prod?.sellingPrice || prod?.price || 0,
              reorderLevel: prod?.reorderLevel || prod?.minStockAlertThreshold || 10,
            };
          }
          metrics[pid].unitsSold += qty;
          metrics[pid].revenue += itemRevenue;
          metrics[pid].cost += itemCost;
        }
      }
    }

    const periodDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
    const list = Object.values(metrics).map(pm => {
      const profit = pm.revenue - pm.cost;
      const margin = pm.revenue > 0 ? Math.round((profit / pm.revenue) * 10000) / 100 : 0;
      const salesVelocity = Math.round((pm.unitsSold / periodDays) * 100) / 100;
      const daysOfInventory = salesVelocity > 0 ? Math.round(pm.currentStock / salesVelocity) : pm.currentStock > 0 ? 999 : 0;
      let classification = 'NORMAL';
      if (pm.unitsSold >= 10 && margin >= 10) classification = 'TOP_PERFORMER';
      else if (pm.unitsSold < 3 && pm.currentStock > 20) classification = 'SLOW_MOVING';
      else if (pm.currentStock > pm.unitsSold * 5 && pm.currentStock > 30) classification = 'OVERSTOCKED';
      else if (pm.currentStock <= pm.reorderLevel) classification = 'STOCKOUT_RISK';
      if (margin < 0) classification = 'LOSS_MAKING';
      return { ...pm, profit, margin, inventoryValue: pm.currentStock * pm.costPrice, salesVelocity, daysOfInventory, classification };
    });

    res.json(list.sort((a, b) => b.revenue - a.revenue));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAnalytics,
  getAnalyticsData: getAnalytics,
  getProductPerformance,
};
