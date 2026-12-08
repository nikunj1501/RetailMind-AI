const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { formatIndianPhone } = require('../utils/phoneUtils');

const VALID_ROLES = ['admin', 'staff', 'supplier'];
const DEFAULT_STAFF_PERMISSIONS = [
  'dashboard',
  'products',
  'categories',
  'inventory',
  'stock-audit',
  'billing',
  'customers',
  'analytics',
  'notifications',
  'settings',
];

const normalizeRole = (role) => {
  if (!role || typeof role !== 'string') return 'staff';
  const lower = role.trim().toLowerCase();
  return VALID_ROLES.includes(lower) ? lower : 'staff';
};

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    passwordHash: { type: String },
    role: {
      type: String,
      enum: VALID_ROLES,
      default: 'staff',
      set: (v) => normalizeRole(v),
    },
    storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Settings', default: null },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    permissions: {
      type: [String],
      default: function () {
        return this.role === 'staff' ? DEFAULT_STAFF_PERMISSIONS : [];
      },
    },
    isActive: { type: Boolean, default: true },
    shopName: { type: String, default: 'RetailMind Store', trim: true },
    phone: { type: String, default: '' },
    taxId: { type: String, default: '' },
    currency: { type: String, default: 'INR (₹)' },
    avatarUrl: { type: String, default: '' },
    resetToken: { type: String, default: null },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (this.email) {
    this.email = this.email.toLowerCase().trim();
  }
  if (this.role) {
    this.role = normalizeRole(this.role);
  }
  if (this.phone) {
    this.phone = formatIndianPhone(this.phone);
  }
  if (!this.isModified('password') || !this.password) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  this.passwordHash = this.password;
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  const hash = this.password || this.passwordHash;
  if (!hash || !enteredPassword) return false;

  if (hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$')) {
    try {
      return await bcrypt.compare(enteredPassword, hash);
    } catch (e) {
      console.error('Bcrypt compare error:', e.message);
      return false;
    }
  }
  return false;
};

userSchema.statics.VALID_ROLES = VALID_ROLES;
userSchema.statics.DEFAULT_STAFF_PERMISSIONS = DEFAULT_STAFF_PERMISSIONS;
userSchema.statics.normalizeRole = normalizeRole;

module.exports = mongoose.model('User', userSchema);