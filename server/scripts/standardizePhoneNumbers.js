const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

function formatIndianPhone(phone) {
  if (!phone || typeof phone !== 'string') return '';
  const trimmed = phone.trim();
  if (!trimmed) return '';

  const rawDigits = trimmed.replace(/\D/g, '');
  if (!rawDigits) return trimmed;

  let mobileDigits = rawDigits;
  if (/^\s*\+\s*91/i.test(trimmed) && rawDigits.startsWith('91') && rawDigits.length > 10) {
    mobileDigits = rawDigits.slice(2, 12);
  } else if (rawDigits.length === 12 && rawDigits.startsWith('91')) {
    mobileDigits = rawDigits.slice(2, 12);
  } else if (rawDigits.length === 11 && rawDigits.startsWith('0')) {
    mobileDigits = rawDigits.slice(1, 11);
  } else if (rawDigits.length > 10) {
    mobileDigits = rawDigits.slice(-10);
  } else {
    mobileDigits = rawDigits.slice(0, 10);
  }

  if (mobileDigits.length === 10) {
    return `+91 ${mobileDigits.slice(0, 5)} ${mobileDigits.slice(5)}`;
  }
  if (mobileDigits.length > 5) {
    return `+91 ${mobileDigits.slice(0, 5)} ${mobileDigits.slice(5)}`;
  }
  return `+91 ${mobileDigits}`;
}

async function runMigration() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  console.log(`Connecting to database...`);
  await mongoose.connect(uri);
  console.log(`Connected to database.`);

  const Customer = require('../models/Customer');
  const Sale = require('../models/Sale');
  const Invoice = require('../models/Invoice');
  const User = require('../models/User');
  const Supplier = require('../models/Supplier');

  // 1. Standardize Customers
  const customers = await Customer.find({});
  let customerUpdated = 0;
  for (const c of customers) {
    const formatted = formatIndianPhone(c.phone);
    if (formatted && formatted !== c.phone) {
      console.log(`[Customer] "${c.name}": "${c.phone}" -> "${formatted}"`);
      c.phone = formatted;
      await c.save();
      customerUpdated++;
    }
  }
  console.log(`Standardized ${customerUpdated} / ${customers.length} Customers.`);

  // 2. Standardize Sales
  const sales = await Sale.find({ customerPhone: { $exists: true, $ne: '' } });
  let saleUpdated = 0;
  for (const s of sales) {
    const formatted = formatIndianPhone(s.customerPhone);
    if (formatted && formatted !== s.customerPhone) {
      s.customerPhone = formatted;
      await s.save();
      saleUpdated++;
    }
  }
  console.log(`Standardized ${saleUpdated} / ${sales.length} Sales.`);

  // 3. Standardize Invoices
  const invoices = await Invoice.find({ 'customerDetails.phone': { $exists: true, $ne: '' } });
  let invoiceUpdated = 0;
  for (const inv of invoices) {
    const formatted = formatIndianPhone(inv.customerDetails.phone);
    if (formatted && formatted !== inv.customerDetails.phone) {
      inv.customerDetails.phone = formatted;
      await inv.save();
      invoiceUpdated++;
    }
  }
  console.log(`Standardized ${invoiceUpdated} / ${invoices.length} Invoices.`);

  // 4. Standardize Users
  const users = await User.find({ phone: { $exists: true, $ne: '' } });
  let userUpdated = 0;
  for (const u of users) {
    const formatted = formatIndianPhone(u.phone);
    if (formatted && formatted !== u.phone) {
      console.log(`[User] "${u.name}": "${u.phone}" -> "${formatted}"`);
      u.phone = formatted;
      await u.save();
      userUpdated++;
    }
  }
  console.log(`Standardized ${userUpdated} / ${users.length} Users.`);

  // 5. Standardize Suppliers
  const suppliers = await Supplier.find({ phone: { $exists: true, $ne: '' } });
  let supplierUpdated = 0;
  for (const sup of suppliers) {
    const formatted = formatIndianPhone(sup.phone);
    if (formatted && formatted !== sup.phone) {
      console.log(`[Supplier] "${sup.companyName || sup.name}": "${sup.phone}" -> "${formatted}"`);
      sup.phone = formatted;
      await sup.save();
      supplierUpdated++;
    }
  }
  console.log(`Standardized ${supplierUpdated} / ${suppliers.length} Suppliers.`);

  console.log('\nMigration complete!');
  await mongoose.disconnect();
}

runMigration().catch((err) => {
  console.error('Migration error:', err);
  process.exit(1);
});
