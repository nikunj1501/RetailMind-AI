import React, { useState, useEffect } from 'react';
import { 
  getPurchases, 
  getProducts, 
  getSuppliers, 
  acknowledgePurchase, 
  dispatchPurchase 
} from '../api';
import { 
  Building2, 
  Package, 
  Truck, 
  CheckCircle2, 
  Clock, 
  FileText, 
  DollarSign, 
  AlertCircle, 
  Search, 
  ShieldCheck, 
  IndianRupee,
  BadgeCheck,
  History
} from 'lucide-react';
import { cn } from '../utils/utils';
import { motion } from 'framer-motion';
import Modal from '../components/ui/Modal';
import ProductImage from '../components/ui/ProductImage';
import OrderDetailView from '../components/orders/OrderDetailView';

export default function SupplierPortal({ user }) {
  const [purchases, setPurchases] = useState([]);
  const [products, setProducts] = useState([]);
  const [currentSupplier, setCurrentSupplier] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'catalog' | 'settlements'
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Modals
  const [acknowledgeTarget, setAcknowledgeTarget] = useState(null);
  const [dispatchTarget, setDispatchTarget] = useState(null);
  const [detailTarget, setDetailTarget] = useState(null);
  const [ackForm, setAckForm] = useState({ expectedDeliveryDate: '', supplierNotes: '' });
  const [dispatchForm, setDispatchForm] = useState({ carrierName: 'Delhivery Supply Express', trackingNumber: '', supplierInvoiceNumber: '', supplierNotes: '' });
  const [actionLoading, setActionLoading] = useState(false);
  const [notificationMsg, setNotificationMsg] = useState('');

  const loadSupplierData = async () => {
    try {
      setLoading(true);
      const [allSuppliers, allPOs, allProds] = await Promise.all([
        getSuppliers(),
        getPurchases(),
        getProducts(),
      ]);

      // Match supplier by linked supplierId or user email or company name
      let mySupplier = null;
      if (user?.supplierId) {
        mySupplier = allSuppliers.find(s => s._id === user.supplierId || s._id === user.supplierId?._id);
      }
      if (!mySupplier && user?.email) {
        mySupplier = allSuppliers.find(s => s.email?.toLowerCase() === user.email.toLowerCase() || s.userId === user._id);
      }
      if (!mySupplier && (user?.role || '').toLowerCase() !== 'supplier' && allSuppliers.length > 0) {
        // Admin preview fallback only
        mySupplier = allSuppliers[0];
      }

      setCurrentSupplier(mySupplier);

      // Filter POs for this supplier
      const myPOs = mySupplier 
        ? allPOs.filter(p => p.supplierId === mySupplier._id || p.supplierName?.toLowerCase() === (mySupplier.companyName || mySupplier.name)?.toLowerCase())
        : ((user?.role || '').toLowerCase() === 'supplier' ? [] : allPOs);
      
      setPurchases(myPOs);

      // Filter products supplied
      const myProds = mySupplier
        ? allProds.filter(p => p.primarySupplierId === mySupplier._id || (mySupplier.categoriesSupplied && mySupplier.categoriesSupplied.includes(p.category)))
        : ((user?.role || '').toLowerCase() === 'supplier' ? [] : allProds);

      setProducts(myProds);
    } catch (err) {
      console.error('Error loading supplier portal data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSupplierData();
  }, [user]);

  const handleOpenAcknowledge = (po) => {
    setAcknowledgeTarget(po);
    const defaultDate = new Date();
    defaultDate.setDate(defaultDate.getDate() + (currentSupplier?.leadTimeDays || 3));
    setAckForm({
      expectedDeliveryDate: defaultDate.toISOString().split('T')[0],
      supplierNotes: 'Order received and scheduled for dispatch.',
    });
  };

  const handleOpenDispatch = (po) => {
    setDispatchTarget(po);
    setDispatchForm({
      carrierName: 'Delhivery Supply Express',
      trackingNumber: `TRK-${Date.now().toString().slice(-8)}`,
      supplierInvoiceNumber: `SINV-${Date.now().toString().slice(-6)}`,
      supplierNotes: 'Packed in tamper-proof container. Dispatched via express courier.',
    });
  };

  const handleConfirmAcknowledge = async (e) => {
    e.preventDefault();
    if (!acknowledgeTarget) return;
    try {
      setActionLoading(true);
      await acknowledgePurchase(acknowledgeTarget._id, ackForm);
      setAcknowledgeTarget(null);
      setNotificationMsg(`PO #${acknowledgeTarget.purchaseOrderNumber || acknowledgeTarget.poNumber} acknowledged successfully!`);
      setTimeout(() => setNotificationMsg(''), 4000);
      await loadSupplierData();
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDispatch = async (e) => {
    e.preventDefault();
    if (!dispatchTarget) return;
    try {
      setActionLoading(true);
      await dispatchPurchase(dispatchTarget._id, dispatchForm);
      setDispatchTarget(null);
      setNotificationMsg(`Shipment for PO #${dispatchTarget.purchaseOrderNumber || dispatchTarget.poNumber} marked as In Transit!`);
      setTimeout(() => setNotificationMsg(''), 4000);
      await loadSupplierData();
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Metrics
  const totalVolume = purchases.reduce((sum, p) => sum + (p.totalAmount || p.totalCost || 0), 0);
  const pendingSettlement = purchases
    .filter(p => p.paymentStatus !== 'Paid')
    .reduce((sum, p) => sum + (p.totalAmount || p.totalCost || 0), 0);
  const openOrdersCount = purchases.filter(p => p.status === 'Ordered' || p.status === 'Acknowledged').length;
  const inTransitCount = purchases.filter(p => p.status === 'In Transit' || p.status === 'Dispatched').length;

  const filteredPOs = purchases.filter(p => {
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    const matchesSearch = (p.purchaseOrderNumber || p.poNumber || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.items || []).some(i => (i.productName || i.name || '').toLowerCase().includes(search.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="flex flex-col h-full gap-6 select-none">
      
      {/* Top Banner & Supplier Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary/10 via-primary/5 to-card border border-primary/20 p-6 md:p-8 shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-2xl shadow-md shrink-0">
              <Building2 className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {currentSupplier?.companyName || currentSupplier?.name || user?.shopName || 'Supplier Portal'}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold border border-emerald-500/20">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  Verified Vendor Partner
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-3 flex-wrap">
                <span>GSTIN: <strong className="text-foreground">{currentSupplier?.gstin || currentSupplier?.taxId || 'Not set'}</strong></span>
                <span>•</span>
                <span>Payment Terms: <strong className="text-foreground">{currentSupplier?.paymentTerms || 'Not set'}</strong></span>
                <span>•</span>
                <span>SLA Lead Time: <strong className="text-foreground">{currentSupplier?.leadTimeDays || 3} Days</strong></span>
              </p>
            </div>
          </div>

          {/* Supplier Rating / Performance Badge */}
          <div className="flex items-center gap-3 bg-card/80 backdrop-blur-sm border border-border p-3.5 rounded-xl self-start md:self-auto">
            <div className="text-center px-2">
              <span className="text-[10px] uppercase font-bold text-muted-foreground block">Rating</span>
              <span className="text-lg font-extrabold text-amber-500">★ {currentSupplier?.rating ?? '—'}</span>
            </div>
            <div className="h-8 w-px bg-border" />
            <div className="text-center px-2">
              <span className="text-[10px] uppercase font-bold text-muted-foreground block">On-Time Rate</span>
              <span className="text-lg font-extrabold text-emerald-500">{currentSupplier?.onTimeDeliveryRate != null ? `${currentSupplier.onTimeDeliveryRate}%` : 'Not set'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Feedback */}
      {notificationMsg && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-xl text-sm font-medium flex items-center gap-2"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          {notificationMsg}
        </motion.div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border p-5 rounded-xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Awaiting Dispatch</p>
            <h3 className="text-2xl font-bold text-foreground mt-1">{openOrdersCount} POs</h3>
            <p className="text-[11px] text-amber-500 font-medium mt-0.5">Needs vendor acknowledgment</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-card border border-border p-5 rounded-xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">In Transit</p>
            <h3 className="text-2xl font-bold text-foreground mt-1">{inTransitCount} Shipments</h3>
            <p className="text-[11px] text-blue-500 font-medium mt-0.5">En route to RetailMind Hub</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-card border border-border p-5 rounded-xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Fulfilled</p>
            <h3 className="text-2xl font-bold text-foreground mt-1">₹{totalVolume.toLocaleString('en-IN')}</h3>
            <p className="text-[11px] text-emerald-500 font-medium mt-0.5">{purchases.length} total orders</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-card border border-border p-5 rounded-xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pending Settlement</p>
            <h3 className="text-2xl font-bold text-foreground mt-1">₹{pendingSettlement.toLocaleString('en-IN')}</h3>
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Payable under Net 30 terms</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-1">
        <button
          onClick={() => setActiveTab('orders')}
          className={cn(
            "px-4 py-2 text-sm font-semibold rounded-lg transition-all flex items-center gap-2",
            activeTab === 'orders' 
              ? "bg-primary text-primary-foreground shadow-xs" 
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <FileText className="w-4 h-4" />
          Purchase Orders ({purchases.length})
        </button>

        <button
          onClick={() => setActiveTab('catalog')}
          className={cn(
            "px-4 py-2 text-sm font-semibold rounded-lg transition-all flex items-center gap-2",
            activeTab === 'catalog' 
              ? "bg-primary text-primary-foreground shadow-xs" 
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <Package className="w-4 h-4" />
          Supplied Products ({products.length})
        </button>

        <button
          onClick={() => setActiveTab('settlements')}
          className={cn(
            "px-4 py-2 text-sm font-semibold rounded-lg transition-all flex items-center gap-2",
            activeTab === 'settlements' 
              ? "bg-primary text-primary-foreground shadow-xs" 
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <DollarSign className="w-4 h-4" />
          Settlement Ledger
        </button>
      </div>

      {/* Main Tab Content */}
      <div className="flex-1 bg-card border border-border rounded-xl shadow-xs flex flex-col min-h-0 overflow-hidden">
        
        {activeTab === 'orders' && (
          <>
            {/* Filter Bar */}
            <div className="p-4 border-b border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search PO # or item name..."
                  className="w-full pl-9 pr-3 py-1.5 bg-background border border-border rounded-md text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto">
                {['All', 'Ordered', 'Acknowledged', 'In Transit', 'Received'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={cn(
                      "px-3 py-1 text-xs font-semibold rounded-md transition-colors shrink-0",
                      statusFilter === st 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders Table */}
            <div className="flex-1 overflow-auto scrollbar-thin overflow-touch">
              {loading ? (
                <div className="h-full flex items-center justify-center min-h-[300px]">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : filteredPOs.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center min-h-[300px] text-muted-foreground">
                  <FileText className="w-12 h-12 mb-3 opacity-20" />
                  <p className="text-base font-semibold text-foreground">No purchase orders found</p>
                  <p className="text-xs mt-1">Orders sent by the Retail store will show up here.</p>
                </div>
              ) : (
                <table className="w-full min-w-[850px] text-left text-xs">
                  <thead className="text-[10px] text-muted-foreground uppercase bg-muted/50 sticky top-0 z-10 font-bold tracking-wider">
                    <tr>
                      <th className="px-6 py-3.5">PO Number</th>
                      <th className="px-6 py-3.5">Items & Quantities</th>
                      <th className="px-6 py-3.5">Order Amount</th>
                      <th className="px-6 py-3.5">Status & Delivery ETA</th>
                      <th className="px-6 py-3.5">Tracking / Invoice</th>
                      <th className="px-6 py-3.5 text-right">Vendor Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredPOs.map((po) => {
                      const isOrdered = po.status === 'Ordered';
                      const isAcknowledged = po.status === 'Acknowledged';
                      const isInTransit = po.status === 'In Transit';
                      const isReceived = po.status === 'Received';

                      return (
                        <tr key={po._id} className="hover:bg-muted/30 transition-colors group">
                          <td className="px-6 py-4">
                            <div className="font-mono font-bold text-foreground">
                              {po.purchaseOrderNumber || po.poNumber}
                            </div>
                            <span className="text-[10px] text-muted-foreground">
                              {new Date(po.createdAt).toLocaleDateString()}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <div className="space-y-1">
                              {(po.items || []).map((item, idx) => (
                                <div key={idx} className="flex items-center gap-1.5">
                                  <Package className="w-3.5 h-3.5 text-primary shrink-0" />
                                  <span className="font-medium text-foreground">{item.productName || item.name}</span>
                                  <span className="text-muted-foreground font-semibold">× {item.quantity}</span>
                                  <span className="text-[10px] text-muted-foreground">(@ ₹{item.unitCost || item.costPrice})</span>
                                </div>
                              ))}
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <div className="font-bold text-foreground text-sm">
                              ₹{(po.totalAmount || po.totalCost || 0).toLocaleString('en-IN')}
                            </div>
                            <span className={cn(
                              "text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded",
                              po.paymentStatus === 'Paid' ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"
                            )}>
                              {po.paymentStatus || 'Pending'}
                            </span>
                          </td>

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
                                {po.status}
                              </span>
                              {po.expectedDeliveryDate && (
                                <p className="text-[10px] text-muted-foreground">
                                  ETA: {new Date(po.expectedDeliveryDate).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            {po.trackingNumber ? (
                              <div className="text-[11px] space-y-0.5">
                                <p className="font-mono font-medium text-foreground">{po.carrierName || 'Courier'}: {po.trackingNumber}</p>
                                {po.supplierInvoiceNumber && (
                                  <p className="text-[10px] text-muted-foreground">Inv: {po.supplierInvoiceNumber}</p>
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] text-muted-foreground italic">Not yet dispatched</span>
                            )}
                          </td>

                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => setDetailTarget(po)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-border rounded-lg text-xs font-semibold text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-colors"
                                title="View full order details"
                              >
                                <History className="w-3.5 h-3.5" />
                                Details
                              </button>

                              {isOrdered && (
                                <button
                                  onClick={() => handleOpenAcknowledge(po)}
                                  className="px-3 py-1.5 bg-primary text-primary-foreground font-semibold rounded-lg hover:bg-primary/90 transition-all text-xs flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Acknowledge
                                </button>
                              )}

                              {(isOrdered || isAcknowledged) && (
                                <button
                                  onClick={() => handleOpenDispatch(po)}
                                  className="px-3 py-1.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-all text-xs flex items-center gap-1"
                                >
                                  <Truck className="w-3.5 h-3.5" />
                                  Dispatch
                                </button>
                              )}

                              {isReceived && (
                                <span className="text-emerald-500 font-semibold text-xs flex items-center gap-1">
                                  <CheckCircle2 className="w-4 h-4" />
                                  Delivered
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
          </>
        )}

        {/* Supplied Products Catalog Tab */}
        {activeTab === 'catalog' && (
          <div className="p-6 flex-1 overflow-auto scrollbar-thin">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-foreground">Products in Store Inventory</h3>
                <p className="text-xs text-muted-foreground">Live inventory tracking for products provided by your company.</p>
              </div>
              <span className="text-xs px-2.5 py-1 bg-primary/10 text-primary font-bold rounded-lg">
                {products.length} Products Active
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p) => {
                const stock = p.currentStock !== undefined ? p.currentStock : (p.stockQuantity || 0);
                const isLow = stock <= (p.minStockAlertThreshold || p.lowStockThreshold || 10);

                return (
                  <div key={p._id} className="p-4 rounded-xl bg-card border border-border hover:border-primary/40 transition-colors shadow-xs">
                    <div className="flex items-start gap-3">
                      <ProductImage
                        product={p}
                        alt={p.name}
                        className="w-14 h-14 rounded-lg border border-border shrink-0"
                        iconClassName="w-5 h-5"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-bold text-foreground truncate">{p.title || p.name}</h4>
                        <p className="text-[10px] font-mono text-muted-foreground">{p.sku}</p>
                        <div className="flex items-center justify-between mt-2 text-xs">
                          <span className="text-muted-foreground">Supply Cost:</span>
                          <span className="font-bold text-foreground">₹{p.supplierCostPrice || p.costPrice || 0}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs mt-1">
                          <span className="text-muted-foreground">Store Stock:</span>
                          <span className={cn("font-bold px-1.5 py-0.2 rounded text-[10px]", isLow ? "bg-destructive/10 text-destructive" : "bg-emerald-500/10 text-emerald-500")}>
                            {stock} units {isLow && '(Restock Alert)'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Settlements Ledger Tab */}
        {activeTab === 'settlements' && (
          <div className="p-6 flex-1 overflow-auto scrollbar-thin">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-foreground">Payment Settlement Ledger</h3>
                <p className="text-xs text-muted-foreground">Track payouts, pending remittances, and purchase invoices.</p>
              </div>
            </div>

            <div className="overflow-x-auto scrollbar-thin overflow-touch">
              <table className="w-full min-w-[650px] text-left text-xs">
              <thead className="text-[10px] text-muted-foreground uppercase bg-muted/50 font-bold">
                <tr>
                  <th className="px-6 py-3">PO Reference</th>
                  <th className="px-6 py-3">Order Date</th>
                  <th className="px-6 py-3">Gross Value</th>
                  <th className="px-6 py-3">Payment Terms</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {purchases.map((po) => (
                  <tr key={po._id} className="hover:bg-muted/30">
                    <td className="px-6 py-3.5 font-mono font-bold">{po.purchaseOrderNumber || po.poNumber}</td>
                    <td className="px-6 py-3.5 text-muted-foreground">{new Date(po.createdAt).toLocaleDateString()}</td>
                    <td className="px-6 py-3.5 font-bold text-foreground">₹{(po.totalAmount || po.totalCost || 0).toLocaleString('en-IN')}</td>
                    <td className="px-6 py-3.5 text-muted-foreground">{currentSupplier?.paymentTerms || 'Not set'}</td>
                    <td className="px-6 py-3.5">
                      <span className={cn(
                        "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full",
                        po.paymentStatus === 'Paid' ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"
                      )}>
                        {po.paymentStatus || 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}

      </div>

      {/* Acknowledge Modal */}
      <Modal
        isOpen={!!acknowledgeTarget}
        onClose={() => setAcknowledgeTarget(null)}
        title={`Acknowledge PO #${acknowledgeTarget?.purchaseOrderNumber || acknowledgeTarget?.poNumber}`}
        subtitle="Confirm order acceptance and estimated shipping timeframe."
        maxWidth="max-w-md"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => setAcknowledgeTarget(null)}
              className="px-3.5 py-1.5 border border-border rounded-xl text-xs font-semibold hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="acknowledge-po-form"
              disabled={actionLoading}
              className="px-4 py-1.5 bg-primary text-primary-foreground font-semibold rounded-xl text-xs hover:bg-primary/90 transition-colors shadow-xs"
            >
              {actionLoading ? 'Saving...' : 'Confirm Acknowledgment'}
            </button>
          </div>
        }
      >
        <form id="acknowledge-po-form" onSubmit={handleConfirmAcknowledge} className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-muted-foreground uppercase text-[11px]">Estimated Shipping Date (ETA) *</label>
            <input
              type="date"
              required
              value={ackForm.expectedDeliveryDate}
              onChange={(e) => setAckForm({ ...ackForm, expectedDeliveryDate: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-muted-foreground uppercase text-[11px]">Supplier Note to Store Owner</label>
            <textarea
              rows={3}
              value={ackForm.supplierNotes}
              onChange={(e) => setAckForm({ ...ackForm, supplierNotes: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
              placeholder="e.g. Items are packed in warehouse and ready for pickup."
            />
          </div>
        </form>
      </Modal>

      {/* Dispatch Modal */}
      <Modal
        isOpen={!!dispatchTarget}
        onClose={() => setDispatchTarget(null)}
        title={`Dispatch Shipment #${dispatchTarget?.purchaseOrderNumber || dispatchTarget?.poNumber}`}
        subtitle="Log carrier details, tracking AWB, and supplier invoice reference."
        maxWidth="max-w-md"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => setDispatchTarget(null)}
              className="px-3.5 py-1.5 border border-border rounded-xl text-xs font-semibold hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="dispatch-po-form"
              disabled={actionLoading}
              className="px-4 py-1.5 bg-blue-600 text-white font-semibold rounded-xl text-xs hover:bg-blue-700 transition-colors shadow-xs"
            >
              {actionLoading ? 'Dispatching...' : 'Dispatch Shipment'}
            </button>
          </div>
        }
      >
        <form id="dispatch-po-form" onSubmit={handleConfirmDispatch} className="space-y-3.5 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-muted-foreground uppercase text-[11px]">Courier / Carrier Name *</label>
            <input
              type="text"
              required
              value={dispatchForm.carrierName}
              onChange={(e) => setDispatchForm({ ...dispatchForm, carrierName: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="e.g. Delhivery, Blue Dart, DTDC, FedEx"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-muted-foreground uppercase text-[11px]">AWB / Tracking Number *</label>
            <input
              type="text"
              required
              value={dispatchForm.trackingNumber}
              onChange={(e) => setDispatchForm({ ...dispatchForm, trackingNumber: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="e.g. TRK-984021482"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-muted-foreground uppercase text-[11px]">Supplier Invoice # (Tax Invoice)</label>
            <input
              type="text"
              value={dispatchForm.supplierInvoiceNumber}
              onChange={(e) => setDispatchForm({ ...dispatchForm, supplierInvoiceNumber: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="e.g. INV-APEX-2026-901"
            />
          </div>
        </form>
      </Modal>

      {/* Order History Detail Modal */}
      <Modal
        isOpen={!!detailTarget}
        onClose={() => setDetailTarget(null)}
        title={`Purchase Order ${detailTarget?.purchaseOrderNumber || detailTarget?.poNumber || ''}`}
        subtitle={detailTarget ? `Order history for ${detailTarget.supplierName}` : ''}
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
