const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const Settings = require('../models/Settings');
const PasswordReset = require('../models/PasswordReset');
const jwt = require('jsonwebtoken');
const { readImageDataUrl, saveImage, uniqueFilename, unlinkStoredFile } = require('../utils/imageStore');
const { sendPasswordResetOtpEmail } = require('../utils/emailService');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_REGEX = /^\d{6}$/;
const OTP_EXPIRY_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const GENERIC_FORGOT_MESSAGE =
  'If an account exists with this email address, a verification code has been sent.';

const hashOtp = (otp) => {
  const secret = process.env.JWT_SECRET || 'retailmind_super_secret_jwt_key_2026';
  return crypto.createHmac('sha256', secret).update(String(otp)).digest('hex');
};

const timingSafeHashMatch = (hashA, hashB) => {
  if (!hashA || !hashB || hashA.length !== hashB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(hashA, 'hex'), Buffer.from(hashB, 'hex'));
};

const validatePasswordStrength = (password) => {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one special character.';
  }
  return null;
};

const generateToken = (user) => {
  const role = User.normalizeRole(user.role);
  return jwt.sign(
    {
      id: user._id,
      role,
      storeId: user.storeId || null,
      tokenVersion: user.tokenVersion || 0,
    },
    process.env.JWT_SECRET || 'retailmind_super_secret_jwt_key_2026',
    { expiresIn: '30d' }
  );
};

const AVATAR_DIR = path.join(__dirname, '..', 'uploads', 'avatars');
const AVATAR_URL_PREFIX = '/uploads/avatars/';

const toPublicUser = (user) => {
  const role = User.normalizeRole(user.role);
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role,
    storeId: user.storeId || null,
    supplierId: user.supplierId || null,
    permissions:
      role === 'staff'
        ? Array.isArray(user.permissions) && user.permissions.length > 0
          ? user.permissions
          : User.DEFAULT_STAFF_PERMISSIONS
        : [],
    isActive: user.isActive !== false,
    shopName: user.shopName,
    phone: user.phone,
    currency: user.currency,
    avatarUrl: user.avatarUrl || '',
  };
};

// @desc Upload or replace the logged-in user's profile photo
exports.uploadProfilePhoto = async (req, res) => {
  try {
    if (!req.user || !mongoose.isValidObjectId(req.user._id)) {
      return res.status(400).json({ message: 'A signed-in account is required to set a profile photo.' });
    }

    const image = readImageDataUrl(req.body.image);
    if (!image.ok) return res.status(image.status).json({ message: image.message });

    const filename = uniqueFilename(req.user._id, image.extension);
    await saveImage(AVATAR_DIR, filename, image.buffer);

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { avatarUrl: `${AVATAR_URL_PREFIX}${filename}` },
      { new: true }
    ).select('-password');

    if (!updated) {
      await unlinkStoredFile(AVATAR_DIR, AVATAR_URL_PREFIX, AVATAR_URL_PREFIX + filename);
      return res.status(404).json({ message: 'User profile not found.' });
    }

    await unlinkStoredFile(AVATAR_DIR, AVATAR_URL_PREFIX, req.user.avatarUrl);

    res.json(toPublicUser(updated));
  } catch (error) {
    console.error('Profile photo upload error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

// @desc Remove the logged-in user's profile photo
exports.removeProfilePhoto = async (req, res) => {
  try {
    if (!req.user || !mongoose.isValidObjectId(req.user._id)) {
      return res.status(400).json({ message: 'A signed-in account is required to change a profile photo.' });
    }

    const updated = await User.findByIdAndUpdate(req.user._id, { avatarUrl: '' }, { new: true }).select('-password');
    if (!updated) return res.status(404).json({ message: 'User profile not found.' });

    await unlinkStoredFile(AVATAR_DIR, AVATAR_URL_PREFIX, req.user.avatarUrl);

    res.json(toPublicUser(updated));
  } catch (error) {
    console.error('Profile photo removal error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

// @desc Register New Store (creates Store + Admin account)
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password, shopName, phone } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide full name, email, and password.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'User with this email already exists. Please log in.' });
    }

    const resolvedShopName = shopName && String(shopName).trim() ? String(shopName).trim() : 'RetailMind Store';

    // Create a store settings record for the newly registered store
    const store = await Settings.create({
      shopName: resolvedShopName,
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : '',
    });

    // Always force 'admin' role on public store registration — never trust req.body.role
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: 'admin',
      storeId: store._id,
      supplierId: null,
      permissions: [],
      isActive: true,
      shopName: resolvedShopName,
      phone: phone ? String(phone).trim() : '',
    });

    res.status(201).json({
      ...toPublicUser(user),
      token: generateToken(user),
    });
  } catch (error) {
    console.error('Register Error:', error);
    const msg = error.message && error.message.includes('buffering timed out')
      ? 'Database connection timed out. Please check your MongoDB network connection.'
      : error.message || 'Error creating account.';
    res.status(500).json({ message: msg });
  }
};

// @desc Login User (Admin, Staff, or Supplier)
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Please enter both email and password.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact your store administrator.' });
    }

    res.json({
      ...toPublicUser(user),
      token: generateToken(user),
    });
  } catch (error) {
    console.error('Login Error:', error);
    const msg = error.message && error.message.includes('buffering timed out')
      ? 'Database connection timed out. Please check your MongoDB network connection.'
      : error.message || 'Error logging in.';
    res.status(500).json({ message: msg });
  }
};

const issueAndSendResetOtp = async (user, { isResend = false } = {}) => {
  const now = new Date();
  let nextResendCount = 0;

  if (isResend) {
    const latestRecord = await PasswordReset.findOne({
      userId: user._id,
      usedAt: null,
      invalidatedAt: null,
    }).sort({ createdAt: -1 });

    if (latestRecord && latestRecord.lastSentAt) {
      const elapsedMs = now.getTime() - latestRecord.lastSentAt.getTime();
      if (elapsedMs < RESEND_COOLDOWN_MS) {
        const retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsedMs) / 1000);
        return { cooldownRemaining: retryAfterSeconds };
      }
      nextResendCount = (latestRecord.resendCount || 0) + 1;
    }
  }

  // Invalidate any previous active reset OTPs for this user
  await PasswordReset.updateMany(
    { userId: user._id, usedAt: null, invalidatedAt: null },
    { $set: { invalidatedAt: now } }
  );

  // Generate cryptographically secure 6-digit numeric OTP
  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = hashOtp(otp);

  const resetRecord = await PasswordReset.create({
    userId: user._id,
    email: user.email,
    otpHash,
    expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
    attempts: 0,
    maxAttempts: MAX_OTP_ATTEMPTS,
    resendCount: nextResendCount,
    lastSentAt: now,
  });

  try {
    await sendPasswordResetOtpEmail({ to: user.email, otp });
  } catch (emailErr) {
    await PasswordReset.deleteOne({ _id: resetRecord._id });
    throw emailErr;
  }

  return { sent: true };
};

const verifyOtpForEmail = async (normalizedEmail, otp) => {
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    return { ok: false, status: 400, message: 'Invalid or expired verification code.' };
  }

  const record = await PasswordReset.findOne({
    userId: user._id,
    usedAt: null,
    invalidatedAt: null,
  }).sort({ createdAt: -1 });

  if (!record) {
    return { ok: false, status: 400, message: 'Invalid or expired verification code.' };
  }

  if (record.expiresAt <= new Date()) {
    return {
      ok: false,
      status: 400,
      message: 'Your verification code has expired. Please request a new code.',
    };
  }

  if (record.attempts >= record.maxAttempts) {
    return {
      ok: false,
      status: 400,
      message: 'Maximum verification attempts exceeded. Please request a new code.',
    };
  }

  const submittedHash = hashOtp(otp);
  if (!timingSafeHashMatch(submittedHash, record.otpHash)) {
    record.attempts += 1;
    await record.save();

    if (record.attempts >= record.maxAttempts) {
      return {
        ok: false,
        status: 400,
        message: 'Maximum verification attempts exceeded. Please request a new code.',
      };
    }

    return { ok: false, status: 400, message: 'Invalid or expired verification code.' };
  }

  return { ok: true, user, record };
};

// @desc Forgot Password Request — sends 6-digit OTP to registered email
exports.forgotPassword = async (req, res) => {
  try {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const normalizedEmail = rawEmail.toLowerCase().trim();

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(200).json({
        success: true,
        message: GENERIC_FORGOT_MESSAGE,
      });
    }

    await issueAndSendResetOtp(user, { isResend: false });

    return res.status(200).json({
      success: true,
      message: GENERIC_FORGOT_MESSAGE,
    });
  } catch (error) {
    console.error('Forgot Password Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to send verification code right now. Please try again later.',
    });
  }
};

// @desc Resend Password Reset OTP (enforces 60-second cooldown)
exports.resendResetOtp = async (req, res) => {
  try {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const normalizedEmail = rawEmail.toLowerCase().trim();

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(200).json({
        success: true,
        message: GENERIC_FORGOT_MESSAGE,
      });
    }

    const result = await issueAndSendResetOtp(user, { isResend: true });
    if (result.cooldownRemaining) {
      return res.status(429).json({
        success: false,
        message: `Please wait ${result.cooldownRemaining} seconds before requesting a new code.`,
        retryAfterSeconds: result.cooldownRemaining,
      });
    }

    return res.status(200).json({
      success: true,
      message: GENERIC_FORGOT_MESSAGE,
    });
  } catch (error) {
    console.error('Resend OTP Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to send verification code right now. Please try again later.',
    });
  }
};

// @desc Verify Password Reset OTP
exports.verifyResetOtp = async (req, res) => {
  try {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const rawOtp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    const normalizedEmail = rawEmail.toLowerCase().trim();

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    if (!OTP_REGEX.test(rawOtp)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 6-digit verification code.',
      });
    }

    const verification = await verifyOtpForEmail(normalizedEmail, rawOtp);
    if (!verification.ok) {
      return res.status(verification.status).json({
        success: false,
        message: verification.message,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Verification code verified.',
    });
  } catch (error) {
    console.error('Verify OTP Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to verify code right now. Please try again.',
    });
  }
};

// @desc Reset Password with verified 6-digit OTP
exports.resetPassword = async (req, res) => {
  try {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const rawOtp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    const { newPassword, confirmPassword } = req.body || {};
    const normalizedEmail = rawEmail.toLowerCase().trim();

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    if (!OTP_REGEX.test(rawOtp)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 6-digit verification code.',
      });
    }

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError,
      });
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      });
    }

    const verification = await verifyOtpForEmail(normalizedEmail, rawOtp);
    if (!verification.ok) {
      return res.status(verification.status).json({
        success: false,
        message: verification.message,
      });
    }

    const { user, record } = verification;
    const now = new Date();

    user.password = newPassword;
    user.resetToken = null;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    record.usedAt = now;
    await record.save();

    await PasswordReset.updateMany(
      { userId: user._id, _id: { $ne: record._id }, usedAt: null, invalidatedAt: null },
      { $set: { invalidatedAt: now } }
    );

    return res.status(200).json({
      success: true,
      message: 'Password reset successfully.',
    });
  } catch (error) {
    console.error('Reset Password Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to reset password right now. Please try again.',
    });
  }
};

// @desc Get current logged-in user profile from token
exports.getMe = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(404).json({ message: 'User profile not found' });
    }
    res.json(toPublicUser(req.user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};