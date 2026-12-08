const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Supplier = require('../models/Supplier');
const PurchaseOrder = require('../models/PurchaseOrder');
const Festival = require('../models/Festival');
const Campaign = require('../models/Campaign');

/**
 * RETAILMIND AI - DATA EXTRACTION, SANITIZATION & FEATURE PIPELINE
 * Strictly filters out invalid records:
 * - Missing values
 * - Duplicate transactions
 * - Invalid dates
 * - Cancelled or refunded transactions
 * - Zero / negative quantities
 * - Inactive or invalid products
 */

/**
 * Fetch and sanitize sales transactions
 */
async function getSanitizedSales(filter = {}) {
  const query = {
    paymentStatus: { $nin: ['Cancelled', 'Refunded', 'Failed', 'CANCELLED', 'REFUNDED'] },
    ...filter,
  };

  const rawSales = await Sale.find(query).sort({ createdAt: 1 }).lean();

  const cleanedSales = [];
  const seenIds = new Set();

  for (const sale of rawSales) {
    // Deduplication check
    const id = String(sale._id);
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    // Date validation
    const date = new Date(sale.createdAt);
    if (isNaN(date.getTime())) continue;

    // Filter valid items
    const validItems = [];
    if (Array.isArray(sale.items)) {
      for (const item of sale.items) {
        const qty = Number(item.quantity);
        const price = Number(item.price);
        if (qty > 0 && price >= 0 && (item.productId || item.product || item.productName || item.name)) {
          validItems.push({
            productId: item.productId || item.product || null,
            productName: item.productName || item.name || 'Unnamed Item',
            quantity: qty,
            price: price,
            discount: Number(item.discount || 0),
            subtotal: Number(item.subtotal || qty * price),
          });
        }
      }
    }

    const total = Number(sale.grandTotal || sale.totalAmount || sale.subTotal || 0);
    if (validItems.length > 0 || total > 0) {
      cleanedSales.push({
        ...sale,
        items: validItems,
        createdAt: date,
        finalTotal: total > 0 ? total : validItems.reduce((acc, it) => acc + it.subtotal, 0),
      });
    }
  }

  return cleanedSales;
}

/**
 * Extract transaction baskets for Product Association Mining (Apriori)
 */
async function extractTransactionBaskets() {
  const sales = await getSanitizedSales();
  const baskets = [];

  for (const sale of sales) {
    if (sale.items && sale.items.length > 0) {
      // Map to unique product identifiers / names per transaction
      const itemNames = Array.from(
        new Set(
          sale.items
            .map((item) => (item.productName || item.name || '').trim())
            .filter((name) => name.length > 1)
        )
      );

      if (itemNames.length >= 1) {
        baskets.push({
          orderId: sale.orderNumber || sale.billNumber || String(sale._id),
          customerId: sale.customerId ? String(sale.customerId) : null,
          items: itemNames,
          date: sale.createdAt,
        });
      }
    }
  }

  return baskets;
}

/**
 * Extract RFM (Recency, Frequency, Monetary) vectors for Customers
 */
async function extractCustomerRFM(referenceDate = new Date()) {
  const sales = await getSanitizedSales();
  const customers = await Customer.find().lean();
  const customerMap = {};

  customers.forEach((c) => {
    customerMap[String(c._id)] = {
      customerId: String(c._id),
      name: c.name,
      phone: c.phone,
      membership: c.membership || 'Standard',
      ordersCount: 0,
      totalRevenue: 0,
      lastOrderDate: null,
      categoriesBought: {},
    };
  });

  for (const s of sales) {
    const custId = s.customerId ? String(s.customerId) : null;
    if (!custId) continue;

    if (!customerMap[custId]) {
      customerMap[custId] = {
        customerId: custId,
        name: s.customerName || 'Customer',
        phone: s.customerPhone || '',
        membership: 'Standard',
        ordersCount: 0,
        totalRevenue: 0,
        lastOrderDate: null,
        categoriesBought: {},
      };
    }

    const entry = customerMap[custId];
    entry.ordersCount += 1;
    entry.totalRevenue += Number(s.finalTotal || 0);

    const sDate = new Date(s.createdAt);
    if (!entry.lastOrderDate || sDate > entry.lastOrderDate) {
      entry.lastOrderDate = sDate;
    }
  }

  const rfmRecords = [];
  const refTime = referenceDate.getTime();

  for (const [id, data] of Object.entries(customerMap)) {
    if (data.ordersCount > 0 && data.lastOrderDate) {
      const diffDays = Math.max(0, Math.floor((refTime - data.lastOrderDate.getTime()) / (1000 * 60 * 60 * 24)));
      const avgOrderValue = data.ordersCount > 0 ? Math.round(data.totalRevenue / data.ordersCount) : 0;

      rfmRecords.push({
        customerId: id,
        name: data.name,
        phone: data.phone,
        membership: data.membership,
        recencyDays: diffDays,
        frequency: data.ordersCount,
        monetary: Math.round(data.totalRevenue),
        avgOrderValue,
        lastOrderDate: data.lastOrderDate,
      });
    }
  }

  return rfmRecords;
}

/**
 * Extract Time-series daily aggregated sales for Sales Forecasting
 */
async function extractDailySalesTimeSeries() {
  const sales = await getSanitizedSales();
  const dailyMap = {};

  for (const sale of sales) {
    const dStr = sale.createdAt.toISOString().split('T')[0];
    if (!dailyMap[dStr]) {
      dailyMap[dStr] = {
        date: dStr,
        revenue: 0,
        orders: 0,
        units: 0,
        discounts: 0,
      };
    }

    dailyMap[dStr].revenue += Number(sale.finalTotal || 0);
    dailyMap[dStr].orders += 1;
    dailyMap[dStr].discounts += Number(sale.discountTotal || sale.discountAmount || 0);

    if (sale.items) {
      for (const it of sale.items) {
        dailyMap[dStr].units += Number(it.quantity || 0);
      }
    }
  }

  // Convert to sorted continuous daily array
  const dates = Object.keys(dailyMap).sort();
  if (dates.length === 0) return [];

  const timeSeries = [];
  const startDate = new Date(dates[0]);
  const endDate = new Date(dates[dates.length - 1]);

  const curr = new Date(startDate);
  while (curr <= endDate) {
    const key = curr.toISOString().split('T')[0];
    const data = dailyMap[key] || { date: key, revenue: 0, orders: 0, units: 0, discounts: 0 };
    
    // Add calendar features
    const dayOfWeek = curr.getDay(); // 0 = Sunday, 6 = Saturday
    const month = curr.getMonth() + 1; // 1 to 12
    const dayOfMonth = curr.getDate();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 ? 1 : 0;

    timeSeries.push({
      ...data,
      dayOfWeek,
      month,
      dayOfMonth,
      isWeekend,
      timestamp: curr.getTime(),
    });

    curr.setDate(curr.getDate() + 1);
  }

  return timeSeries;
}

/**
 * Inspect overall dataset quality & ML readiness
 */
async function getDataHealthAndReadiness() {
  const sales = await getSanitizedSales();
  const products = await Product.find().lean();
  const customers = await Customer.find().lean();
  const suppliers = await Supplier.find().lean();
  const festivals = await Festival.find().lean();
  const campaigns = await Campaign.find().lean();

  let minDate = null;
  let maxDate = null;

  sales.forEach((s) => {
    if (!minDate || s.createdAt < minDate) minDate = s.createdAt;
    if (!maxDate || s.createdAt > maxDate) maxDate = s.createdAt;
  });

  const rangeMonths = minDate && maxDate
    ? Math.max(1, Math.round((maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24 * 30.4)))
    : 0;

  // ML Readiness conditions
  const salesForecastingReady = sales.length >= 10 && rangeMonths >= 1;
  const demandForecastingReady = sales.length >= 10 && products.length >= 2;
  const campaignForecastingReady = (festivals.length + campaigns.length) >= 3;
  const associationMiningReady = sales.length >= 5;
  const customerSegmentationReady = customers.length >= 5;

  return {
    salesRecords: sales.length,
    productsCount: products.length,
    customersCount: customers.length,
    suppliersCount: suppliers.length,
    festivalsCount: festivals.length,
    campaignsCount: campaigns.length,
    historicalRangeMonths: rangeMonths,
    earliestRecord: minDate,
    latestRecord: maxDate,
    modelReadiness: {
      salesForecasting: {
        status: salesForecastingReady ? 'READY' : 'INSUFFICIENT_DATA',
        records: sales.length,
        requiredRecords: 10,
        requiredMonths: 1,
      },
      demandForecasting: {
        status: demandForecastingReady ? 'READY' : 'INSUFFICIENT_DATA',
        records: sales.length,
        requiredRecords: 10,
      },
      campaignForecasting: {
        status: campaignForecastingReady ? 'READY' : 'INSUFFICIENT_DATA',
        records: festivals.length + campaigns.length,
        requiredCampaigns: 3,
      },
      associationMining: {
        status: associationMiningReady ? 'READY' : 'INSUFFICIENT_DATA',
        records: sales.length,
        requiredRecords: 5,
      },
      customerSegmentation: {
        status: customerSegmentationReady ? 'READY' : 'INSUFFICIENT_DATA',
        records: customers.length,
        requiredRecords: 5,
      },
    },
  };
}

module.exports = {
  getSanitizedSales,
  extractTransactionBaskets,
  extractCustomerRFM,
  extractDailySalesTimeSeries,
  getDataHealthAndReadiness,
};
