const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Sale = require('../models/Sale');
const { formatIndianPhone, getPhoneVariants } = require('../utils/phoneUtils');

exports.getCustomers = async (req, res) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCustomerHistory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || !mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid customer ID' });
    }

    const customer = await Customer.findById(id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const idStr = String(id).trim();
    const idList = [idStr];
    if (mongoose.isValidObjectId(idStr)) {
      idList.push(new mongoose.Types.ObjectId(idStr));
    }

    const orConditions = [
      { customerId: { $in: idList } },
      { customer: { $in: idList } }
    ];

    if (customer.phone) {
      const phonePatterns = getPhoneVariants(customer.phone);
      if (phonePatterns.length > 0) {
        orConditions.push({
          $and: [
            { customerId: { $in: [null, '', undefined] } },
            { customer: { $in: [null, '', undefined] } },
            { customerPhone: { $in: phonePatterns } }
          ]
        });
      }
    }

    const sales = await Sale.find({ $or: orConditions }).sort({ createdAt: -1 });
    res.json({ customer, sales });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createCustomer = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.phone) {
      data.phone = formatIndianPhone(data.phone);
    }
    const customer = new Customer(data);
    const saved = await customer.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCustomer = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.phone) {
      data.phone = formatIndianPhone(data.phone);
    }
    const updated = await Customer.findByIdAndUpdate(req.params.id, data, { returnDocument: 'after' });
    if (!updated) return res.status(404).json({ message: 'Customer not found' });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteCustomer = async (req, res) => {
  try {
    const deleted = await Customer.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Customer not found' });
    res.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
