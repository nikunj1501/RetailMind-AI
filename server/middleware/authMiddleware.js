const jwt = require('jsonwebtoken');
const User = require('../models/User');

const normalizeRole = (role) => {
  if (!role || typeof role !== 'string') return '';
  const lower = role.trim().toLowerCase();
  return User.VALID_ROLES.includes(lower) ? lower : '';
};

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized, no session token provided' });
  }

  try {
    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no session token provided' });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'retailmind_super_secret_jwt_key_2026'
    );

    if (!decoded || !decoded.id) {
      return res.status(401).json({ message: 'Not authorized, invalid token payload' });
    }

    const user = await User.findById(decoded.id).select('-password -passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'User not found or token invalid' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ message: 'Account is deactivated. Please contact your store administrator.' });
    }

    if (
      decoded.tokenVersion !== undefined &&
      user.tokenVersion !== undefined &&
      decoded.tokenVersion !== user.tokenVersion
    ) {
      return res.status(401).json({ message: 'Session expired. Please log in again.' });
    }

    const normalizedRole = normalizeRole(user.role);
    if (!normalizedRole) {
      return res.status(403).json({ message: 'Account has an invalid role configuration.' });
    }

    user.role = normalizedRole;
    req.user = user;
    next();
  } catch (error) {
    console.error('Auth protect error:', error.message);
    return res.status(401).json({ message: 'Not authorized, token validation failed' });
  }
};

const authorizeRoles = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.map((r) => String(r).trim().toLowerCase());
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    const userRole = normalizeRole(req.user.role);
    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        message: 'Access denied. You do not have permission to perform this action.',
      });
    }
    next();
  };
};

const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    const userRole = normalizeRole(req.user.role);
    if (userRole === 'admin') {
      return next();
    }
    if (userRole === 'staff') {
      const perms =
        Array.isArray(req.user.permissions) && req.user.permissions.length > 0
          ? req.user.permissions
          : User.DEFAULT_STAFF_PERMISSIONS;
      if (perms.includes(permission)) {
        return next();
      }
    }
    return res.status(403).json({
      message: `Access denied. Missing required module permission: ${permission}.`,
    });
  };
};

module.exports = { protect, authorizeRoles, requirePermission };
