const Settings = require('../models/Settings');
const User = require('../models/User');

exports.getSettings = async (req, res) => {
  try {
    let settings = req.user?.storeId
      ? await Settings.findById(req.user.storeId)
      : await Settings.findOne();
    if (!settings) {
      settings = await Settings.findOne();
    }
    if (!settings) {
      settings = await Settings.create({
        shopName: req.user?.shopName || 'RetailMind Flagship Store',
      });
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const allowedFields = [
      'shopName',
      'tagline',
      'gstNumber',
      'email',
      'phone',
      'address',
      'currency',
      'taxRateDefault',
      'theme',
      'lowStockThresholdGlobal',
      'aiSettings',
    ];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    let settings = req.user?.storeId
      ? await Settings.findById(req.user.storeId)
      : await Settings.findOne();
    if (!settings) {
      settings = new Settings(updates);
    } else {
      Object.assign(settings, updates);
    }
    const saved = await settings.save();
    res.json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body || {};
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: 'Both current password and new password are required.' });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters long.' });
    }
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'Authentication required to change password.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User account not found.' });
    }

    const isMatch = await user.matchPassword(oldPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
