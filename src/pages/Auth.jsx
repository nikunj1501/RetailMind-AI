import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { loginUserApi, registerUserApi, forgotPasswordApi, resendResetOtpApi, resetPasswordApi } from '../api';
import { Lock, Mail, Store, User, Phone, Eye, EyeOff, ArrowRight, ArrowLeft, AlertCircle, CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { cn } from '../utils/utils';
import { authStaggerVariant, authItemVariant } from '../utils/motion';
import { formatIndianPhone, formatPhoneInput } from '../utils/phoneUtils';


const fieldLabel = "text-[11px] font-semibold text-zinc-500 uppercase tracking-[0.14em]";
const fieldInput = cn(
  "w-full bg-white/[0.03] border border-white/10 rounded-xl text-sm text-white",
  "placeholder-zinc-600 transition-all",
  "hover:border-white/20 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/25"
);

// Slides the field set in from the direction of the mode switch.
const modeFieldsVariants = {
  initial: { opacity: 0, x: 26 },
  animate: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.34,
      ease: [0.22, 1, 0.36, 1],
      staggerChildren: 0.055,
      delayChildren: 0.04,
    },
  },
  exit: {
    opacity: 0,
    x: -26,
    transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
  },
};

const OTP_LENGTH = 6;
const OTP_EXPIRY_SECONDS = 10 * 60;
const RESEND_COOLDOWN_SECONDS = 60;

const validatePasswordClient = (pwd) => {
  if (!pwd || pwd.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Z]/.test(pwd)) return 'Password must include at least one uppercase letter.';
  if (!/[a-z]/.test(pwd)) return 'Password must include at least one lowercase letter.';
  if (!/[0-9]/.test(pwd)) return 'Password must include at least one number.';
  if (!/[^A-Za-z0-9]/.test(pwd)) return 'Password must include at least one special character.';
  return '';
};

const formatCountdown = (totalSeconds) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function Auth({ onLoginSuccess, onBackToLanding, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'forgot' | 'reset' | 'reset-success'
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [shopName, setShopName] = useState('RetailMind Superstore');
  const [otpDigits, setOtpDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(OTP_EXPIRY_SECONDS);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpRefs = useRef([]);

  // Messages
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (mode !== 'reset') return undefined;
    const timer = setInterval(() => {
      setOtpSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [mode]);

  const resetOtpFlowState = () => {
    setOtpDigits(Array(OTP_LENGTH).fill(''));
    setNewPassword('');
    setConfirmPassword('');
    setOtpSecondsLeft(OTP_EXPIRY_SECONDS);
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setError('');
    setMessage('');
    if (newMode === 'login') {
      setPassword('');
    }
  };

  const handleOtpChange = (index, rawVal) => {
    const digit = rawVal.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (otpDigits[index]) {
        const next = [...otpDigits];
        next[index] = '';
        setOtpDigits(next);
      } else if (index > 0) {
        const next = [...otpDigits];
        next[index - 1] = '';
        setOtpDigits(next);
        otpRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill('');
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    otpRefs.current[focusIdx]?.focus();
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setError('');
    setMessage('');
    setResending(true);
    try {
      const res = await resendResetOtpApi({ email: email.trim() });
      resetOtpFlowState();
      setMessage(res.message || 'If an account exists with this email address, a verification code has been sent.');
      otpRefs.current[0]?.focus();
    } catch (err) {
      setError(err.message || 'Unable to resend verification code.');
    } finally {
      setResending(false);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await loginUserApi({ email: email.trim(), password });
        if (res.token) {
          localStorage.setItem('retailmind_token', res.token);
          localStorage.setItem('retailmind_user', JSON.stringify(res));
        }
        onLoginSuccess(res);
      } else if (mode === 'register') {
        if (!name.trim() || !email.trim() || !password) {
          setError('Please fill in all required fields (Name, Email, Password).');
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters long.');
          setLoading(false);
          return;
        }

        await registerUserApi({
          name: name.trim(),
          email: email.trim(),
          password,
          shopName: shopName.trim() || 'RetailMind Store',
          phone: formatIndianPhone(phone),
        });
        setMessage('Store & Admin account created successfully! Please log in with your credentials.');
        setMode('login');
        setEmail(email.trim());
        setPassword('');
      } else if (mode === 'forgot') {
        const trimmedEmail = email.trim();
        if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
          setError('Please enter a valid email address.');
          setLoading(false);
          return;
        }
        const res = await forgotPasswordApi({ email: trimmedEmail });
        resetOtpFlowState();
        setMessage(
          res.message ||
            'If an account exists with this email address, a verification code has been sent.'
        );
        setMode('reset');
      } else if (mode === 'reset') {
        const otp = otpDigits.join('');
        if (otpSecondsLeft <= 0) {
          setError('Your verification code has expired. Please request a new code.');
          setLoading(false);
          return;
        }
        if (!/^\d{6}$/.test(otp)) {
          setError('Please enter the 6-digit verification code sent to your email.');
          setLoading(false);
          return;
        }
        const pwdError = validatePasswordClient(newPassword);
        if (pwdError) {
          setError(pwdError);
          setLoading(false);
          return;
        }
        if (newPassword !== confirmPassword) {
          setError('Passwords do not match.');
          setLoading(false);
          return;
        }
        await resetPasswordApi({
          email: email.trim(),
          otp,
          newPassword,
          confirmPassword,
        });
        setOtpDigits(Array(OTP_LENGTH).fill(''));
        setNewPassword('');
        setConfirmPassword('');
        setMode('reset-success');
      }
    } catch (err) {
      setError(err.message || 'Authentication error. Please check your details.');
    } finally {
      setLoading(false);
    }
  };



  return (
    <div className="min-h-screen w-full bg-[#050508] text-foreground relative flex flex-col lg:flex-row select-none overflow-x-hidden overflow-y-auto overflow-touch">

      {/* Back to Landing — pinned to the page corner so it never scrolls away */}
      {onBackToLanding && (
        <motion.button
          type="button"
          onClick={onBackToLanding}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="group fixed top-4 left-4 sm:top-6 sm:left-7 z-20 inline-flex items-center gap-2 pl-2.5 pr-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-[11px] font-semibold tracking-wide text-zinc-400 hover:text-white hover:bg-white/[0.08] hover:border-white/25 transition-colors cursor-pointer backdrop-blur-sm"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white group-hover:-translate-x-0.5 transition-all" />
          <span>RetailMind Front Page</span>
        </motion.button>
      )}

      {/* ─────────────────  LEFT: FORM COLUMN  ───────────────── */}
      <div className="relative z-10 w-full lg:w-[52%] xl:w-[46%] shrink-0 flex items-center justify-center px-5 sm:px-10 lg:px-14 xl:px-24 pt-16 pb-10 sm:pt-20 sm:pb-14">

        {/* Ambient radiance (mobile + subtle depth on desktop) */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden flex items-center justify-center lg:hidden">
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.18, 0.3, 0.18] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-purple-700/20 via-indigo-600/25 to-blue-500/15 blur-[120px]"
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full max-w-[420px]"
        >
          {/* Brand Mark */}
          <motion.div
            whileHover={{ scale: 1.06 }}
            transition={{ type: 'spring', stiffness: 350, damping: 20 }}
            className="relative block w-fit mb-8"
          >
            <div className="absolute -inset-1.5 rounded-2xl bg-gradient-to-r from-purple-500/30 to-indigo-500/30 blur-sm" />
            <img
              src="/retailmind-logo.png"
              alt="RetailMind AI"
              className="relative w-11 h-11 rounded-xl object-cover border border-white/20 shadow-lg ring-2 ring-primary/20"
            />
          </motion.div>

          {/* Editorial Title */}
          <h1 className="font-serif text-[42px] sm:text-5xl leading-[1.05] tracking-tight text-white">
            RetailMind AI
          </h1>
          <p className="text-sm text-zinc-400 mt-2.5 font-medium">
            Intelligent Enterprise Retail Platform
          </p>

          {/* Mode Switch — segmented control kept above the form so it stays reachable */}
          <div className="mt-8 inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.04] border border-white/10">
            {[
              { id: 'login', label: 'Sign In' },
              { id: 'register', label: 'Register New Store' },
            ].map((tab) => {
              const isActive = mode === tab.id
                || (tab.id === 'login' && (mode === 'forgot' || mode === 'reset' || mode === 'reset-success'));
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchMode(tab.id)}
                  className={cn(
                    'relative px-4 py-1.5 rounded-full text-[11px] font-semibold tracking-wide transition-colors cursor-pointer',
                    isActive ? 'text-zinc-950' : 'text-zinc-400 hover:text-white'
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="authModePill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-[0_0_20px_rgba(255,255,255,0.18)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <motion.div
            variants={authStaggerVariant}
            initial="initial"
            animate="animate"
            className="mt-6 space-y-5"
          >
            {/* Feedback Banners */}
            <AnimatePresence mode="wait">
              {message && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {message}
                </motion.div>
              )}

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="bg-destructive/10 border border-destructive/20 text-destructive p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 shadow-sm"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              <motion.form
                key={mode}
                onSubmit={handleAuth}
                variants={modeFieldsVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="space-y-4"
              >

              {/* Registration Specific Fields */}
              {mode === 'register' && (
                <>
                  <motion.div variants={authItemVariant} className="space-y-1.5">
                    <label className={fieldLabel}>Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        className={cn(fieldInput, 'pl-10 pr-3.5 py-3')}
                      />
                    </div>
                  </motion.div>

                  <motion.div variants={authItemVariant} className="space-y-1.5">
                    <label className={fieldLabel}>Store / Shop Name</label>
                    <div className="relative">
                      <Store className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                      <input
                        type="text"
                        required
                        value={shopName}
                        onChange={(e) => setShopName(e.target.value)}
                        placeholder="e.g. Royal Supermart"
                        className={cn(fieldInput, 'pl-10 pr-3.5 py-3')}
                      />
                    </div>
                  </motion.div>

                  <motion.div variants={authItemVariant} className="space-y-1.5">
                    <label className={fieldLabel}>Phone Number</label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                        onBlur={(e) => setPhone(formatIndianPhone(e.target.value))}
                        placeholder="+91 98765 43210"
                        className={cn(fieldInput, 'pl-10 pr-3.5 py-3')}
                      />
                    </div>
                  </motion.div>
                </>
              )}

              {/* Forgot Password Header (State A) */}
              {mode === 'forgot' && (
                <motion.div variants={authItemVariant} className="space-y-1.5 pb-1">
                  <h2 className="font-serif text-2xl text-white tracking-tight">
                    Reset Your Password
                  </h2>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Enter your registered email address. We will send you a verification code to reset your password.
                  </p>
                </motion.div>
              )}

              {/* Reset Password Header (State B) */}
              {mode === 'reset' && (
                <motion.div variants={authItemVariant} className="space-y-1.5 pb-1">
                  <h2 className="font-serif text-2xl text-white tracking-tight">
                    Verify Your Identity
                  </h2>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Enter the six-digit verification code sent to your registered email address.
                  </p>
                </motion.div>
              )}

              {/* Email Field */}
              {(mode === 'login' || mode === 'register' || mode === 'forgot' || mode === 'reset') && (
                <motion.div variants={authItemVariant} className="space-y-1.5">
                  <label className={fieldLabel}>Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@store.com"
                      className={cn(fieldInput, 'pl-10 pr-3.5 py-3')}
                    />
                  </div>
                </motion.div>
              )}

              {/* Password Field */}
              {(mode === 'login' || mode === 'register') && (
                <motion.div variants={authItemVariant} className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className={fieldLabel}>Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-xs font-medium text-zinc-400 hover:text-white hover:underline transition-colors cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className={cn(fieldInput, 'pl-10 pr-10 py-3')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Reset Password OTP & New Password Inputs (State B) */}
              {mode === 'reset' && (
                <>
                  <motion.div variants={authItemVariant} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className={fieldLabel}>Verification Code</label>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 text-[11px] font-mono',
                          otpSecondsLeft > 0 ? 'text-zinc-400' : 'text-red-400'
                        )}
                      >
                        <Clock className="w-3 h-3" />
                        {otpSecondsLeft > 0
                          ? `Code expires in ${formatCountdown(otpSecondsLeft)}`
                          : 'Code expired'}
                      </span>
                    </div>

                    <div className="grid grid-cols-6 gap-2" onPaste={handleOtpPaste}>
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            otpRefs.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          aria-label={`Verification code digit ${idx + 1}`}
                          className={cn(
                            fieldInput,
                            'h-12 text-center font-mono text-lg font-semibold tracking-wider px-0'
                          )}
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={resendCooldown > 0 || resending}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white disabled:text-zinc-600 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <RefreshCw className={cn('w-3 h-3', resending && 'animate-spin')} />
                        {resending
                          ? 'Sending...'
                          : resendCooldown > 0
                          ? `Resend Code (${resendCooldown}s)`
                          : 'Resend Code'}
                      </button>

                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                      >
                        Change email
                      </button>
                    </div>
                  </motion.div>

                  <motion.div variants={authItemVariant} className="space-y-1.5">
                    <label className={fieldLabel}>New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min 8 chars, upper, lower, number, symbol"
                        className={cn(fieldInput, 'pl-10 pr-10 py-3')}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </motion.div>

                  <motion.div variants={authItemVariant} className="space-y-1.5">
                    <label className={fieldLabel}>Confirm New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className={cn(fieldInput, 'pl-10 pr-10 py-3')}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </motion.div>
                </>
              )}

              {/* Password Reset Success State (State C) */}
              {mode === 'reset-success' && (
                <motion.div
                  variants={authItemVariant}
                  className="rounded-2xl bg-white/[0.03] border border-white/10 p-6 text-center space-y-4"
                >
                  <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-serif text-2xl text-white tracking-tight">
                      Password Reset Successful!
                    </h2>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Your RetailMind AI account password has been updated successfully.
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    onClick={() => switchMode('login')}
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.985 }}
                    className="group w-full flex items-center justify-center gap-2.5 py-3.5 bg-white text-zinc-950 hover:bg-zinc-100 font-semibold rounded-full transition-all shadow-[0_0_35px_rgba(255,255,255,0.12)] cursor-pointer"
                  >
                    <span>Back to Login</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </motion.button>
                </motion.div>
              )}

              {/* Primary Action Button */}
              {mode !== 'reset-success' && (
                <motion.div variants={authItemVariant} className="pt-2 space-y-3">
                  <motion.button
                    type="submit"
                    disabled={loading || (mode === 'reset' && otpSecondsLeft <= 0)}
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.985 }}
                    className="group w-full flex items-center justify-center gap-2.5 py-3.5 bg-white text-zinc-950 hover:bg-zinc-100 font-semibold rounded-full transition-all shadow-[0_0_35px_rgba(255,255,255,0.12)] hover:shadow-[0_0_50px_rgba(255,255,255,0.22)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {loading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
                        <span>
                          {mode === 'forgot'
                            ? 'Sending Code...'
                            : mode === 'reset'
                            ? 'Verifying & Resetting...'
                            : 'Authenticating...'}
                        </span>
                      </div>
                    ) : (
                      <>
                        <span>
                          {mode === 'login' && 'Sign In to Portal'}
                          {mode === 'register' && 'Create Account'}
                          {mode === 'forgot' && 'Send Verification Code'}
                          {mode === 'reset' && 'Verify & Reset Password'}
                        </span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </>
                    )}
                  </motion.button>

                  {mode === 'forgot' && (
                    <div className="text-center">
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
                      >
                        Back to Sign In
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
              </motion.form>
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </div>

      {/* ─────────────────  RIGHT: VISUAL PANEL  ───────────────── */}
      <div className="hidden lg:flex relative flex-1 items-center justify-center overflow-hidden border-l border-white/[0.06] bg-[#070709]">

        {/* Dot matrix texture */}
        <div className="absolute inset-0 opacity-[0.5] bg-[radial-gradient(#ffffff14_1.5px,transparent_1.5px)] [background-size:22px_22px]" />

        {/* Soft radiance behind the emblem */}
        <motion.div
          animate={{ scale: [1, 1.18, 1], opacity: [0.2, 0.34, 0.2] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute w-[560px] h-[560px] rounded-full bg-gradient-to-tr from-purple-700/20 via-indigo-600/20 to-cyan-500/10 blur-[110px]"
        />

        {/* Concentric orbital rings */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-[720px] h-[720px] animate-spin-slow opacity-70">
            <div className="absolute inset-0 rounded-full border border-white/[0.07]" />
            <div className="absolute inset-24 rounded-full border border-dashed border-white/[0.09]" />
            <div className="absolute inset-48 rounded-full border border-white/[0.11]" />
            <div className="absolute inset-[16rem] rounded-full border border-dashed border-white/[0.14]" />
            <div className="absolute top-8 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-white shadow-[0_0_12px_#fff]" />
            <div className="absolute bottom-28 left-1/3 w-1.5 h-1.5 rounded-full bg-zinc-400" />
            <div className="absolute top-1/3 right-24 w-1.5 h-1.5 rounded-full bg-zinc-300" />
          </div>
        </div>

        {/* Vignette to blend panel edges */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at center, transparent 30%, #070709 88%)' }}
        />

        {/* Center emblem */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex flex-col items-center"
        >
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="relative"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'linear' }}
              className="absolute -inset-4 rounded-[2rem] bg-[conic-gradient(from_0deg,transparent_0%,rgba(168,85,247,0.75)_30%,rgba(34,211,238,0.7)_55%,transparent_80%)] blur-md"
            />
            <div className="relative w-32 h-32 rounded-[2rem] bg-zinc-950/90 border border-white/15 flex items-center justify-center shadow-2xl backdrop-blur-xl">
              <img
                src="/retailmind-logo.png"
                alt="RetailMind AI"
                className="w-20 h-20 rounded-2xl object-cover ring-1 ring-white/20"
              />
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
