const mongoose = require('mongoose');
const Festival = require('../models/Festival');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const PurchaseOrder = require('../models/PurchaseOrder');
const PurchaseRequest = require('../models/PurchaseRequest');
const geminiService = require('../services/gemini');

// ─── 1. Get All Festivals / Campaigns ─────────────────────────────────────────
exports.getFestivals = async (req, res) => {
  try {
    const festivals = await Festival.find().sort({ createdAt: -1 }).populate('productIds').lean();
    res.json(festivals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── 2. Create Festival Campaign ──────────────────────────────────────────────
exports.createFestival = async (req, res) => {
  try {
    const body = req.body;
    const name = body.festivalName || body.name || 'New Festival Campaign';
    const festival = new Festival({
      ...body,
      festivalName: name,
      name,
      status: body.status || 'DRAFT',
      offers: {
        discountType: body.offers?.discountType || 'PERCENTAGE',
        discountValue: body.offers?.discountValue || body.discountPercentage || 15,
        couponCode: body.offers?.couponCode || (name.replace(/\s+/g, '').slice(0, 6).toUpperCase() + '15'),
      }
    });
    const saved = await festival.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── 3. Update Festival Campaign ──────────────────────────────────────────────
exports.updateFestival = async (req, res) => {
  try {
    const body = req.body;
    if (body.festivalName || body.name) {
      body.festivalName = body.festivalName || body.name;
      body.name = body.festivalName;
    }
    const updated = await Festival.findByIdAndUpdate(req.params.id, body, { new: true }).populate('productIds');
    if (!updated) return res.status(404).json({ message: 'Festival campaign not found' });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── 4. Delete Festival Campaign ──────────────────────────────────────────────
exports.deleteFestival = async (req, res) => {
  try {
    const deleted = await Festival.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Festival campaign not found' });
    res.json({ message: 'Festival campaign deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── 5. Update Status (Lifecycle Transition) ──────────────────────────────────
exports.updateFestivalStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const festival = await Festival.findById(req.params.id);
    if (!festival) return res.status(404).json({ message: 'Festival campaign not found' });

    festival.status = status;
    if (status === 'APPROVED') {
      festival.approvedAt = new Date();
      festival.approvedBy = req.user?.name || 'Admin';
    }

    await festival.save();
    res.json(festival);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── 6. AI Strategy Generation ────────────────────────────────────────────────
exports.generateAIStrategy = async (req, res) => {
  try {
    const festival = await Festival.findById(req.params.id).populate('productIds');
    if (!festival) return res.status(404).json({ message: 'Festival campaign not found' });

    // Gather target products
    let products = festival.productIds || [];
    if (products.length === 0 && (festival.targetCategory || festival.categoryIds?.length)) {
      const cats = (festival.categoryIds?.length ? festival.categoryIds : [festival.targetCategory]).filter(Boolean);
      const isAll = cats.some(c => !c || c.toLowerCase() === 'all categories' || c.toLowerCase() === 'all');
      if (isAll) {
        products = await Product.find().limit(20).lean();
      } else {
        products = await Product.find({
          $or: [
            { categoryName: { $in: cats } },
            { category: { $in: cats } }
          ]
        }).limit(20).lean();
      }
    }
    if (products.length === 0) {
      // General selection of top products
      products = await Product.find().limit(10).lean();
    }

    // Historical sales data (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentSales = await Sale.find({ createdAt: { $gte: thirtyDaysAgo } }).lean();

    const productStats = {};
    for (const p of products) {
      const pid = String(p._id);
      productStats[pid] = {
        name: p.title || p.name,
        category: p.categoryName || p.category || 'General',
        currentStock: p.currentStock ?? p.stockQuantity ?? 0,
        costPrice: p.costPrice || 0,
        sellingPrice: p.sellingPrice || p.price || 0,
        salesLast30d: 0,
      };
    }

    for (const sale of recentSales) {
      for (const item of sale.items || []) {
        const pid = String(item.productId || item.product || '');
        if (productStats[pid]) {
          productStats[pid].salesLast30d += item.quantity || 0;
        }
      }
    }

    const campaignContext = {
      festivalName: festival.festivalName || festival.name,
      dateRange: `${festival.startDate ? new Date(festival.startDate).toLocaleDateString() : ''} to ${festival.endDate ? new Date(festival.endDate).toLocaleDateString() : ''}`,
      budget: festival.budget || 5000,
      targetCategory: festival.targetCategory || 'General',
      products: Object.values(productStats).slice(0, 10),
    };

    const prompt = `You are an elite retail merchandiser and promotional strategy AI.
Create an actionable, data-driven festival campaign strategy for:
${JSON.stringify(campaignContext, null, 2)}

Return a valid JSON object with:
- executiveSummary: (2-3 concise sentences on the overall campaign objective and expected outcome)
- recommendedDiscount: (A recommended percentage discount number, e.g. 15 or 20)
- discountType: ("PERCENTAGE" or "BUNDLE" or "FLAT")
- couponCode: (A catchy coupon code string, e.g. DIWALI20)
- targetAudienceSegments: (Array of strings, e.g. ["Loyal Customers", "High-Volume Shoppers", "Category Enthusiasts"])
- recommendedChannels: (Array of strings from ["whatsapp", "sms", "email", "in_store", "social_media"])
- priorityProducts: (Array of objects with { productName, reason, projectedDemandUnits, suggestedDiscountPercent })
- procurementAlerts: (Array of strings warning about potential inventory shortages)
- estimatedRevenueBoost: (e.g. "+35% over baseline")
- expectedROI: (e.g. "3.8x marketing budget")

Return ONLY the JSON object.`;

    const geminiRes = await geminiService.generateCampaignStrategy(prompt);
    const aiRes = geminiRes.ok ? geminiRes.data : null;

    const fallbackStrategy = {
      executiveSummary: `Strategic festival push for ${festival.festivalName || festival.name}. Optimize inventory turnover through targeted bundle promotions and seasonal discounts.`,
      recommendedDiscount: festival.discountPercentage || 15,
      discountType: 'PERCENTAGE',
      couponCode: (festival.festivalName || 'FEST').replace(/\s+/g, '').toUpperCase().slice(0, 6) + '15',
      targetAudienceSegments: ['Regular Customers', 'Festival Shoppers', 'Category Enthusiasts'],
      recommendedChannels: ['whatsapp', 'sms', 'in_store'],
      priorityProducts: Object.values(productStats).slice(0, 5).map(p => ({
        productName: p.name,
        reason: 'High seasonal relevance and margin opportunity',
        projectedDemandUnits: Math.max(25, (p.salesLast30d || 10) * 2),
        suggestedDiscountPercent: festival.discountPercentage || 15
      })),
      procurementAlerts: Object.values(productStats)
        .filter(p => p.currentStock < 15)
        .map(p => `${p.name} has low stock (${p.currentStock} units); restock recommended before launch.`),
      estimatedRevenueBoost: '+25% to +40%',
      expectedROI: '3.2x',
    };

    const finalStrategy = aiRes || fallbackStrategy;

    festival.aiStrategy = finalStrategy;
    festival.status = festival.status === 'DRAFT' ? 'AI_PLANNING' : festival.status;
    if (finalStrategy.couponCode && (!festival.offers || !festival.offers.couponCode)) {
      if (!festival.offers) festival.offers = {};
      festival.offers.couponCode = finalStrategy.couponCode;
      festival.offers.discountValue = finalStrategy.recommendedDiscount || 15;
    }
    await festival.save();

    res.json({
      message: 'AI Strategy generated successfully',
      aiStrategy: finalStrategy,
      festival,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── 7. Inventory Readiness Check ─────────────────────────────────────────────
exports.checkInventoryReadiness = async (req, res) => {
  try {
    const festival = await Festival.findById(req.params.id).populate('productIds');
    if (!festival) return res.status(404).json({ message: 'Festival campaign not found' });

    let products = festival.productIds || [];
    if (products.length === 0 && (festival.targetCategory || festival.categoryIds?.length)) {
      const cats = (festival.categoryIds?.length ? festival.categoryIds : [festival.targetCategory]).filter(Boolean);
      const isAll = cats.some(c => !c || c.toLowerCase() === 'all categories' || c.toLowerCase() === 'all');
      if (isAll) {
        products = await Product.find().limit(20).lean();
      } else {
        products = await Product.find({
          $or: [
            { categoryName: { $in: cats } },
            { category: { $in: cats } }
          ]
        }).lean();
      }
    }
    if (products.length === 0) {
      products = await Product.find().limit(15).lean();
    }

    // Pending POs
    const activePOs = await PurchaseOrder.find({
      status: { $in: ['ISSUED', 'CONFIRMED', 'DISPATCHED', 'PARTIAL'] }
    }).lean();

    const incomingUnitsMap = {};
    for (const po of activePOs) {
      for (const item of po.items || []) {
        const pid = String(item.productId || '');
        incomingUnitsMap[pid] = (incomingUnitsMap[pid] || 0) + (item.orderQuantity || item.quantity || 0);
      }
    }

    // Projected demand lookup from AI strategy if available
    const aiDemandMap = {};
    if (festival.aiStrategy?.priorityProducts) {
      for (const pp of festival.aiStrategy.priorityProducts) {
        if (pp.productName) {
          aiDemandMap[pp.productName.toLowerCase()] = pp.projectedDemandUnits;
        }
      }
    }

    const items = [];
    let hasInsufficient = false;
    let hasAtRisk = false;

    for (const p of products) {
      const pid = String(p._id);
      const stock = p.currentStock ?? p.stockQuantity ?? 0;
      const pName = p.title || p.name;
      const projectedDemand = aiDemandMap[pName.toLowerCase()] || Math.max(25, (p.reorderQuantity || 20) * 1.5);
      const incoming = incomingUnitsMap[pid] || 0;
      const totalAvailable = stock + incoming;
      const shortfall = Math.max(0, projectedDemand - totalAvailable);

      let status = 'SUFFICIENT';
      if (shortfall > 0) {
        if (stock === 0) {
          status = 'INSUFFICIENT';
          hasInsufficient = true;
        } else {
          status = 'AT_RISK';
          hasAtRisk = true;
        }
      }

      const rawSupplierId = p.preferredSupplierId || p.primarySupplierId;
      const validSupplierId = (rawSupplierId && mongoose.Types.ObjectId.isValid(rawSupplierId)) ? rawSupplierId : null;

      items.push({
        productId: p._id,
        productName: pName,
        category: p.categoryName || p.category || 'General',
        currentStock: stock,
        incomingUnits: incoming,
        projectedDemand,
        shortfall,
        costPrice: p.costPrice || 0,
        estimatedCostToRestock: shortfall * (p.costPrice || 0),
        preferredSupplierId: validSupplierId,
        status,
      });
    }

    const overallStatus = hasInsufficient ? 'INSUFFICIENT' : (hasAtRisk ? 'AT_RISK' : 'SUFFICIENT');

    res.json({
      festivalId: festival._id,
      festivalName: festival.festivalName || festival.name,
      overallStatus,
      totalItemsChecked: items.length,
      shortfallItemsCount: items.filter(i => i.shortfall > 0).length,
      items,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── 8. Create Purchase Requests for Shortfall ────────────────────────────────
exports.createProcurementRequests = async (req, res) => {
  try {
    const festival = await Festival.findById(req.params.id).populate('productIds');
    if (!festival) return res.status(404).json({ message: 'Festival campaign not found' });

    const readiness = await checkReadinessInternal(festival);
    const shortfallItems = readiness.items.filter(i => i.shortfall > 0);

    if (shortfallItems.length === 0) {
      return res.json({ message: 'All products have sufficient stock. No purchase requests needed.', count: 0 });
    }

    const createdPRs = [];
    for (const item of shortfallItems) {
      const validSupplierId = (item.preferredSupplierId && mongoose.Types.ObjectId.isValid(item.preferredSupplierId))
        ? item.preferredSupplierId
        : null;

      const pr = await PurchaseRequest.create({
        requestId: `PR-FEST-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`,
        requestedBy: `Campaign Restock: ${festival.festivalName || festival.name}`,
        department: 'Campaign Merchandising',
        items: [{
          productId: item.productId,
          productName: item.productName,
          requestedQuantity: item.shortfall,
          recommendedSupplierId: validSupplierId,
          reason: `Anticipated campaign demand (${item.projectedDemand} units). Current stock: ${item.currentStock}. Shortfall: ${item.shortfall}.`
        }],
        priority: item.currentStock === 0 ? 'Urgent' : 'High',
        status: 'DRAFT',
        notes: `Auto-generated for campaign "${festival.festivalName || festival.name}". Target launch date: ${festival.startDate ? new Date(festival.startDate).toLocaleDateString() : 'Upcoming'}`
      });
      createdPRs.push(pr);
    }

    res.json({
      message: `Created ${createdPRs.length} purchase requests to cover inventory shortfall.`,
      count: createdPRs.length,
      purchaseRequests: createdPRs,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Internal readiness helper
async function checkReadinessInternal(festival) {
  let products = festival.productIds || [];
  if (products.length === 0 && (festival.targetCategory || festival.categoryIds?.length)) {
    const cats = (festival.categoryIds?.length ? festival.categoryIds : [festival.targetCategory]).filter(Boolean);
    const isAll = cats.some(c => !c || c.toLowerCase() === 'all categories' || c.toLowerCase() === 'all');
    if (isAll) {
      products = await Product.find().limit(20).lean();
    } else {
      products = await Product.find({
        $or: [
          { categoryName: { $in: cats } },
          { category: { $in: cats } }
        ]
      }).lean();
    }
  }
  if (products.length === 0) {
    products = await Product.find().limit(15).lean();
  }

  const items = [];
  for (const p of products) {
    const stock = p.currentStock ?? p.stockQuantity ?? 0;
    const projectedDemand = Math.max(25, (p.reorderQuantity || 20) * 1.5);
    const shortfall = Math.max(0, projectedDemand - stock);
    const rawSupplierId = p.preferredSupplierId || p.primarySupplierId;
    const validSupplierId = (rawSupplierId && mongoose.Types.ObjectId.isValid(rawSupplierId)) ? rawSupplierId : null;
    items.push({
      productId: p._id,
      productName: p.title || p.name,
      currentStock: stock,
      projectedDemand,
      shortfall,
      preferredSupplierId: validSupplierId,
    });
  }
  return { items };
}

// ─── 9. Campaign Performance ──────────────────────────────────────────────────
exports.getCampaignPerformance = async (req, res) => {
  try {
    const festival = await Festival.findById(req.params.id);
    if (!festival) return res.status(404).json({ message: 'Festival campaign not found' });

    // Look for sales attributed to this festival
    const orConditions = [{ campaignId: festival._id }];
    if (festival.offers?.couponCode) {
      const cleanCoupon = festival.offers.couponCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      orConditions.push({ couponCode: new RegExp(`^${cleanCoupon}$`, 'i') });
    }

    if (festival.startDate && festival.endDate) {
      orConditions.push({
        createdAt: {
          $gte: new Date(festival.startDate),
          $lte: new Date(new Date(festival.endDate).setHours(23, 59, 59, 999))
        }
      });
    }

    const sales = await Sale.find({ $or: orConditions }).lean();

    let totalRevenue = 0;
    let totalUnitsSold = 0;
    let totalOrders = sales.length;
    const productSalesMap = {};

    for (const sale of sales) {
      const rev = sale.grandTotal || sale.totalAmount || 0;
      totalRevenue += rev;

      for (const item of sale.items || []) {
        const qty = item.quantity || 0;
        totalUnitsSold += qty;
        const pid = String(item.productId || item.product || '');
        const pName = item.productName || item.name || 'Unknown Product';
        if (!productSalesMap[pid]) {
          productSalesMap[pid] = { name: pName, units: 0, revenue: 0 };
        }
        productSalesMap[pid].units += qty;
        productSalesMap[pid].revenue += item.subtotal || (item.price || 0) * qty;
      }
    }

    const grossProfit = Math.round((totalRevenue * 0.28) * 100) / 100; // estimated margin 28% if cost not populated
    const budget = festival.budget || 5000;
    const roi = budget > 0 ? Math.round((totalRevenue / budget) * 10) / 10 : 0;

    // Update festival metrics
    festival.actualRevenue = totalRevenue;
    festival.totalOrders = totalOrders;
    festival.totalUnitsSold = totalUnitsSold;
    festival.actualProfit = grossProfit;
    await festival.save();

    res.json({
      festivalId: festival._id,
      festivalName: festival.festivalName || festival.name,
      status: festival.status,
      metrics: {
        totalRevenue,
        totalOrders,
        totalUnitsSold,
        grossProfit,
        budget,
        roi: `${roi}x`,
        averageOrderValue: totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0,
      },
      topProducts: Object.values(productSalesMap).sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
