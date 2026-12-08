const crypto = require('crypto');
const Supplier = require('../models/Supplier');
const User = require('../models/User');
const Product = require('../models/Product');
const PurchaseOrder = require('../models/PurchaseOrder');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const generateTempPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
  let pwd = '';
  for (let i = 0; i < 10; i += 1) {
    pwd += chars[crypto.randomInt(0, chars.length)];
  }
  return pwd;
};

// @desc Get all suppliers with enriched metrics (suppliers only see their own record)
exports.getSuppliers = async (req, res) => {
  try {
    const query = {};
    if (req.user?.role === 'supplier') {
      if (!req.user.supplierId) return res.json([]);
      query._id = req.user.supplierId;
    }

    const suppliers = await Supplier.find(query).sort({ createdAt: -1 }).lean();
    
    // Enrich with active PO counts and supplied products count
    const enriched = await Promise.all(
      suppliers.map(async (s) => {
        const [openPOs, totalPOs, productsCount] = await Promise.all([
          PurchaseOrder.countDocuments({ 
            supplierId: s._id, 
            status: { $in: ['Draft', 'Ordered', 'Acknowledged', 'Dispatched', 'In Transit'] } 
          }),
          PurchaseOrder.countDocuments({ supplierId: s._id }),
          Product.countDocuments({ primarySupplierId: s._id }),
        ]);

        return {
          ...s,
          openPOs,
          totalPOs,
          productsCount,
        };
      })
    );

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Get single supplier details with linked products & PO history
exports.getSupplierDetail = async (req, res) => {
  try {
    if (
      req.user?.role === 'supplier' &&
      (!req.user.supplierId || req.user.supplierId.toString() !== req.params.id)
    ) {
      return res.status(403).json({ message: 'Access denied: you can only view your own supplier profile.' });
    }

    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) return res.status(404).json({ message: 'Supplier not found' });

    const [products, purchaseOrders] = await Promise.all([
      Product.find({ primarySupplierId: supplier._id }),
      PurchaseOrder.find({ supplierId: supplier._id }).sort({ createdAt: -1 }).limit(20),
    ]);

    res.json({
      supplier,
      products,
      purchaseOrders,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Create a new supplier
exports.createSupplier = async (req, res) => {
  try {
    const body = req.body;
    const companyName = body.companyName || body.name || 'New Supplier';
    const gstin = body.gstin || body.taxId || '';

    const supplier = new Supplier({
      ...body,
      companyName,
      name: companyName,
      gstin,
      taxId: gstin,
      leadTimeDays: Number(body.leadTimeDays || 3),
      rating: Number(body.rating || 4.8),
      onTimeDeliveryRate: Number(body.onTimeDeliveryRate || 96),
      fulfillmentRate: Number(body.fulfillmentRate || 98),
      paymentTerms: body.paymentTerms || 'Net 30',
    });
    const saved = await supplier.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Update an existing supplier
exports.updateSupplier = async (req, res) => {
  try {
    const body = req.body;
    if (body.companyName || body.name) {
      body.companyName = body.companyName || body.name;
      body.name = body.companyName;
    }
    if (body.gstin || body.taxId) {
      body.gstin = body.gstin || body.taxId;
      body.taxId = body.gstin;
    }
    const updated = await Supplier.findByIdAndUpdate(req.params.id, body, { new: true });
    if (!updated) return res.status(404).json({ message: 'Supplier not found' });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Delete a supplier
exports.deleteSupplier = async (req, res) => {
  try {
    const deleted = await Supplier.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Supplier not found' });
    res.json({ message: 'Supplier deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Create or Link a Supplier Portal Login Account (Admin only)
exports.createSupplierPortalAccount = async (req, res) => {
  try {
    const { supplierId, email, password, name, generatePassword } = req.body || {};
    const supplier = await Supplier.findById(supplierId || req.params.id);
    if (!supplier) return res.status(404).json({ message: 'Supplier profile not found' });

    const compName = supplier.companyName || supplier.name || 'supplier';
    const normalizedEmail = (
      email ||
      supplier.email ||
      `portal@${compName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`
    )
      .trim()
      .toLowerCase();

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address for the supplier account.' });
    }

    const rawPassword =
      generatePassword || !password || !String(password).trim()
        ? generateTempPassword()
        : String(password);

    if (rawPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    let user = await User.findOne({ email: normalizedEmail });
    if (user) {
      const existingRole = User.normalizeRole(user.role);
      const linkedToSameSupplier =
        existingRole === 'supplier' &&
        user.supplierId &&
        user.supplierId.toString() === supplier._id.toString();

      if (!linkedToSameSupplier) {
        return res.status(400).json({
          message: 'An account with this email already exists. Please use a different email.',
        });
      }

      user.name = (name && String(name).trim()) || user.name;
      user.role = 'supplier';
      user.supplierId = supplier._id;
      user.storeId = req.user?.storeId || user.storeId || null;
      user.shopName = req.user?.shopName || user.shopName || compName;
      user.password = rawPassword;
      user.isActive = true;
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      await user.save();
    } else {
      user = await User.create({
        name: (name && String(name).trim()) || supplier.contactPerson || compName,
        email: normalizedEmail,
        password: rawPassword,
        role: 'supplier',
        storeId: req.user?.storeId || null,
        supplierId: supplier._id,
        shopName: req.user?.shopName || compName,
        phone: supplier.phone || '',
        isActive: true,
      });
    }

    supplier.userId = user._id;
    if (!supplier.email) {
      supplier.email = normalizedEmail;
    }
    await supplier.save();

    res.json({
      message: 'Supplier Portal credentials activated successfully!',
      credentials: {
        email: normalizedEmail,
        temporaryPassword: rawPassword,
        role: 'supplier',
        supplierId: supplier._id,
        supplierName: supplier.companyName || supplier.name,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
