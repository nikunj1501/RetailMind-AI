const crypto = require('crypto');
const User = require('../models/User');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_STAFF_MODULES = User.DEFAULT_STAFF_PERMISSIONS;

const sanitizePermissions = (permissions) => {
  if (!Array.isArray(permissions) || permissions.length === 0) {
    return ALLOWED_STAFF_MODULES;
  }
  const filtered = permissions.filter((p) => ALLOWED_STAFF_MODULES.includes(p));
  return filtered.length > 0 ? [...new Set(filtered)] : ['dashboard'];
};

const toPublicEmployee = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  role: User.normalizeRole(user.role),
  storeId: user.storeId || null,
  shopName: user.shopName,
  permissions:
    Array.isArray(user.permissions) && user.permissions.length > 0
      ? user.permissions
      : ALLOWED_STAFF_MODULES,
  isActive: user.isActive !== false,
  avatarUrl: user.avatarUrl || '',
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const generateTempPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
  let pwd = '';
  for (let i = 0; i < 10; i += 1) {
    pwd += chars[crypto.randomInt(0, chars.length)];
  }
  return pwd;
};

// @desc Get all staff accounts for the admin's store
exports.getEmployees = async (req, res) => {
  try {
    const filter = { role: { $in: ['staff', 'Staff'] } };
    if (req.user.storeId) {
      filter.$or = [{ storeId: req.user.storeId }, { storeId: null }];
    }

    const employees = await User.find(filter)
      .select('-password -passwordHash -resetToken')
      .sort({ createdAt: -1 });

    res.json(employees.map(toPublicEmployee));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Create a new staff account (Admin only)
exports.createEmployee = async (req, res) => {
  try {
    const { name, email, phone, password, permissions, generatePassword } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Employee full name is required.' });
    }
    if (!email || !EMAIL_REGEX.test(String(email).toLowerCase().trim())) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ message: 'An account with this email already exists.' });
    }

    const rawPassword =
      generatePassword || !password || !String(password).trim()
        ? generateTempPassword()
        : String(password);

    if (rawPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const staffUser = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : '',
      password: rawPassword,
      role: 'staff',
      storeId: req.user.storeId || null,
      supplierId: null,
      shopName: req.user.shopName || 'RetailMind Store',
      permissions: sanitizePermissions(permissions),
      isActive: true,
    });

    res.status(201).json({
      employee: toPublicEmployee(staffUser),
      credentials: {
        email: normalizedEmail,
        temporaryPassword: rawPassword,
        role: 'staff',
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Update staff permissions, details, or active status (Admin only)
exports.updateEmployee = async (req, res) => {
  try {
    const { name, phone, permissions, isActive, password } = req.body || {};
    const employee = await User.findById(req.params.id);

    if (!employee || User.normalizeRole(employee.role) !== 'staff') {
      return res.status(404).json({ message: 'Staff account not found.' });
    }

    if (
      req.user.storeId &&
      employee.storeId &&
      employee.storeId.toString() !== req.user.storeId.toString()
    ) {
      return res.status(403).json({ message: 'Access denied: staff belongs to another store.' });
    }

    if (name !== undefined && String(name).trim()) {
      employee.name = String(name).trim();
    }
    if (phone !== undefined) {
      employee.phone = String(phone).trim();
    }
    if (permissions !== undefined) {
      employee.permissions = sanitizePermissions(permissions);
    }
    if (typeof isActive === 'boolean') {
      employee.isActive = isActive;
    }
    if (password && String(password).trim()) {
      if (String(password).length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
      }
      employee.password = String(password);
      employee.tokenVersion = (employee.tokenVersion || 0) + 1;
    }

    // Never allow role escalation
    employee.role = 'staff';
    await employee.save();

    res.json(toPublicEmployee(employee));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Delete a staff account (Admin only)
exports.deleteEmployee = async (req, res) => {
  try {
    const employee = await User.findById(req.params.id);
    if (!employee || User.normalizeRole(employee.role) !== 'staff') {
      return res.status(404).json({ message: 'Staff account not found.' });
    }

    if (
      req.user.storeId &&
      employee.storeId &&
      employee.storeId.toString() !== req.user.storeId.toString()
    ) {
      return res.status(403).json({ message: 'Access denied: staff belongs to another store.' });
    }

    await User.deleteOne({ _id: employee._id });
    res.json({ message: 'Staff account removed successfully.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
