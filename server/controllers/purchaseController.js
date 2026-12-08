const PurchaseOrder = require('../models/PurchaseOrder');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const InventoryLog = require('../models/InventoryLog');
const Notification = require('../models/Notification');

// @desc Get all Purchase Orders (with automatic supplier isolation for supplier accounts)
exports.getPurchases = async (req, res) => {
  try {
    const filter = {};
    if (req.user?.role === 'supplier') {
      if (!req.user.supplierId) {
        return res.json([]);
      }
      filter.supplierId = req.user.supplierId;
    } else if (req.query.supplierId) {
      filter.supplierId = req.query.supplierId;
    }
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }

    const purchases = await PurchaseOrder.find(filter).sort({ createdAt: -1 });
    res.json(purchases);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Create a new Purchase Order
exports.createPurchase = async (req, res) => {
  try {
    const body = req.body;
    const poNumber = body.purchaseOrderNumber || body.poNumber || `PO-${Date.now().toString().slice(-6)}`;
    const totalAmount = Number(body.totalAmount || body.totalCost || 0);

    const purchase = new PurchaseOrder({
      ...body,
      purchaseOrderNumber: poNumber,
      poNumber,
      totalAmount,
      totalCost: totalAmount,
      status: body.status || 'Ordered',
      paymentStatus: body.paymentStatus || 'Pending',
    });
    const saved = await purchase.save();

    // Update supplier total purchases amount
    if (saved.supplierId) {
      await Supplier.findByIdAndUpdate(saved.supplierId, {
        $inc: { 
          totalPurchasesAmount: totalAmount,
          outstandingBalance: saved.paymentStatus === 'Paid' ? 0 : totalAmount 
        }
      });
    }

    // Create Notification
    await Notification.create({
      type: 'PURCHASE_ORDER',
      title: `New PO Created: ${poNumber}`,
      message: `Purchase Order for ${saved.supplierName} worth ₹${totalAmount.toLocaleString('en-IN')} has been generated.`,
      severity: 'info',
      link: '/purchases',
    });

    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Update Purchase Order Status & Details
exports.updatePurchaseStatus = async (req, res) => {
  try {
    const { status, paymentStatus, trackingNumber, carrierName, supplierNotes, supplierInvoiceNumber, expectedDeliveryDate } = req.body;
    const purchase = await PurchaseOrder.findById(req.params.id);
    if (!purchase) return res.status(404).json({ message: 'Purchase Order not found' });

    const prevStatus = purchase.status;
    const prevPayment = purchase.paymentStatus;

    if (status) purchase.status = status;
    if (paymentStatus) purchase.paymentStatus = paymentStatus;
    if (trackingNumber !== undefined) purchase.trackingNumber = trackingNumber;
    if (carrierName !== undefined) purchase.carrierName = carrierName;
    if (supplierNotes !== undefined) purchase.supplierNotes = supplierNotes;
    if (supplierInvoiceNumber !== undefined) purchase.supplierInvoiceNumber = supplierInvoiceNumber;
    if (expectedDeliveryDate !== undefined) purchase.expectedDeliveryDate = expectedDeliveryDate;

    // Handle "Received" status transition
    if (status === 'Received') {
      purchase.receivedDate = new Date();
      if (!paymentStatus) {
        purchase.paymentStatus = 'Paid';
      }

      // If status newly changed to Received, increment inventory stock
      if (prevStatus !== 'Received') {
        for (const item of purchase.items || []) {
          const pId = item.productId || item.product;
          if (pId) {
            const product = await Product.findById(pId);
            if (product) {
              const currentStock = product.currentStock !== undefined && product.currentStock !== null 
                ? product.currentStock 
                : (product.stockQuantity || 0);
              const addQty = Number(item.quantity || 0);
              const newStock = currentStock + addQty;

              product.currentStock = newStock;
              product.stockQuantity = newStock;
              await product.save();

              item.receivedQuantity = addQty;

              await InventoryLog.create({
                productId: product._id,
                product: product._id,
                productName: product.title || product.name,
                sku: product.sku,
                type: 'STOCK_IN',
                quantity: addQty,
                previousStock: currentStock,
                newStock,
                reason: `Received PO #${purchase.purchaseOrderNumber || purchase.poNumber} from ${purchase.supplierName}`,
                performedBy: 'Admin',
              });
            }
          }
        }

        // Create System Alert
        await Notification.create({
          type: 'STOCK_UPDATE',
          title: `Stock Received: ${purchase.purchaseOrderNumber || purchase.poNumber}`,
          message: `Goods from ${purchase.supplierName} have arrived. Inventory stock has been automatically incremented.`,
          severity: 'info',
          link: '/inventory',
        });
      }
    }

    // Handle settlement updates on Supplier record
    if (purchase.supplierId && (paymentStatus === 'Paid' && prevPayment !== 'Paid')) {
      await Supplier.findByIdAndUpdate(purchase.supplierId, {
        $inc: { 
          totalPaidAmount: purchase.totalAmount || purchase.totalCost || 0,
          outstandingBalance: -(purchase.totalAmount || purchase.totalCost || 0)
        }
      });
    }

    const updated = await purchase.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Supplier Action: Acknowledge Purchase Order
exports.acknowledgePurchase = async (req, res) => {
  try {
    const { expectedDeliveryDate, supplierNotes } = req.body;
    const purchase = await PurchaseOrder.findById(req.params.id);
    if (!purchase) return res.status(404).json({ message: 'Purchase Order not found' });

    if (
      req.user?.role === 'supplier' &&
      (!req.user.supplierId ||
        !purchase.supplierId ||
        purchase.supplierId.toString() !== req.user.supplierId.toString())
    ) {
      return res.status(403).json({
        message: 'Access denied: you can only acknowledge your own purchase orders.',
      });
    }

    purchase.status = 'Acknowledged';
    if (expectedDeliveryDate) purchase.expectedDeliveryDate = new Date(expectedDeliveryDate);
    if (supplierNotes) purchase.supplierNotes = supplierNotes;

    const saved = await purchase.save();

    await Notification.create({
      type: 'SUPPLIER_UPDATE',
      title: `PO Acknowledged by ${purchase.supplierName}`,
      message: `Purchase Order #${purchase.purchaseOrderNumber || purchase.poNumber} was confirmed. Expected delivery: ${expectedDeliveryDate ? new Date(expectedDeliveryDate).toLocaleDateString() : 'Pending'}.`,
      severity: 'info',
      link: '/purchases',
    });

    res.json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Supplier Action: Dispatch Shipment with Tracking Info
exports.dispatchPurchase = async (req, res) => {
  try {
    const { carrierName, trackingNumber, supplierInvoiceNumber, supplierNotes } = req.body;
    const purchase = await PurchaseOrder.findById(req.params.id);
    if (!purchase) return res.status(404).json({ message: 'Purchase Order not found' });

    if (
      req.user?.role === 'supplier' &&
      (!req.user.supplierId ||
        !purchase.supplierId ||
        purchase.supplierId.toString() !== req.user.supplierId.toString())
    ) {
      return res.status(403).json({
        message: 'Access denied: you can only dispatch your own purchase orders.',
      });
    }

    purchase.status = 'In Transit';
    purchase.dispatchDate = new Date();
    if (carrierName) purchase.carrierName = carrierName;
    if (trackingNumber) purchase.trackingNumber = trackingNumber;
    if (supplierInvoiceNumber) purchase.supplierInvoiceNumber = supplierInvoiceNumber;
    if (supplierNotes) purchase.supplierNotes = supplierNotes;

    const saved = await purchase.save();

    await Notification.create({
      type: 'SUPPLIER_DISPATCH',
      title: `Shipment Dispatched: #${purchase.purchaseOrderNumber || purchase.poNumber}`,
      message: `${purchase.supplierName} dispatched goods via ${carrierName || 'Courier'} (Tracking: ${trackingNumber || 'N/A'}).`,
      severity: 'info',
      link: '/purchases',
    });

    res.json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc AI Supply Chain: Auto-Generate Restock Purchase Orders based on Low Stock & Supplier Mapping
exports.generateAutoRestockPOs = async (req, res) => {
  try {
    const products = await Product.find({ status: 'Active' });
    const suppliers = await Supplier.find({ status: 'Active' });

    const lowStockProducts = products.filter((p) => {
      const stock = p.currentStock !== undefined && p.currentStock !== null ? p.currentStock : (p.stockQuantity || 0);
      const threshold = p.minStockAlertThreshold !== undefined && p.minStockAlertThreshold !== null ? p.minStockAlertThreshold : (p.lowStockThreshold || 10);
      return stock <= threshold;
    });

    if (lowStockProducts.length === 0) {
      return res.json({ 
        message: 'All inventory stock levels are healthy! No replenishment POs needed right now.',
        generatedCount: 0,
        purchaseOrders: [] 
      });
    }

    // Group products by supplier
    const supplierGroups = {};
    const fallbackSupplier = suppliers[0];

    for (const prod of lowStockProducts) {
      let supplierId = prod.primarySupplierId;
      let supplier = suppliers.find((s) => s._id.toString() === (supplierId ? supplierId.toString() : ''));

      // If no primary supplier assigned, match by category or fallback
      if (!supplier) {
        supplier = suppliers.find((s) => s.categoriesSupplied && s.categoriesSupplied.includes(prod.category)) || fallbackSupplier;
      }

      if (supplier) {
        const sKey = supplier._id.toString();
        if (!supplierGroups[sKey]) {
          supplierGroups[sKey] = {
            supplier,
            items: [],
          };
        }

        const currentStock = prod.currentStock !== undefined && prod.currentStock !== null ? prod.currentStock : (prod.stockQuantity || 0);
        const alertThreshold = prod.minStockAlertThreshold || prod.lowStockThreshold || 10;
        const reorderQty = prod.reorderQuantity || Math.max(alertThreshold * 2, 20);
        const costPrice = prod.supplierCostPrice || prod.costPrice || (prod.price * 0.7) || 500;

        supplierGroups[sKey].items.push({
          productId: prod._id,
          product: prod._id,
          productName: prod.title || prod.name,
          name: prod.title || prod.name,
          quantity: reorderQty,
          unitCost: costPrice,
          costPrice: costPrice,
          totalCost: reorderQty * costPrice,
        });
      }
    }

    const createdPOs = [];
    for (const sKey in supplierGroups) {
      const group = supplierGroups[sKey];
      const poItems = group.items;
      const totalAmount = poItems.reduce((sum, item) => sum + item.totalCost, 0);
      const poNum = `PO-AI-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 100)}`;

      const expectedDays = group.supplier.leadTimeDays || 3;
      const expectedDate = new Date();
      expectedDate.setDate(expectedDate.getDate() + expectedDays);

      const newPO = await PurchaseOrder.create({
        purchaseOrderNumber: poNum,
        poNumber: poNum,
        supplierId: group.supplier._id,
        supplier: group.supplier._id,
        supplierName: group.supplier.companyName || group.supplier.name,
        items: poItems,
        totalAmount,
        totalCost: totalAmount,
        status: 'Ordered',
        paymentStatus: 'Pending',
        priority: 'High',
        expectedDeliveryDate: expectedDate,
        supplierNotes: `Auto-generated by AI Supply Chain Optimizer for ${poItems.length} low-stock products.`,
        createdBy: 'AI Supply Chain Agent',
      });

      // Update supplier purchase stats
      await Supplier.findByIdAndUpdate(group.supplier._id, {
        $inc: { 
          totalPurchasesAmount: totalAmount,
          outstandingBalance: totalAmount 
        }
      });

      createdPOs.push(newPO);
    }

    // Create system notification
    await Notification.create({
      type: 'AI_SUPPLY_CHAIN',
      title: `AI Generated ${createdPOs.length} Restock Purchase Orders`,
      message: `Automatic purchase orders dispatched to ${createdPOs.length} vendor(s) for ${lowStockProducts.length} low-stock products.`,
      severity: 'info',
      link: '/purchases',
    });

    res.status(201).json({
      message: `Successfully generated ${createdPOs.length} purchase orders for ${lowStockProducts.length} low stock items!`,
      generatedCount: createdPOs.length,
      purchaseOrders: createdPOs,
    });
  } catch (error) {
    console.error('Auto Restock Error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc Supply Chain Analytics & Executive KPI Metrics
exports.getSupplyChainMetrics = async (req, res) => {
  try {
    const [suppliers, purchases, products] = await Promise.all([
      Supplier.find({ status: 'Active' }),
      PurchaseOrder.find(),
      Product.find({ status: 'Active' }),
    ]);

    const totalSuppliers = suppliers.length;
    const totalProcurementSpend = purchases.reduce((sum, p) => sum + (p.totalAmount || p.totalCost || 0), 0);
    const activeOrders = purchases.filter((p) => p.status === 'Ordered' || p.status === 'Acknowledged');
    const inTransitOrders = purchases.filter((p) => p.status === 'In Transit' || p.status === 'Dispatched');
    const receivedOrders = purchases.filter((p) => p.status === 'Received');

    const lowStockCount = products.filter((p) => {
      const stock = p.currentStock !== undefined ? p.currentStock : (p.stockQuantity || 0);
      const threshold = p.minStockAlertThreshold || p.lowStockThreshold || 10;
      return stock <= threshold;
    }).length;

    // Average supplier rating and lead time
    const avgRating = suppliers.length > 0 
      ? (suppliers.reduce((sum, s) => sum + (s.rating || 4.5), 0) / suppliers.length).toFixed(1) 
      : 4.8;
    const avgLeadTime = suppliers.length > 0
      ? (suppliers.reduce((sum, s) => sum + (s.leadTimeDays || 3), 0) / suppliers.length).toFixed(0)
      : 3;
    const avgOnTimeRate = suppliers.length > 0
      ? (suppliers.reduce((sum, s) => sum + (s.onTimeDeliveryRate || 95), 0) / suppliers.length).toFixed(0)
      : 96;

    res.json({
      totalSuppliers,
      totalProcurementSpend,
      openOrdersCount: activeOrders.length,
      inTransitCount: inTransitOrders.length,
      receivedCount: receivedOrders.length,
      lowStockRiskCount: lowStockCount,
      avgSupplierRating: Number(avgRating),
      avgLeadTimeDays: Number(avgLeadTime),
      onTimeFulfillmentRate: Number(avgOnTimeRate),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
