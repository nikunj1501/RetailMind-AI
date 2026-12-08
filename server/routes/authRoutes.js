const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const {
  registerUser,
  loginUser,
  forgotPassword,
  resendResetOtp,
  verifyResetOtp,
  resetPassword,
  getMe,
  uploadProfilePhoto,
  removeProfilePhoto,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const passwordResetRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many password reset requests. Please try again later.',
  },
});

const otpVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many verification attempts. Please try again later.',
  },
});

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/forgot-password', passwordResetRequestLimiter, forgotPassword);
router.post('/resend-reset-otp', passwordResetRequestLimiter, resendResetOtp);
router.post('/verify-reset-otp', otpVerificationLimiter, verifyResetOtp);
router.post('/reset-password', otpVerificationLimiter, resetPassword);
router.get('/me', protect, getMe);
router.post('/profile-photo', protect, uploadProfilePhoto);
router.delete('/profile-photo', protect, removeProfilePhoto);

module.exports = router;
