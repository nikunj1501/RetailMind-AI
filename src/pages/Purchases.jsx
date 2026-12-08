import React, { useState, useEffect, useMemo } from 'react';
import { 
  getPurchases, 
  getSuppliers, 
  getProducts, 
  createPurchase, 
  updatePurchaseStatus,
  generateAutoRestockPOs,
  getSupplyChainMetrics
} from '../api';
import { 
  Plus, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Package, 
  Receipt, 
  X, 
  Sparkles, 
  Truck, 
  Building2, 
  Share2, 
  Search,
  Filter,
  TrendingUp,
  FileCheck2,
  RotateCcw,
  ArrowUpDown,
  History
} from 'lucide-react';
import { cn } from '../utils/utils';
import { motion } from 'framer-motion';
import CustomSelect from '../components/ui/CustomSelect';
import TimelineProgress from '../components/ui/TimelineProgress';
import Modal from '../components/ui/Modal';
import OrderDetailView from '../components/orders/OrderDetailView';

export default function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [detailTarget, setDetailTarget] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [supplierFilter, setSupplierFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortBy, setSortBy] = useState('DATE_DESC');
  const [autoRestockLoading, setAutoRestockLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const [form, setForm] = useState({
    supplierId: '',
    supplierName: '',
    productId: '',
    productName: '',
    quantity: '20',
    unitCost: '500',
    priority: 'Normal',
    warehouseId: 'Main Central Warehouse',
    expectedDeliveryDate: '',
    paymentStatus: 'Pending',
    taxRate: '18',
    shippingCost: '0',
    supplierInvoiceNumber: '',
    supplierNotes: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [pos, sups, prods, met] = await Promise.all([
        getPurchases(),
        getSuppliers().catch(() => []),
        getProducts().catch(() => []),
        getSupplyChainMetrics().catch(() => null),
      ]);
      setPurchases(pos);
      setSuppliers(sups);
      setProducts(prods);
      setMetrics(met);

      if (sups.length > 0 && prods.length > 0 && !form.supplierId) {
        const leadDays = sups[0].leadTimeDays || 3;
        const d = new Date();
        d.setDate(d.getDate() + leadDays);
        const yyyyMmDd = d.toISOString().split('T')[0];

        setForm(prev => ({
          ...prev,
          supplierId: sups[0]._id,
          supplierName: sups[0].companyName || sups[0].name,
          productId: prods[0]._id,
          productName: prods[0].title || prods[0].name,
          quantity: '20',
          unitCost: String(prods[0].supplierCostPrice || prods[0].costPrice || '500'),
          expectedDeliveryDate: yyyyMmDd,
        }));
      }
    } catch (err) {
      console.error('Error loading purchase orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSupplierChange = (e) => {
    const sId = e.target.value;
    const found = suppliers.find((s) => s._id === sId);
    const leadDays = found?.leadTimeDays || 3;
    const d = new Date();
    d.setDate(d.getDate() + leadDays);
    setForm({
      ...form,
      supplierId: sId,
      supplierName: found ? (found.companyName || found.name) : '',
      expectedDeliveryDate: d.toISOString().split('T')[0],
    });
  };

  const handleProductChange = (e) => {
    const pId = e.target.value;
    const found = products.find((p) => p._id === pId);
    setForm({
      ...form,
      productId: pId,
      productName: found ? (found.title || found.name) : '',
      unitCost: String(found ? (found.supplierCostPrice || found.costPrice || 0) : ''),
    });
  };

  const handleCreatePO = async (e) => {
    e.preventDefault();
    try {
      const qty = Number(form.quantity) || 1;
      const cost = Number(form.unitCost) || 0;
      const subtotal = qty * cost;
      const taxRate = Number(form.taxRate) || 0;
      const taxAmount = (subtotal * taxRate) / 100;
      const shipping = Number(form.shippingCost) || 0;
      const totalAmount = subtotal + taxAmount + shipping;

      const supplierObj = suppliers.find(s => s._id === form.supplierId);
      const leadDays = supplierObj?.leadTimeDays || 3;
      let expectedDate = form.expectedDeliveryDate ? new Date(form.expectedDeliveryDate) : new Date();
      if (!form.expectedDeliveryDate) {
        expectedDate.setDate(expectedDate.getDate() + leadDays);
      }

      const payload = {
        purchaseOrderNumber: `PO-${Date.now().toString().slice(-6)}`,
        supplierId: form.supplierId,
        supplierName: form.supplierName,
        warehouseId: form.warehouseId || 'Main Central Warehouse',
        items: [
          {
            productId: form.productId,
            productName: form.productName,
            quantity: qty,
            unitCost: cost,
            totalCost: subtotal,
          },
        ],
        subtotal,
        tax: taxAmount,
        shippingCost: shipping,
        totalAmount,
        totalCost: totalAmount,
        status: 'Ordered',
        priority: form.priority || 'Normal',
        paymentStatus: form.paymentStatus || 'Pending',
        expectedDeliveryDate: expectedDate,
        supplierInvoiceNumber: form.supplierInvoiceNumber || '',
        supplierNotes: form.supplierNotes || 'Procured via RetailMind Supply Chain Manager.',
      };

      await createPurchase(payload);
      setShowModal(false);
      setFeedbackMsg(`Purchase Order #${payload.purchaseOrderNumber} successfully placed!`);
      setTimeout(() => setFeedbackMsg(''), 4000);
      await loadData();
    } catch (err) {
      alert('Error creating purchase order: ' + err.message);
    }
  };

  const handleMarkReceived = async (id, poNum) => {
    if (window.confirm(`Mark PO #${poNum} as Received? This will automatically increment stock levels in your inventory.`)) {
      try {
        await updatePurchaseStatus(id, 'Received');
        setFeedbackMsg(`Goods received! Inventory stock has been automatically updated.`);
        setTimeout(() => setFeedbackMsg(''), 4000);
        await loadData();
      } catch (err) {
        alert('Error updating PO status: ' + err.message);
      }
    }
  };

  const handleAutoReplenish = async () => {
    try {
      setAutoRestockLoading(true);
      const res = await generateAutoRestockPOs();
      setFeedbackMsg(res.message);
      setTimeout(() => setFeedbackMsg(''), 6000);
      await loadData();
    } catch (err) {
      alert('Auto-Replenish Error: ' + err.message);
    } finally {
      setAutoRestockLoading(false);
    }
  };

  const handleSendWhatsApp = (po) => {
    const supplier = suppliers.find(s => s._id === po.supplierId || s.companyName === po.supplierName);
    const phone = supplier?.phone?.replace(/[^0-9]/g, '') || '';
    const itemsList = (po.items || []).map(i => `• ${i.productName || i.name} (Qty: ${i.quantity})`).join('%0A');
    const msg = `*RetailMind Purchase Order Notification*%0A%0A*PO Number:* ${po.purchaseOrderNumber || po.poNumber}%0A*Vendor:* ${po.supplierName}%0A*Amount:* Rs.${po.totalAmount || po.totalCost}%0A%0A*Items Ordered:*%0A${itemsList}%0A%0APlease acknowledge and share dispatch ETA. Thank you!`;
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  const normalizePOStatus = (status) => {
    if (!status) return 'Ordered';
    const s = String(status).trim().toLowerCase().replace(/[\s_-]+/g, ' ');
    if (s === 'ordered') return 'Ordered';
    if (s === 'acknowledged') return 'Acknowledged';
    if (s === 'in transit' || s === 'intransit') return 'In Transit';
    if (s === 'received') return 'Received';
    if (s === 'cancelled') return 'Cancelled';
    return status;
  };

  const statusCounts = useMemo(() => {
    const res = { All: purchases.length, Ordered: 0, Acknowledged: 0, 'In Transit': 0, Received: 0 };
    purchases.forEach((po) => {
      const s = normalizePOStatus(po.status);
      if (res[s] !== undefined) res[s]++;
    });
    return res;
  }, [purchases]);

  const hasActiveFilters = search || statusFilter !== 'All' || supplierFilter !== 'All' || priorityFilter !== 'All' || sortBy !== 'DATE_DESC';

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setSupplierFilter('All');
    setPriorityFilter('All');
    setSortBy('DATE_DESC');
  };

  const filtered = useMemo(() => {
    const selectedSup = suppliers.find(s => s._id === supplierFilter);
    const selectedSupName = (selectedSup?.companyName || selectedSup?.name || '').toLowerCase().trim();

    let list = purchases.filter((po) => {
      const matchesStatus = statusFilter === 'All' || normalizePOStatus(po.status) === statusFilter;
      
      const poSupId = (po.supplierId?._id || po.supplierId || '').toString();
      const poSupName = (po.supplierName || po.supplierId?.companyName || po.supplierId?.name || '').toLowerCase().trim();
      const matchesSupplier = 
        supplierFilter === 'All' || 
        poSupId === supplierFilter || 
        (selectedSupName && poSupName === selectedSupName) ||
        poSupName === supplierFilter.toLowerCase().trim();

      const poPriority = (po.priority || 'Normal').toLowerCase().trim();
      const matchesPriority = priorityFilter === 'All' || poPriority === priorityFilter.toLowerCase().trim();

      const matchesSearch = 
        !search ||
        (po.purchaseOrderNumber || po.poNumber || '').toLowerCase().includes(search.toLowerCase()) ||
        poSupName.includes(search.toLowerCase()) ||
        (po.items || []).some(i => (i.productName || i.name || '').toLowerCase().includes(search.toLowerCase()));
      return matchesStatus && matchesSupplier && matchesPriority && matchesSearch;
    });

    if (sortBy === 'DATE_DESC') {
      list.sort((a, b) => new Date(b.createdAt || b.orderDate || 0) - new Date(a.createdAt || a.orderDate || 0));
    } else if (sortBy === 'DATE_ASC') {
      list.sort((a, b) => new Date(a.createdAt || a.orderDate || 0) - new Date(b.createdAt || b.orderDate || 0));
    } else if (sortBy === 'AMOUNT_DESC') {
      list.sort((a, b) => (Number(b.totalAmount || b.totalCost) || 0) - (Number(a.totalAmount || a.totalCost) || 0));
    } else if (sortBy === 'AMOUNT_ASC') {
      list.sort((a, b) => (Number(a.totalAmount || a.totalCost) || 0) - (Number(b.totalAmount || b.totalCost) || 0));
    }

    return list;
  }, [purchases, suppliers, statusFilter, supplierFilter, priorityFilter, search, sortBy]);

  return (
    <div className="flex flex-col h-full gap-6 select-none">
      
      {/* Header & SCM Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Supply Chain & Purchase Orders</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
              Live SCM Engine
            </span>
          </div>
          <p className="text-sm text-muted-foreground">Manage vendor procurement, auto-replenishment, and shipment tracking.</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button 
            onClick={handleAutoReplenish}
            disabled={autoRestockLoading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold text-xs rounded-lg hover:from-purple-700 hover:to-indigo-700 transition-all shadow-sm active:scale-95 disabled:opacity-50"
            title="Scan inventory and auto-create POs for low stock items"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            {autoRestockLoading ? 'Analyzing Stock...' : 'AI Auto-Replenish'}
          </button>

          <button 
            onClick={() => setShowModal(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-semibold text-xs rounded-lg hover:bg-primary/90 transition-all shadow-sm active:scale-95"
          >
            <Plus className="w-4 h-4" />
            Create Purchase Order
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      {feedbackMsg && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {feedbackMsg}
        </motion.div>
      )}

      {/* SCM Executive KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border p-5 rounded-xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Procurement</p>
            <h3 className="text-2xl font-bold text-foreground mt-1">
              ₹{(metrics?.totalProcurementSpend || 0).toLocaleString('en-IN')}
            </h3>
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Across {metrics?.totalSuppliers || suppliers.length} active suppliers</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-card border border-border p-5 rounded-xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Open Purchase Orders</p>
            <h3 className="text-2xl font-bold text-foreground mt-1">
              {metrics?.openOrdersCount || 0} Orders
            </h3>
            <p className="text-[11px] text-amber-500 font-medium mt-0.5">Pending vendor fulfillment</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-card border border-border p-5 rounded-xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">In-Transit Shipments</p>
            <h3 className="text-2xl font-bold text-foreground mt-1">
              {metrics?.inTransitCount || 0} Dispatched
            </h3>
            <p className="text-[11px] text-blue-500 font-medium mt-0.5">Active courier tracking</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-card border border-border p-5 rounded-xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stockout Risk Items</p>
            <h3 className="text-2xl font-bold text-foreground mt-1">
              {metrics?.lowStockRiskCount || 0} Products
            </h3>
            <p className="text-[11px] text-destructive font-medium mt-0.5">Below safety threshold</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="flex-1 bg-card border border-border rounded-xl shadow-xs flex flex-col min-h-0 overflow-hidden">
        
        {/* Search & Filter Bar */}
        <div className="p-3 border-b border-border bg-muted/20 flex flex-col gap-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search PO #, supplier, or product..."
                className="w-full pl-9 pr-8 py-1.5 bg-background border border-border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Dropdowns & Reset */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Supplier Dropdown */}
              <CustomSelect
                value={supplierFilter}
                onChange={setSupplierFilter}
                icon={Building2}
                className="min-w-[160px]"
                options={[
                  { value: 'All', label: `All Suppliers (${suppliers.length})` },
                  ...suppliers.map((s) => ({ value: s._id, label: s.companyName || s.name })),
                ]}
              />

              {/* Priority Filter */}
              <CustomSelect
                value={priorityFilter}
                onChange={setPriorityFilter}
                icon={Filter}
                className="min-w-[130px]"
                options={[
                  { value: 'All', label: 'All Priorities' },
                  { value: 'Urgent', label: 'Urgent' },
                  { value: 'High', label: 'High' },
                  { value: 'Normal', label: 'Normal' },
                ]}
              />

              {/* Sort Dropdown */}
              <CustomSelect
                value={sortBy}
                onChange={setSortBy}
                icon={ArrowUpDown}
                className="min-w-[160px]"
                options={[
                  { value: 'DATE_DESC', label: 'Newest POs First' },
                  { value: 'DATE_ASC', label: 'Oldest POs First' },
                  { value: 'AMOUNT_DESC', label: 'Amount: High to Low' },
                  { value: 'AMOUNT_ASC', label: 'Amount: Low to High' },
                ]}
              />

              {/* Status Dropdown */}
              <CustomSelect
                value={statusFilter}
                onChange={setStatusFilter}
                icon={FileCheck2}
                className="min-w-[155px]"
                options={[
                  { value: 'All', label: `All Statuses (${statusCounts['All'] ?? 0})` },
                  { value: 'Ordered', label: `Ordered (${statusCounts['Ordered'] ?? 0})` },
                  { value: 'Acknowledged', label: `Acknowledged (${statusCounts['Acknowledged'] ?? 0})` },
                  { value: 'In Transit', label: `In Transit (${statusCounts['In Transit'] ?? 0})` },
                  { value: 'Received', label: `Received (${statusCounts['Received'] ?? 0})` },
                ]}
              />

              {/* Clear Button */}
              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                  title="Reset all filters"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
        
        {/* Orders Table */}
        <div className="flex-1 overflow-auto scrollbar-thin overflow-touch">
          {loading ? (
            <div className="h-full flex items-center justify-center min-h-[300px]">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground min-h-[300px] p-8 text-center">
              <Receipt className="w-12 h-12 mb-3 opacity-20" />
              <p className="text-base font-semibold text-foreground">No purchase orders match your filters</p>
              <p className="text-xs mt-1">Try adjusting the status, supplier selection, or search keywords.</p>
              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-xs font-semibold transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <table className="w-full min-w-[850px] text-xs text-left">
              <thead className="text-[10px] text-muted-foreground uppercase bg-muted/50 sticky top-0 z-10 font-bold tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">PO Number</th>
                  <th className="px-6 py-3.5">Supplier Partner</th>
                  <th className="px-6 py-3.5">Items & Quantities</th>
                  <th className="px-6 py-3.5">Cost & Payment</th>
                  <th className="px-6 py-3.5">Fulfillment Status & Tracking</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((po) => {
                  const isReceived = po.status === 'Received';
                  const isInTransit = po.status === 'In Transit';
                  const isAcknowledged = po.status === 'Acknowledged';
                  const isOrdered = po.status === 'Ordered';
                  const isPaid = po.paymentStatus === 'Paid';
                  
                  return (
                    <tr key={po._id} className="hover:bg-muted/30 transition-colors group">
                      
                      {/* PO Number & Created Date */}
                      <td className="px-6 py-4">
                        <div className="font-mono font-bold text-foreground">
                          {po.purchaseOrderNumber || po.poNumber}
                        </div>
                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground mt-0.5">
                          <Clock className="w-3 h-3" />
                          {new Date(po.createdAt).toLocaleDateString()}
                        </div>
                      </td>

                      {/* Supplier Partner */}
                      <td className="px-6 py-4">
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                          {po.supplierName}
                        </div>
                        {po.priority && po.priority !== 'Normal' && (
                          <span className="inline-block mt-1 text-[9px] font-bold px-1.5 py-0.2 rounded bg-red-500/10 text-red-500 uppercase">
                            {po.priority} Priority
                          </span>
                        )}
                      </td>

                      {/* Items */}
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          {po.items ? po.items.map((i, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                              <Package className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                              <span className="font-medium text-foreground">{i.productName || i.name}</span>
                              <span className="text-muted-foreground font-bold">× {i.quantity}</span>
                              <span className="text-[10px] text-muted-foreground">(@ ₹{i.unitCost || i.costPrice})</span>
                            </div>
                          )) : (
                            <span className="text-xs text-muted-foreground italic">N/A</span>
                          )}
                        </div>
                      </td>

                      {/* Cost & Payment */}
                      <td className="px-6 py-4">
                        <div className="font-bold text-foreground text-sm">
                          ₹{(po.totalAmount || po.totalCost || 0).toLocaleString('en-IN')}
                        </div>
                        <span className={cn(
                          "inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded mt-0.5",
                          isPaid ? "text-emerald-500 bg-emerald-500/10" : "text-amber-500 bg-amber-500/10"
                        )}>
                          {po.paymentStatus || 'Pending'}
                        </span>
                      </td>

                      {/* Status & Tracking Details */}
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <span className={cn(
                            "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                            isReceived && "bg-emerald-500/10 text-emerald-500",
                            isInTransit && "bg-blue-500/10 text-blue-500",
                            isAcknowledged && "bg-purple-500/10 text-purple-500",
                            isOrdered && "bg-amber-500/10 text-amber-500"
                          )}>
                            {isReceived && <CheckCircle2 className="w-3 h-3" />}
                            {isInTransit && <Truck className="w-3 h-3" />}
                            {isAcknowledged && <Clock className="w-3 h-3" />}
                            {isOrdered && <AlertCircle className="w-3 h-3" />}
                            {po.status || 'Ordered'}
                          </span>

                          <TimelineProgress currentStatus={po.status} isCancelled={po.status === 'Cancelled'} />

                          {po.trackingNumber && (
                            <div className="text-[10px] font-mono text-muted-foreground">
                              {po.carrierName || 'Carrier'}: <strong>{po.trackingNumber}</strong>
                            </div>
                          )}

                          {po.expectedDeliveryDate && !isReceived && (
                            <div className="text-[10px] text-muted-foreground">
                              ETA: {new Date(po.expectedDeliveryDate).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Full order history detail */}
                          <button
                            onClick={() => setDetailTarget(po)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-border rounded-lg text-xs font-semibold text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-colors"
                            title="View full order details"
                          >
                            <History className="w-3.5 h-3.5" />
                            Details
                          </button>

                          {/* Send WhatsApp notification to Supplier */}
                          <button
                            onClick={() => handleSendWhatsApp(po)}
                            className="p-1.5 text-muted-foreground hover:text-emerald-500 hover:bg-emerald-500/10 rounded-md transition-colors"
                            title="Dispatch PO via WhatsApp"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>

                          {/* Auto Stock-In Receive Button */}
                          {!isReceived && (
                            <button 
                              onClick={() => handleMarkReceived(po._id, po.purchaseOrderNumber || po.poNumber)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 text-xs transition-all shadow-xs"
                              title="Receive Goods & Increment Inventory Stock"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                              Receive Stock
                            </button>
                          )}

                          {isReceived && (
                            <span className="text-emerald-500 font-semibold text-xs flex items-center gap-1">
                              <CheckCircle2 className="w-4 h-4" />
                              Stock Ingested
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create Purchase Order Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Create Purchase Order"
        subtitle="Order replenishment stock directly from preferred suppliers."
        maxWidth="max-w-2xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <div className="text-left">
              <span className="text-xs text-muted-foreground block">Estimated PO Total</span>
              <span className="text-base font-bold text-foreground">
                ₹{((Number(form.quantity || 0) * Number(form.unitCost || 0)) * (1 + (Number(form.taxRate || 0) / 100)) + Number(form.shippingCost || 0)).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 border border-border rounded-xl text-xs font-semibold hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="create-po-form"
                className="px-5 py-2 bg-primary text-primary-foreground font-semibold rounded-xl text-xs hover:bg-primary/90 transition-colors shadow-xs"
              >
                Issue Purchase Order
              </button>
            </div>
          </div>
        }
      >
        <form id="create-po-form" onSubmit={handleCreatePO} className="space-y-5 text-xs">
          {/* Supplier Selection */}
          <div className="space-y-1.5">
            <label className="font-semibold text-muted-foreground uppercase text-[11px]">Supplier Partner *</label>
            <CustomSelect
              className="w-full"
              value={form.supplierId}
              onChange={(val) => {
                const found = suppliers.find((s) => s._id === val);
                const leadDays = found?.leadTimeDays || 3;
                const d = new Date();
                d.setDate(d.getDate() + leadDays);
                setForm({
                  ...form,
                  supplierId: val,
                  supplierName: found ? (found.companyName || found.name) : '',
                  expectedDeliveryDate: d.toISOString().split('T')[0],
                });
              }}
              placeholder="Select a supplier partner"
              options={suppliers.map((s) => ({
                value: s._id,
                label: `${s.companyName || s.name}${s.leadTimeDays || s.rating ? ` (${[s.leadTimeDays ? `Lead: ${s.leadTimeDays}d` : null, s.rating ? `Rating: ★${s.rating}` : null].filter(Boolean).join(', ')})` : ''}`,
              }))}
            />
          </div>

          {/* Product to Reorder */}
          <div className="space-y-1.5">
            <label className="font-semibold text-muted-foreground uppercase text-[11px]">Product to Reorder *</label>
            <CustomSelect
              className="w-full"
              value={form.productId}
              onChange={(val) => {
                const found = products.find((p) => p._id === val);
                setForm({
                  ...form,
                  productId: val,
                  productName: found ? (found.title || found.name) : '',
                  unitCost: found ? (found.supplierCostPrice || found.costPrice || 0) : '',
                });
              }}
              placeholder="Select product to replenish"
              options={products.map((p) => ({
                value: p._id,
                label: `${p.title || p.name} — Current Stock: ${p.currentStock !== undefined ? p.currentStock : p.stockQuantity} (Alert: ${p.minStockAlertThreshold || p.lowStockThreshold || 10})`,
              }))}
            />
          </div>

          {/* Quantity & Unit Cost */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Order Quantity *</label>
              <input
                type="number"
                required
                min="1"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Unit Supply Cost (₹) *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={form.unitCost}
                onChange={(e) => setForm({ ...form, unitCost: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>

          {/* Logistics & Destination */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-[11px] font-bold text-foreground/80 uppercase tracking-wider mb-3">Logistics & Destination</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[10px]">Destination Warehouse</label>
                <select
                  value={form.warehouseId}
                  onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="Main Central Warehouse">Main Central Warehouse</option>
                  <option value="Store POS Floor">Store POS Floor</option>
                  <option value="Annex Depot">Annex Depot</option>
                  <option value="Regional Fulfillment Center">Regional Fulfillment Center</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[10px]">Order Priority</label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="Normal">Normal (Standard SLA)</option>
                  <option value="High">High (Restock Priority)</option>
                  <option value="Urgent">Urgent (Stockout Critical)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[10px]">Expected Delivery Date</label>
                <input
                  type="date"
                  value={form.expectedDeliveryDate}
                  onChange={(e) => setForm({ ...form, expectedDeliveryDate: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>
          </div>

          {/* Billing & Taxation */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-[11px] font-bold text-foreground/80 uppercase tracking-wider mb-3">Billing & Invoicing</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[10px]">GST / Tax Rate (%)</label>
                <select
                  value={form.taxRate}
                  onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="0">0% (Exempt)</option>
                  <option value="5">5% GST</option>
                  <option value="12">12% GST</option>
                  <option value="18">18% GST (Standard)</option>
                  <option value="28">28% GST</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[10px]">Shipping & Freight (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.shippingCost}
                  onChange={(e) => setForm({ ...form, shippingCost: e.target.value })}
                  placeholder="0.00"
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[10px]">Payment Status</label>
                <select
                  value={form.paymentStatus}
                  onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="Pending">Pending</option>
                  <option value="Partial">Partial</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[10px]">Supplier Invoice / Ref Number (Optional)</label>
              <input
                type="text"
                value={form.supplierInvoiceNumber}
                onChange={(e) => setForm({ ...form, supplierInvoiceNumber: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="e.g. INV-SUPP-2026-089"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="font-semibold text-muted-foreground uppercase text-[11px]">Procurement Instructions & Notes</label>
            <textarea
              rows={2}
              value={form.supplierNotes}
              onChange={(e) => setForm({ ...form, supplierNotes: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
              placeholder="e.g. Please expedite dispatch before weekend rush. Fragile items."
            />
          </div>

          {/* Breakdown Preview */}
          <div className="p-3 rounded-xl bg-muted/40 border border-border/80 space-y-1.5">
            <div className="flex justify-between text-muted-foreground text-[11px]">
              <span>Subtotal ({form.quantity || 0} items × ₹{Number(form.unitCost || 0).toLocaleString('en-IN')})</span>
              <span>₹{(Number(form.quantity || 0) * Number(form.unitCost || 0)).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-muted-foreground text-[11px]">
              <span>Estimated GST ({form.taxRate || 0}%)</span>
              <span>₹{(((Number(form.quantity || 0) * Number(form.unitCost || 0)) * Number(form.taxRate || 0)) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
            </div>
            {Number(form.shippingCost) > 0 && (
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Shipping & Freight</span>
                <span>₹{Number(form.shippingCost).toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="pt-1.5 border-t border-border flex justify-between font-bold text-foreground text-sm">
              <span>Total Estimated PO Cost</span>
              <span className="text-primary">
                ₹{((Number(form.quantity || 0) * Number(form.unitCost || 0)) * (1 + (Number(form.taxRate || 0) / 100)) + Number(form.shippingCost || 0)).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </form>
      </Modal>

      {/* Purchase Order History Detail Modal */}
      <Modal
        isOpen={!!detailTarget}
        onClose={() => setDetailTarget(null)}
        title={`Purchase Order ${detailTarget?.purchaseOrderNumber || detailTarget?.poNumber || ''}`}
        subtitle={detailTarget ? `Full history for ${detailTarget.supplierName}` : ''}
        maxWidth="max-w-4xl"
        footer={
          <button
            type="button"
            onClick={() => setDetailTarget(null)}
            className="px-4 py-2 border border-border rounded-xl text-xs font-semibold hover:bg-muted transition-colors"
          >
            Close
          </button>
        }
      >
        {detailTarget && <OrderDetailView order={detailTarget} kind="purchase" />}
      </Modal>
    </div>
  );
}
