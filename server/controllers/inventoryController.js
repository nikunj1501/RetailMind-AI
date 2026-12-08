const InventoryLog = require('../models/InventoryLog');
const Product = require('../models/Product');

// Get all inventory logs
exports.getInventoryLogs = async (req, res) => {
  try {
    const logs = await InventoryLog.find().sort({ createdAt: -1 }).populate('productId');
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add stock movement log and update product stock
exports.addInventoryLog = async (req, res) => {
  try {
    const { productId, type, quantity, reason, performedBy } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const currentQty = product.currentStock !== undefined ? product.currentStock : (product.stockQuantity || 0);
    let newQty = currentQty;
    const qtyNum = Number(quantity);

    if (type === 'STOCK_IN' || type === 'Stock In') {
      newQty = currentQty + qtyNum;
    } else if (type === 'STOCK_OUT' || type === 'Stock Out') {
      newQty = Math.max(0, currentQty - qtyNum);
    } else if (type === 'ADJUSTMENT' || type === 'Adjustment') {
      newQty = qtyNum;
    }

    product.currentStock = newQty;
    product.stockQuantity = newQty;
    await product.save();

    const log = new InventoryLog({
      productId: product._id,
      product: product._id,
      productName: product.title || product.name,
      sku: product.sku,
      type,
      quantity: qtyNum,
      previousStock: currentQty,
      newStock: newQty,
      reason: reason || 'Manual Stock Update',
      performedBy: performedBy || 'Admin',
      updatedBy: performedBy || 'Admin',
    });

    const savedLog = await log.save();
    res.status(201).json(savedLog);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
