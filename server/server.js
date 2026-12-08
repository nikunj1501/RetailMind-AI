const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const connectDB = require('./config/db');

dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Locally stored uploads, served read-only: /uploads/avatars, /uploads/products
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { index: false }));

// 15 Modules Backend API Endpoints
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/employees', require('./routes/employeeRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/inventory', require('./routes/inventoryRoutes'));
app.use('/api/suppliers', require('./routes/supplierRoutes'));
app.use('/api/customers', require('./routes/customerRoutes'));
app.use('/api/sales', require('./routes/saleRoutes'));
app.use('/api/purchases', require('./routes/purchaseRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/festivals', require('./routes/festivalRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));

app.get('/', (req, res) => {
  res.json({ message: 'RetailMind AI Server Online 🚀', version: '2.0.0' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`RetailMind AI Server running on port ${PORT}`));