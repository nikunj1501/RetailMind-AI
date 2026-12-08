const mongoose = require('mongoose');
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const InventoryLog = require('../models/InventoryLog');
const Customer = require('../models/Customer');
const Invoice = require('../models/Invoice');
const Notification = require('../models/Notification');
const Campaign = require('../models/Campaign');
const Festival = require('../models/Festival');
const { formatIndianPhone, getPhoneVariants } = require('../utils/phoneUtils');

// Get all sales
exports.getSales = async (req, res) => {
  try {
    const { customerId, customerPhone, from, to } = req.query;

    const filter = {};

    if (customerId && customerId !== 'null' && customerId !== 'undefined') {
      const idStr = String(customerId).trim();
      const idList = [idStr];
      if (mongoose.isValidObjectId(idStr)) {
        idList.push(new mongoose.Types.ObjectId(idStr));
      }

      const orConditions = [
        { customerId: { $in: idList } },
        { customer: { $in: idList } }
      ];

      // If customerPhone is also provided, include unassigned walk-in sales matching this phone
      // ONLY if they do NOT belong to any customer (preventing cross-customer pollution)
      if (customerPhone) {
        const phonePatterns = getPhoneVariants(customerPhone);
        if (phonePatterns.length > 0) {
          orConditions.push({
            $and: [
              { customerId: { $in: [null, '', undefined] } },
              { customer: { $in: [null, '', undefined] } },
              { customerPhone: { $in: phonePatterns } }
            ]
          });
        }
      }

      filter.$or = orConditions;
    } else if (customerPhone) {
      const phonePatterns = getPhoneVariants(customerPhone);
      if (phonePatterns.length > 0) {
        filter.customerPhone = { $in: phonePatterns };
      }
    }

    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }

    const limit = Math.min(Number(req.query.limit) || 0, 1000);
    const sales = await Sale.find(filter).sort({ createdAt: -1 }).limit(limit);
    res.json(sales);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single sale
exports.getSaleById = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id);
    if (!sale) return res.status(404).json({ message: 'Sale order not found' });
    res.json(sale);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create Sale (POS Checkout)
exports.createSale = async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      customerId,
      items,
      subTotal,
      taxAmount,
      tax,
      discountAmount,
      discountTotal,
      totalAmount,
      grandTotal,
      paymentMode,
      paymentMethod,
      salesPersonId,
      campaignId,
      promotionId,
      couponCode,
    } = req.body;

    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;
    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;

    const calcSubTotal = subTotal || 0;
    const calcTax = taxAmount || tax || 0;
    const calcDiscount = discountAmount || discountTotal || 0;
    const calcGrandTotal = grandTotal || totalAmount || calcSubTotal + calcTax - calcDiscount;
    const payMode = paymentMode || paymentMethod || 'UPI';

    const validCustId = customerId && mongoose.isValidObjectId(customerId)
      ? new mongoose.Types.ObjectId(customerId)
      : (customerId || null);

    const normalizedPhone = customerPhone ? formatIndianPhone(customerPhone) : '';

    // 1. Create Sale Document
    const sale = new Sale({
      orderNumber,
      billNumber: orderNumber,
      customerId: validCustId,
      customer: validCustId,
      customerName: customerName || 'Walk-in Customer',
      customerPhone: normalizedPhone,
      items: items.map((it) => ({
        productId: it.productId || it.product,
        product: it.productId || it.product,
        productName: it.name || it.productName,
        name: it.name || it.productName,
        quantity: it.quantity,
        price: it.price || it.sellingPrice,
        discount: it.discount || 0,
        subtotal: (it.price || it.sellingPrice || 0) * it.quantity - (it.discount || 0),
      })),
      subTotal: calcSubTotal,
      tax: calcTax,
      taxAmount: calcTax,
      discountTotal: calcDiscount,
      discountAmount: calcDiscount,
      grandTotal: calcGrandTotal,
      totalAmount: calcGrandTotal,
      paymentMethod: payMode,
      paymentMode: payMode,
      paymentStatus: 'Completed',
      salesPersonId: salesPersonId || 'Staff',
      createdBy: 'Staff',
      campaignId: campaignId || null,
      promotionId: promotionId || '',
      couponCode: couponCode || '',
    });

    const savedSale = await sale.save();

    // 2. Decrement stock for each item & add inventory logs
    for (const item of items) {
      const pId = item.productId || item.product;
      if (pId) {
        const product = await Product.findById(pId);
        if (product) {
          const prevStock = product.currentStock !== undefined ? product.currentStock : (product.stockQuantity || 0);
          const newStock = Math.max(0, prevStock - item.quantity);
          product.currentStock = newStock;
          product.stockQuantity = newStock;
          await product.save();

          await InventoryLog.create({
            productId: product._id,
            product: product._id,
            productName: product.title || product.name,
            sku: product.sku,
            type: 'STOCK_OUT', // legacy
            movementType: 'SALE',
            referenceType: 'Sale',
            referenceId: savedSale._id,
            quantity: -item.quantity,
            previousStock: prevStock,
            previousQuantity: prevStock,
            newStock,
            reason: `Customer Sale ${orderNumber}`,
            performedBy: 'Staff',
          });

          const threshold = product.minStockAlertThreshold !== undefined ? product.minStockAlertThreshold : product.lowStockThreshold;
          if (newStock <= threshold) {
            await Notification.create({
              type: 'LOW_STOCK',
              title: `Low Stock Alert: ${product.title || product.name}`,
              message: `Stock for '${product.title || product.name}' fell to ${newStock} units (Threshold: ${threshold}).`,
              severity: 'high',
              relatedEntityId: product._id,
            });
          }
        }
      }
    }

    // 3. Update Customer records if customer profile exists
    if (customerId) {
      const cust = await Customer.findById(customerId);
      if (cust) {
        cust.totalSpent = (cust.totalSpent || 0) + calcGrandTotal;
        cust.totalOrders = (cust.totalOrders || 0) + 1;
        cust.loyaltyPoints = (cust.loyaltyPoints || 0) + Math.floor(calcGrandTotal / 100);
        cust.lastPurchaseDate = new Date();
        
        if (cust.totalSpent > 100000) cust.membership = 'Platinum';
        else if (cust.totalSpent > 50000) cust.membership = 'Gold';
        else if (cust.totalSpent > 10000) cust.membership = 'Silver';

        await cust.save();
      }
    }

    // 4. Generate Invoice Document
    await Invoice.create({
      invoiceNumber,
      saleId: savedSale._id,
      customerId: validCustId,
      customerDetails: {
        name: customerName || 'Walk-in Customer',
        phone: normalizedPhone,
      },
      items: items.map((i) => ({
        name: i.name || i.productName,
        qty: i.quantity,
        rate: i.price || i.sellingPrice,
        amount: (i.price || i.sellingPrice || 0) * i.quantity,
      })),
      subTotal: calcSubTotal,
      taxAmount: calcTax,
      totalAmount: calcGrandTotal,
      status: 'Paid',
    });

    // 5. Update Campaign / Festival attribution
    const totalUnits = items.reduce((sum, it) => sum + (it.quantity || 0), 0);
    if (campaignId || couponCode) {
      if (campaignId) {
        await Campaign.findByIdAndUpdate(campaignId, {
          $inc: {
            actualRevenue: calcGrandTotal,
            totalOrders: 1,
            totalUnitsSold: totalUnits,
          }
        }).catch(() => {});

        await Festival.findByIdAndUpdate(campaignId, {
          $inc: {
            actualRevenue: calcGrandTotal,
            totalOrders: 1,
            totalUnitsSold: totalUnits,
          }
        }).catch(() => {});
      } else if (couponCode) {
        await Campaign.findOneAndUpdate(
          { 'offers.couponCode': new RegExp(`^${couponCode}$`, 'i') },
          {
            $inc: {
              actualRevenue: calcGrandTotal,
              totalOrders: 1,
              totalUnitsSold: totalUnits,
            }
          }
        ).catch(() => {});

        await Festival.findOneAndUpdate(
          {
            $or: [
              { 'offers.couponCode': new RegExp(`^${couponCode}$`, 'i') },
              { couponCode: new RegExp(`^${couponCode}$`, 'i') }
            ]
          },
          {
            $inc: {
              actualRevenue: calcGrandTotal,
              totalOrders: 1,
              totalUnitsSold: totalUnits,
            }
          }
        ).catch(() => {});
      }
    }

    res.status(201).json(savedSale);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};