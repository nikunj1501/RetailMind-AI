const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Customer = require('../models/Customer');

function getLocalDateKey(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTrendData(allSales, period = '7d') {
  const now = new Date();
  const buckets = [];

  if (period === '7d') {
    // Last 7 days ending today
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = getLocalDateKey(d);
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      buckets.push({
        key,
        name: dayName,
        label: `${dayName} ${d.getDate()}`,
        fullDate: d.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }),
        revenue: 0,
        orders: 0,
      });
    }
  } else if (period === '30d') {
    // Last 30 days ending today
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = getLocalDateKey(d);
      buckets.push({
        key,
        name: `${d.getDate()} ${d.toLocaleDateString('en-US', { month: 'short' })}`,
        label: `${d.getDate()} ${d.toLocaleDateString('en-US', { month: 'short' })}`,
        fullDate: d.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }),
        revenue: 0,
        orders: 0,
      });
    }
  } else if (period === 'this_month' || period === 'month') {
    // All days in current month
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(currentYear, currentMonth, day);
      const key = getLocalDateKey(d);
      buckets.push({
        key,
        name: `${day} ${d.toLocaleDateString('en-US', { month: 'short' })}`,
        label: `${day} ${d.toLocaleDateString('en-US', { month: 'short' })}`,
        fullDate: d.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }),
        revenue: 0,
        orders: 0,
      });
    }
  } else if (period === 'this_year' || period === 'year') {
    // 12 months of current year
    const currentYear = now.getFullYear();
    for (let m = 0; m < 12; m++) {
      const d = new Date(currentYear, m, 1);
      const monthShort = d.toLocaleDateString('en-US', { month: 'short' });
      buckets.push({
        key: `${currentYear}-${String(m + 1).padStart(2, '0')}`,
        name: monthShort,
        label: monthShort,
        fullDate: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        revenue: 0,
        orders: 0,
      });
    }
  } else {
    // 'all' - If store history is recent (<= 90 days), use daily buckets so all sales appear on their exact days
    let earliest = new Date();
    if (allSales.length > 0) {
      allSales.forEach((s) => {
        const d = new Date(s.createdAt);
        if (!isNaN(d.getTime()) && d < earliest) earliest = d;
      });
    } else {
      earliest = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const spanDays = Math.ceil((now.getTime() - earliest.getTime()) / (1000 * 60 * 60 * 24));

    if (spanDays <= 90) {
      // Daily buckets from earliest date to today
      const cur = new Date(earliest.getFullYear(), earliest.getMonth(), earliest.getDate());
      const stop = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      while (cur < stop) {
        const key = getLocalDateKey(cur);
        const dayNum = cur.getDate();
        const monthShort = cur.toLocaleDateString('en-US', { month: 'short' });
        const label = `${dayNum} ${monthShort}`;
        buckets.push({
          key,
          name: label,
          label,
          fullDate: cur.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }),
          revenue: 0,
          orders: 0,
        });
        cur.setDate(cur.getDate() + 1);
      }
    } else {
      // Multi-month span: Monthly buckets with clear year labels (e.g. Aug '26)
      const cur = new Date(earliest.getFullYear(), earliest.getMonth(), 1);
      const stop = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      while (cur < stop) {
        const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`;
        const monthShort = cur.toLocaleDateString('en-US', { month: 'short' });
        const label = `${monthShort} '${String(cur.getFullYear()).slice(-2)}`;
        buckets.push({
          key,
          name: label,
          label,
          fullDate: cur.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          revenue: 0,
          orders: 0,
        });
        cur.setMonth(cur.getMonth() + 1);
      }
    }
  }

  const bucketMap = {};
  buckets.forEach((b, idx) => {
    bucketMap[b.key] = idx;
  });

  let periodRevenue = 0;
  let periodOrders = 0;

  allSales.forEach((sale) => {
    const saleDate = new Date(sale.createdAt);
    const amt = Number(sale.grandTotal || sale.totalAmount || sale.subTotal || 0);

    let key;
    if (period === 'this_year' || period === 'year') {
      key = `${saleDate.getFullYear()}-${String(saleDate.getMonth() + 1).padStart(2, '0')}`;
    } else if (period === 'all') {
      // Check if buckets are daily or monthly
      const dateKey = getLocalDateKey(saleDate);
      if (bucketMap[dateKey] !== undefined) {
        key = dateKey;
      } else {
        key = `${saleDate.getFullYear()}-${String(saleDate.getMonth() + 1).padStart(2, '0')}`;
      }
    } else {
      key = getLocalDateKey(saleDate);
    }

    if (bucketMap[key] !== undefined) {
      const idx = bucketMap[key];
      buckets[idx].revenue += Math.round(amt);
      buckets[idx].orders += 1;
      periodRevenue += amt;
      periodOrders += 1;
    }
  });

  return {
    chartData: buckets,
    periodRevenue: Math.round(periodRevenue),
    periodOrders,
  };
}

exports.getDashboardStats = async (req, res) => {
  try {
    const period = req.query.period || '7d';
    const allSales = await Sale.find().sort({ createdAt: -1 });
    const totalOrders = allSales.length;
    const totalRevenue = allSales.reduce((acc, sale) => {
      const amt = sale.grandTotal || sale.totalAmount || sale.subTotal || 0;
      return acc + amt;
    }, 0);

    const products = await Product.find();
    const lowStockProducts = products.filter((p) => {
      const stock = p.currentStock !== undefined && p.currentStock !== null ? p.currentStock : (p.stockQuantity || 0);
      const thresh = p.reorderLevel !== undefined && p.reorderLevel !== null ? p.reorderLevel : (p.minStockAlertThreshold !== undefined ? p.minStockAlertThreshold : (p.lowStockThreshold || 10));
      return stock <= thresh;
    });

    const recentSales = allSales.slice(0, 5);
    const totalCustomers = await Customer.countDocuments();

    const trend = getTrendData(allSales, period);

    res.json({
      totalRevenue,
      totalOrders,
      totalProducts: products.length,
      totalCustomers,
      lowStockCount: lowStockProducts.length,
      lowStockItems: lowStockProducts.map((p) => ({
        _id: p._id,
        name: p.title || p.name,
        category: p.categoryName || p.category,
        stock: p.currentStock !== undefined ? p.currentStock : p.stockQuantity,
        threshold: p.reorderLevel !== undefined ? p.reorderLevel : (p.minStockAlertThreshold !== undefined ? p.minStockAlertThreshold : p.lowStockThreshold),
      })),
      recentSales,
      period,
      periodRevenue: trend.periodRevenue,
      periodOrders: trend.periodOrders,
      chartData: trend.chartData,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

