import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getProducts, getCustomers, createSale, createCustomer, getFestivals, getCategories, getSales } from '../api';
import { Search, Plus, Minus, X, CreditCard, Smartphone, Landmark, Receipt, CheckCircle2, PackageSearch, Users, ShoppingCart, Trash2, ChevronRight, Printer, ArrowLeft, Tag, BadgeIndianRupee, Hash, Phone, User, Building2, Banknote, UserPlus, AlertCircle, Percent, Filter, ArrowUpDown, RotateCcw, History } from 'lucide-react';
import { cn } from '../utils/utils';
import ConfirmModal from '../components/ui/ConfirmModal';
import CustomSelect from '../components/ui/CustomSelect';
import Modal from '../components/ui/Modal';
import OrderDetailView, { OrderStatusBadge } from '../components/orders/OrderDetailView';
import { dateLabel, inr, normalizeSale } from '../utils/orderNormalizers';
import { formatIndianPhone, cleanPhoneDigits } from '../utils/phoneUtils';

export default function Billing() {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('DEFAULT'); // 'DEFAULT' | 'PRICE_ASC' | 'PRICE_DESC' | 'NAME_ASC' | 'STOCK_DESC'
  const [mobileView, setMobileView] = useState('catalog'); // 'catalog' | 'cart'

  // Stage: 'cart' | 'checkout' | 'receipt' | 'history'
  const [stage, setStage] = useState('cart');

  // Modal alert state
  const [showClearCartModal, setShowClearCartModal] = useState(false);
  const [showConfirmBillModal, setShowConfirmBillModal] = useState(false);

  // Checkout form state
  const [selectedCustId, setSelectedCustId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [matchedCustomer, setMatchedCustomer] = useState(null);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [upiId, setUpiId] = useState('');
  const [cardLast4, setCardLast4] = useState('');
  const [cashReceived, setCashReceived] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);

  // Billing history state
  const [historyBills, setHistoryBills] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [historyDetail, setHistoryDetail] = useState(null);

  // Campaign / Promotion state
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [couponInput, setCouponInput] = useState('');

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [prods, custs, fests, cats] = await Promise.all([
          getProducts(),
          getCustomers().catch(() => []),
          getFestivals().catch(() => []),
          getCategories().catch(() => [])
        ]);
        setProducts(prods || []);
        setCustomers(custs || []);
        setCampaigns(fests || []);
        setCategories(cats || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ─── Cart helpers ──────────────────────────────────────────────────────────
  const addToCart = (p) => {
    const stock = p.currentStock !== undefined ? p.currentStock : p.stockQuantity;
    if (stock <= 0) return;
    const price = p.sellingPrice || p.price || 0;
    const existing = cart.find((i) => i.productId === p._id);
    if (existing) {
      if (existing.quantity >= stock) return;
      setCart(cart.map((i) => i.productId === p._id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setCart([...cart, { productId: p._id, name: p.title || p.name, sku: p.sku, price, quantity: 1, maxStock: stock }]);
    }
  };

  const updateQty = (id, qty) => {
    if (qty <= 0) return removeFromCart(id);
    setCart(cart.map((i) => i.productId === id ? { ...i, quantity: Math.min(qty, i.maxStock) } : i));
  };

  const removeFromCart = (id) => setCart(cart.filter((i) => i.productId !== id));
  const clearCart = () => setCart([]);

  // ─── Totals with Campaign Attribution ──────────────────────────────────────
  const subTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  const selectedCampaign = campaigns.find(c => c._id === selectedCampaignId) ||
    (couponInput.trim() ? campaigns.find(c => (c.offers?.couponCode || c.couponCode || '').toLowerCase() === couponInput.trim().toLowerCase()) : null);

  const campaignDiscountPct = selectedCampaign ? (selectedCampaign.offers?.discountValue || selectedCampaign.discountPercentage || 0) : 0;
  const campaignDiscountAmount = Math.round((subTotal * campaignDiscountPct) / 100);
  const taxableAmount = Math.max(0, subTotal - campaignDiscountAmount);
  const taxAmount = Math.round(taxableAmount * 0.18);
  const grandTotal = taxableAmount + taxAmount;
  const cashChange = cashReceived && paymentMode === 'Cash' ? Math.max(0, Number(cashReceived) - grandTotal) : 0;

  // ─── Validation ────────────────────────────────────────────────────────────
  const cleanDigits = cleanPhoneDigits(customerPhone);
  const isPhoneValid = cleanDigits.length === 10;
  const isNameValid = customerName.trim().length > 0 && customerName.trim() !== 'Walk-in Customer';
  const isCustomerValid = isPhoneValid && isNameValid;

  // ─── Phone Number Lookup & Customer handling ────────────────────────────────
  const handlePhoneChange = (phoneVal) => {
    const rawDigits = cleanPhoneDigits(phoneVal);
    const digits = rawDigits.slice(0, 10);
    setCustomerPhone(digits);
    if (digits.length === 10) {
      const found = customers.find((c) => {
        const cDigits = cleanPhoneDigits(c.phone || '');
        return cDigits === digits;
      });
      if (found) {
        setSelectedCustId(found._id);
        setCustomerName(found.name);
        setCustomerEmail(found.email || '');
        setMatchedCustomer(found);
        return;
      }
    }
    setSelectedCustId('');
    setMatchedCustomer(null);
  };

  const handleSelectCustomer = (e) => {
    const id = typeof e === 'object' && e?.target ? e.target.value : e;
    setSelectedCustId(id);
    if (!id) {
      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
      setMatchedCustomer(null);
    } else {
      const found = customers.find((c) => c._id === id);
      if (found) {
        setCustomerName(found.name);
        setCustomerPhone(cleanPhoneDigits(found.phone));
        setCustomerEmail(found.email || '');
        setMatchedCustomer(found);
      }
    }
  };

  // ─── Checkout & Auto-saving Customer ─────────────────────────────────────────
  const handleGenerateBill = async () => {
    if (!isCustomerValid || cart.length === 0 || isProcessing) return;
    try {
      setIsProcessing(true);
      
      let finalCustId = selectedCustId;
      const cleanPhone = cleanDigits;
      const formattedPhone = formatIndianPhone(cleanPhone);
      const nameToSave = customerName.trim();

      // Auto-create customer profile if mobile number entered and doesn't exist yet
      if (!finalCustId && cleanPhone.length === 10) {
        const existing = customers.find((c) => cleanPhoneDigits(c.phone) === cleanPhone);
        if (existing) {
          finalCustId = existing._id;
        } else {
          try {
            const newCust = await createCustomer({
              name: nameToSave,
              phone: formattedPhone,
              email: customerEmail.trim(),
            });
            if (newCust && newCust._id) {
              finalCustId = newCust._id;
              setCustomers((prev) => [newCust, ...prev]);
            }
          } catch (createErr) {
            console.warn('Auto customer creation warning:', createErr);
          }
        }
      }

      const result = await createSale({
        customerName: nameToSave,
        customerPhone: formattedPhone,
        customerEmail: customerEmail.trim(),
        customerId: finalCustId || null,
        items: cart,
        subTotal,
        taxAmount,
        discountAmount: campaignDiscountAmount,
        discountTotal: campaignDiscountAmount,
        grandTotal,
        paymentMode,
        paymentMethod: paymentMode,
        campaignId: selectedCampaign?._id || null,
        couponCode: selectedCampaign?.offers?.couponCode || couponInput.trim(),
      });
      setLastOrder({
        ...result,
        customerName: nameToSave,
        customerPhone: formattedPhone,
        customerEmail: customerEmail.trim(),
        paymentMode,
        items: cart,
        subTotal,
        taxAmount,
        discountAmount: campaignDiscountAmount,
        grandTotal,
        campaignName: selectedCampaign?.festivalName || selectedCampaign?.name || '',
      });
      setShowConfirmBillModal(false);
      setStage('receipt');
      setCart([]);
    } catch (err) {
      alert('Checkout error: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleNewSale = () => {
    setShowConfirmBillModal(false);
    setLastOrder(null);
    setStage('cart');
    setCart([]);
    setSelectedCustId('');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setMatchedCustomer(null);
    setPaymentMode('Cash');
    setUpiId('');
    setCardLast4('');
    setCashReceived('');
  };

  const handleOpenHistory = async () => {
    setStage('history');
    try {
      setHistoryLoading(true);
      const data = await getSales();
      setHistoryBills(data || []);
    } catch (err) {
      console.error('Error loading billing history:', err);
      setHistoryBills([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const historyRows = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return historyBills
      .map(normalizeSale)
      .filter((b) =>
        !q ||
        b.reference.toLowerCase().includes(q) ||
        b.customer.name.toLowerCase().includes(q) ||
        b.customer.phone.includes(q) ||
        b.items.some((i) => i.name.toLowerCase().includes(q))
      );
  }, [historyBills, historySearch]);

  const historyRevenue = useMemo(
    () => historyRows.reduce((s, b) => s + b.totals.grandTotal, 0),
    [historyRows]
  );

  // ─── Filter & Categories Setup ─────────────────────────────────────────────
  const availableCategories = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => {
      const name = c?.name || c?.title;
      if (name && typeof name === 'string' && name.trim()) {
        map.set(name.trim().toLowerCase(), name.trim());
      }
    });
    products.forEach((p) => {
      const c = p.categoryName || (typeof p.category === 'object' ? p.category?.name : p.category);
      if (c && typeof c === 'string' && c.trim()) {
        const key = c.trim().toLowerCase();
        if (!map.has(key)) map.set(key, c.trim());
      }
    });
    return Array.from(map.values()).sort();
  }, [categories, products]);

  const categoryCounts = useMemo(() => {
    const counts = { All: products.length };
    products.forEach((p) => {
      const c = (p.categoryName || (typeof p.category === 'object' ? p.category?.name : p.category) || '').trim();
      if (c) {
        const match = availableCategories.find((cat) => cat.toLowerCase() === c.toLowerCase()) || c;
        counts[match] = (counts[match] || 0) + 1;
      }
    });
    return counts;
  }, [products, availableCategories]);

  const hasActiveFilters = Boolean(search || selectedCategory !== 'All' || sortBy !== 'DEFAULT');

  const handleClearFilters = () => {
    setSearch('');
    setSelectedCategory('All');
    setSortBy('DEFAULT');
  };

  const filteredProducts = useMemo(() => {
    const result = products.filter((p) => {
      const t = (p.title || p.name || '').toLowerCase();
      const s = (p.sku || '').toLowerCase();
      const b = (p.brand || '').toLowerCase();
      const q = search.trim().toLowerCase();
      const matchesSearch = !q || t.includes(q) || s.includes(q) || b.includes(q);

      const pCat = (p.categoryName || (typeof p.category === 'object' ? p.category?.name : p.category) || '').trim();
      const matchesCategory = selectedCategory === 'All' || pCat.toLowerCase() === selectedCategory.trim().toLowerCase();

      return matchesSearch && matchesCategory;
    });

    if (sortBy === 'PRICE_ASC') {
      result.sort((a, b) => (Number(a.sellingPrice || a.price) || 0) - (Number(b.sellingPrice || b.price) || 0));
    } else if (sortBy === 'PRICE_DESC') {
      result.sort((a, b) => (Number(b.sellingPrice || b.price) || 0) - (Number(a.sellingPrice || a.price) || 0));
    } else if (sortBy === 'NAME_ASC') {
      result.sort((a, b) => (a.title || a.name || '').localeCompare(b.title || b.name || ''));
    } else if (sortBy === 'STOCK_DESC') {
      result.sort((a, b) => {
        const sA = Number(a.currentStock !== undefined ? a.currentStock : (a.stockQuantity || 0));
        const sB = Number(b.currentStock !== undefined ? b.currentStock : (b.stockQuantity || 0));
        return sB - sA;
      });
    }

    return result;
  }, [products, search, selectedCategory, sortBy]);

  const paymentMethods = [
    { id: 'Cash',   icon: Banknote,   label: 'Cash',   color: 'emerald' },
    { id: 'UPI',    icon: Smartphone, label: 'UPI',    color: 'blue' },
    { id: 'Card',   icon: CreditCard, label: 'Card',   color: 'purple' },
    { id: 'Credit', icon: Landmark,   label: 'Credit', color: 'amber' },
  ];

  const pmColors = {
    emerald: { active: 'border-emerald-500 bg-emerald-500/10 text-emerald-500' },
    blue:    { active: 'border-blue-500 bg-blue-500/10 text-blue-500' },
    purple:  { active: 'border-purple-500 bg-purple-500/10 text-purple-500' },
    amber:   { active: 'border-amber-500 bg-amber-500/10 text-amber-500' },
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  // ══════════════════════════════════════════════════════════════════════════
  // STAGE: BILLING HISTORY
  // ══════════════════════════════════════════════════════════════════════════
  if (stage === 'history') {
    const detailBill = historyRows.find((b) => b.id === historyDetail) || null;
    const detailRaw = historyBills.find((s) => s._id === historyDetail) || null;
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setStage('cart')}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-card border border-border rounded-xl text-sm font-medium hover:bg-muted transition-colors shadow-xs"
            >
              <ArrowLeft className="w-4 h-4 text-muted-foreground" />
              Back to POS
            </button>
            <div>
              <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
                <History className="w-5 h-5 text-primary" />
                Billing History
              </h2>
              <p className="text-xs text-muted-foreground">
                {historyRows.length} bills · {inr(historyRevenue)} collected
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search bill, customer or item…"
              className="w-full pl-9 pr-3 py-2 bg-background border border-border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
            />
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          {historyLoading ? (
            <div className="h-64 flex items-center justify-center">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : historyRows.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-muted-foreground p-8 text-center">
              <Receipt className="w-12 h-12 mb-3 opacity-20" />
              <p className="text-base font-semibold text-foreground">No bills found</p>
              <p className="text-xs mt-1">
                {historyBills.length ? 'No bill matches this search.' : 'Completed POS checkouts will appear here.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto scrollbar-thin overflow-touch">
              <table className="w-full min-w-[760px] text-xs text-left">
                <thead className="text-[10px] uppercase tracking-wider text-muted-foreground bg-muted/50 sticky top-0 z-10 font-bold">
                  <tr>
                    <th className="px-5 py-3.5">Bill No</th>
                    <th className="px-5 py-3.5">Date &amp; Time</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Items</th>
                    <th className="px-5 py-3.5">Payment</th>
                    <th className="px-5 py-3.5 text-right">Total</th>
                    <th className="px-5 py-3.5 text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {historyRows.map((bill) => (
                    <tr key={bill.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3.5 font-mono font-bold text-foreground">#{bill.reference}</td>
                      <td className="px-5 py-3.5 text-muted-foreground">
                        {dateLabel(bill.date)}
                        <span className="block text-[10px]">
                          {new Date(bill.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-foreground">{bill.customer.name}</p>
                        {bill.customer.phone && (
                          <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3" />
                            {bill.customer.phone}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-muted-foreground">
                          {bill.totals.itemCount} units · {bill.items.length} lines
                        </span>
                        <span className="block text-[10px] text-muted-foreground/80 truncate max-w-[220px]">
                          {bill.items.map((i) => i.name).join(', ')}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <OrderStatusBadge label={bill.payment.mode} tone="bg-blue-500/10 text-blue-500" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span className="font-bold text-foreground text-sm">{inr(bill.totals.grandTotal)}</span>
                        {bill.totals.taxAmount > 0 && (
                          <span className="block text-[10px] text-muted-foreground">
                            incl. {inr(bill.totals.taxAmount)} GST
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => setHistoryDetail(bill.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-border rounded-lg text-xs font-semibold text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-colors"
                          title="View full invoice"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal
          isOpen={!!detailBill}
          onClose={() => setHistoryDetail(null)}
          title={`Bill ${detailBill?.reference || ''}`}
          subtitle={detailBill ? `Invoice detail · ${detailBill.customer.name}` : ''}
          maxWidth="max-w-4xl"
          footer={
            <button
              type="button"
              onClick={() => setHistoryDetail(null)}
              className="px-4 py-2 border border-border rounded-xl text-xs font-semibold hover:bg-muted transition-colors"
            >
              Close
            </button>
          }
        >
          {detailRaw && <OrderDetailView order={detailRaw} kind="sale" />}
        </Modal>
      </motion.div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // STAGE: RECEIPT
  // ══════════════════════════════════════════════════════════════════════════
  if (stage === 'receipt' && lastOrder) {
    const now = new Date();
    const billNo = lastOrder.orderNumber || lastOrder.billNumber || (lastOrder._id ? lastOrder._id.slice(-8).toUpperCase() : 'RM-' + Date.now().toString().slice(-6));
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.97, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="min-h-[80vh] flex flex-col items-center justify-center gap-6 pb-8"
      >
        {/* Navigation / Back header bar */}
        <div className="w-full max-w-2xl flex items-center justify-between print:hidden">
          <button
            onClick={handleNewSale}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-card border border-border rounded-xl text-sm font-medium hover:bg-muted transition-colors shadow-xs"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            Back to Sales &amp; POS
          </button>
        </div>

        {/* Success banner */}
        <div className="w-full max-w-2xl bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 flex items-center gap-3 flex-wrap">
          <motion.div
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}
          >
            <CheckCircle2 className="w-7 h-7 text-emerald-500 shrink-0" />
          </motion.div>
          <div className="flex-1">
            <p className="font-semibold text-emerald-500">Bill Generated Successfully!</p>
            <p className="text-sm text-muted-foreground">Bill #{billNo} · ₹{lastOrder.grandTotal.toLocaleString('en-IN')}</p>
          </div>
          <div className="flex gap-2 ml-auto flex-wrap">
            <button onClick={handleNewSale} className="inline-flex items-center gap-2 px-3.5 py-2 bg-card border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors print:hidden">
              <ArrowLeft className="w-4 h-4" /> Back to POS
            </button>
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 px-3.5 py-2 border border-border bg-card rounded-lg text-sm font-medium hover:bg-muted transition-colors print:hidden">
              <Printer className="w-4 h-4" /> Print
            </button>
            <button onClick={handleNewSale} className="inline-flex items-center gap-2 px-3.5 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors print:hidden">
              <ShoppingCart className="w-4 h-4" /> New Sale
            </button>
          </div>
        </div>

        {/* Receipt card */}
        <div id="bill-receipt" className="w-full max-w-2xl bg-card border border-border rounded-2xl shadow-xl overflow-hidden">
          {/* Header bar */}
          <div className="bg-primary text-primary-foreground p-6 text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Receipt className="w-5 h-5 opacity-70" />
              <h2 className="text-lg font-bold tracking-wider uppercase">RetailMind AI</h2>
            </div>
            <p className="text-xs opacity-60">Tax Invoice / Bill of Supply</p>
            <div className="mt-4 grid grid-cols-3 text-center gap-3">
              <div>
                <p className="text-[10px] opacity-50 uppercase tracking-wider">Bill No</p>
                <p className="text-sm font-bold">#{billNo}</p>
              </div>
              <div>
                <p className="text-[10px] opacity-50 uppercase tracking-wider">Date</p>
                <p className="text-sm font-bold">{now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
              </div>
              <div>
                <p className="text-[10px] opacity-50 uppercase tracking-wider">Time</p>
                <p className="text-sm font-bold">{now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Customer + Payment row */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-border">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1"><User className="w-3 h-3"/>Customer</p>
                <p className="font-semibold text-foreground">{lastOrder.customerName}</p>
                {lastOrder.customerPhone && (
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5"><Phone className="w-3 h-3"/>{lastOrder.customerPhone}</p>
                )}
                {lastOrder.customerEmail && <p className="text-sm text-muted-foreground mt-0.5">{lastOrder.customerEmail}</p>}
              </div>
              <div className="sm:text-right">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">Payment</p>
                <span className={cn('inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border',
                  lastOrder.paymentMode === 'Cash'   ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                  lastOrder.paymentMode === 'UPI'    ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' :
                  lastOrder.paymentMode === 'Card'   ? 'bg-purple-500/10 text-purple-500 border-purple-500/20' :
                                                       'bg-amber-500/10 text-amber-500 border-amber-500/20'
                )}>
                  {lastOrder.paymentMode === 'Cash'   ? <Banknote className="w-3 h-3"/> :
                   lastOrder.paymentMode === 'UPI'    ? <Smartphone className="w-3 h-3"/> :
                   lastOrder.paymentMode === 'Card'   ? <CreditCard className="w-3 h-3"/> : <Landmark className="w-3 h-3"/>}
                  Paid via {lastOrder.paymentMode}
                </span>
              </div>
            </div>

            {/* Items table */}
            <div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
                    <th className="text-left pb-2.5 font-semibold">#</th>
                    <th className="text-left pb-2.5 font-semibold">Item</th>
                    <th className="text-center pb-2.5 font-semibold">Qty</th>
                    <th className="text-right pb-2.5 font-semibold">Rate</th>
                    <th className="text-right pb-2.5 font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {lastOrder.items.map((item, idx) => (
                    <tr key={item.productId}>
                      <td className="py-3 text-muted-foreground text-xs">{idx + 1}</td>
                      <td className="py-3">
                        <p className="font-medium text-foreground">{item.name}</p>
                        {item.sku && <p className="text-[10px] text-muted-foreground uppercase mt-0.5">{item.sku}</p>}
                      </td>
                      <td className="py-3 text-center text-muted-foreground">{item.quantity}</td>
                      <td className="py-3 text-right text-muted-foreground">₹{item.price.toLocaleString('en-IN')}</td>
                      <td className="py-3 text-right font-semibold text-foreground">₹{(item.price * item.quantity).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals block */}
            <div className="border-t border-border pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal ({lastOrder.items.reduce((s, i) => s + i.quantity, 0)} items)</span>
                <span className="font-medium">₹{lastOrder.subTotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">GST @ 18%</span>
                <span className="font-medium">₹{lastOrder.taxAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-border mt-1">
                <span className="font-bold text-base">Grand Total</span>
                <span className="text-3xl font-bold text-primary">₹{lastOrder.grandTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Thank you footer */}
            <div className="text-center pt-4 border-t border-border/50">
              <p className="text-sm font-medium text-foreground">Thank you for your purchase! 🙏</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Powered by RetailMind AI</p>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // STAGE: CART (main view — always rendered)
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div className="h-auto lg:h-[calc(100vh-8rem)] flex flex-col gap-0 pb-12 lg:pb-0">
      {/* Mobile Switcher Tab (< lg) */}
      <div className="flex lg:hidden items-center p-1 bg-muted/60 rounded-xl border border-border mb-3 shrink-0">
        <button
          type="button"
          onClick={() => setMobileView('catalog')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all",
            mobileView === 'catalog'
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <PackageSearch className="w-3.5 h-3.5" />
          Catalog ({filteredProducts.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileView('cart')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all",
            mobileView === 'cart'
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          Cart ({cartCount})
          {cartCount > 0 && (
            <span className="text-primary font-extrabold ml-1">₹{grandTotal.toLocaleString('en-IN')}</span>
          )}
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">

        {/* ── LEFT: Product Catalog ────────────────────────────────────── */}
        <div className={cn(
          "lg:col-span-7 xl:col-span-8 flex flex-col gap-3 min-h-[480px] lg:min-h-0 bg-card border border-border rounded-xl shadow-sm p-3 sm:p-4",
          mobileView !== 'catalog' && "hidden lg:flex"
        )}>
          {/* ── Filter Controls ── */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search products by name or SKU…"
                className="w-full pl-9 pr-8 py-2 bg-background border border-border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 transition-shadow"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded-full hover:bg-muted"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              onClick={handleOpenHistory}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-card border border-border rounded-lg text-xs font-semibold text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-colors shrink-0"
              title="View all past bills"
            >
              <History className="w-3.5 h-3.5" />
              Billing History
            </button>

            {/* Category Filter Dropdown */}
            <CustomSelect
              value={selectedCategory}
              onChange={setSelectedCategory}
              icon={Filter}
              size="sm"
              className="min-w-[165px]"
              options={[
                { value: 'All', label: `All Categories (${products.length})` },
                ...availableCategories.map((cat) => ({
                  value: cat,
                  label: `${cat} (${categoryCounts[cat] || 0})`,
                })),
              ]}
            />

            {/* Sort By Dropdown */}
            <CustomSelect
              value={sortBy}
              onChange={setSortBy}
              icon={ArrowUpDown}
              size="sm"
              className="min-w-[140px]"
              options={[
                { value: 'DEFAULT', label: 'Sort: Default' },
                { value: 'PRICE_ASC', label: 'Price: Low to High' },
                { value: 'PRICE_DESC', label: 'Price: High to Low' },
                { value: 'NAME_ASC', label: 'Name: A to Z' },
                { value: 'STOCK_DESC', label: 'Stock: High to Low' },
              ]}
            />

            {/* Clear / Reset Filters button */}
            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-lg transition-colors shrink-0"
                title="Reset all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-thin pr-1">
            {loading ? (
              <div className="h-full flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-8 text-center">
                <PackageSearch className="w-12 h-12 mb-3 opacity-20" />
                <p className="text-sm font-semibold text-foreground">No products match your filters</p>
                <p className="text-xs text-muted-foreground mt-1">Try changing category, stock status, or search keywords.</p>
                {hasActiveFilters && (
                  <button
                    onClick={handleClearFilters}
                    className="mt-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-xs font-semibold transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset All Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                {filteredProducts.map((p) => {
                  const title = p.title || p.name;
                  const price = p.sellingPrice || p.price || 0;
                  const stock = p.currentStock !== undefined ? p.currentStock : p.stockQuantity;
                  const img = (p.images && p.images.length > 0) ? p.images[0] : (p.imageUrl || '');
                  const inStock = stock > 0;
                  const inCart = cart.find((i) => i.productId === p._id);

                  return (
                    <div
                      key={p._id}
                      onClick={() => inStock && addToCart(p)}
                      className={cn(
                        'group relative flex flex-col rounded-xl border bg-background overflow-hidden transition-all duration-200',
                        inStock ? 'cursor-pointer hover:border-primary hover:shadow-md' : 'opacity-50 cursor-not-allowed',
                        inCart ? 'border-primary ring-1 ring-primary/30' : 'border-border'
                      )}
                    >
                      {inCart && (
                        <div className="absolute top-2 left-2 z-10 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-md shadow">
                          ×{inCart.quantity}
                        </div>
                      )}
                      {inStock && stock <= 5 && (
                        <div className="absolute top-2 right-2 z-10 bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow">
                          {stock} left
                        </div>
                      )}
                      <div className="aspect-square bg-muted relative overflow-hidden">
                        {img ? (
                          <img src={img} alt={title} className={cn('w-full h-full object-cover transition-transform duration-300', inStock && 'group-hover:scale-105')} onError={(e) => { e.target.style.display = 'none'; }} />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Tag className="w-8 h-8 text-muted-foreground/30" />
                          </div>
                        )}
                        {!inStock && (
                          <div className="absolute inset-0 bg-background/80 flex items-center justify-center backdrop-blur-[2px]">
                            <span className="bg-destructive text-destructive-foreground text-xs font-bold px-2 py-1 rounded shadow">Out of Stock</span>
                          </div>
                        )}
                      </div>
                      <div className="p-2.5 flex flex-col flex-1">
                        <h4 className="text-sm font-medium line-clamp-2 leading-tight mb-1">{title}</h4>
                        <p className="text-[10px] text-muted-foreground uppercase mb-1">{p.sku}</p>
                        <p className="font-bold text-primary mt-auto">₹{price.toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: Cart Panel ────────────────────────────────────────── */}
        <div className={cn(
          "lg:col-span-5 xl:col-span-4 flex flex-col min-h-[480px] lg:min-h-0 bg-card border border-border rounded-xl shadow-sm",
          mobileView !== 'cart' && "hidden lg:flex"
        )}>
          {/* Cart header */}
          <div className="p-4 border-b border-border bg-muted/30 shrink-0 flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-muted-foreground" />
              Cart
              {cartCount > 0 && (
                <span className="bg-primary text-primary-foreground text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </h3>
            {cart.length > 0 && (
              <button onClick={() => setShowClearCartModal(true)} className="flex items-center gap-1 text-xs text-destructive hover:text-destructive/80 transition-colors">
                <Trash2 className="w-3.5 h-3.5" /> Clear All
              </button>
            )}
          </div>

          {/* Cart items */}
          <div className="flex-1 overflow-y-auto scrollbar-thin p-4">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground/50 select-none gap-2">
                <ShoppingCart className="w-14 h-14" />
                <p className="text-sm font-medium">Your cart is empty</p>
                <p className="text-xs text-center">Click products from the catalog to add them here</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <AnimatePresence initial={false}>
                  {cart.map((item) => (
                    <motion.div 
                      layout
                      initial={{ opacity: 0, scale: 0.96, y: 6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, x: 10, transition: { duration: 0.15 } }}
                      key={item.productId} 
                      className="flex items-center gap-3 bg-background border border-border rounded-xl p-3 group hover:border-primary/30 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <h5 className="text-sm font-semibold truncate leading-tight">{item.name}</h5>
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Hash className="w-2.5 h-2.5" />{item.sku}
                        </p>
                        <p className="text-xs text-primary font-semibold mt-1">₹{item.price.toLocaleString('en-IN')} ea.</p>
                      </div>
                      {/* Qty controls */}
                      <div className="flex items-center gap-1 bg-muted/60 rounded-lg p-0.5 border border-border/50 shrink-0">
                        <button onClick={() => updateQty(item.productId, item.quantity - 1)} className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-background hover:text-destructive transition-colors cursor-pointer">
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                        <button onClick={() => updateQty(item.productId, item.quantity + 1)} disabled={item.quantity >= item.maxStock} className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-background hover:text-primary transition-colors disabled:opacity-40 cursor-pointer">
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      {/* Line total */}
                      <div className="text-right shrink-0 w-16">
                        <p className="text-sm font-bold">₹{(item.price * item.quantity).toLocaleString('en-IN')}</p>
                      </div>
                      {/* Remove */}
                      <button onClick={() => removeFromCart(item.productId)} className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0 cursor-pointer" title="Remove item">
                        <X className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Cart footer — totals + proceed */}
          <div className="p-4 border-t border-border bg-muted/10 shrink-0 space-y-3">
            {/* Active Campaign / Coupon Selector */}
            {campaigns.length > 0 && (
              <div className="p-2.5 rounded-lg border border-primary/20 bg-primary/5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-primary">
                  <span className="flex items-center gap-1"><Tag className="w-3 h-3" /> Active Campaign</span>
                  {selectedCampaign && <span className="text-[11px] font-bold text-emerald-400">-{campaignDiscountPct}% OFF</span>}
                </div>
                <CustomSelect
                  className="w-full"
                  value={selectedCampaignId}
                  onChange={(val) => {
                    setSelectedCampaignId(val);
                    setCouponInput('');
                  }}
                  options={[
                    { value: '', label: 'None (Standard Pricing)' },
                    ...campaigns.map((c) => ({
                      value: c._id,
                      label: `${c.festivalName || c.name} (${c.offers?.discountValue || c.discountPercentage || 15}% OFF)`,
                    })),
                  ]}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal ({cartCount} items)</span>
                <span className="font-medium">₹{subTotal.toLocaleString('en-IN')}</span>
              </div>
              {campaignDiscountAmount > 0 && (
                <div className="flex justify-between text-sm text-emerald-400 font-medium">
                  <span className="flex items-center gap-1"><Percent className="w-3 h-3" /> Campaign Discount</span>
                  <span>-₹{campaignDiscountAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">GST (18%)</span>
                <span className="font-medium">₹{taxAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between items-center pt-2.5 border-t border-border">
                <span className="font-bold">Grand Total</span>
                <span className="text-2xl font-bold text-primary tracking-tight">₹{grandTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              disabled={cart.length === 0}
              onClick={() => setStage('checkout')}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm active:scale-[0.98] text-sm"
            >
              <ChevronRight className="w-5 h-5" />
              Proceed to Checkout
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Floating Review Cart Bar */}
      {mobileView === 'catalog' && cart.length > 0 && (
        <div className="lg:hidden sticky bottom-2 left-0 right-0 z-20 mt-4 p-3 bg-card/95 backdrop-blur-md border border-primary/30 rounded-2xl shadow-xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs">
              {cartCount}
            </div>
            <div>
              <p className="text-xs font-bold text-foreground">₹{grandTotal.toLocaleString('en-IN')}</p>
              <p className="text-[10px] text-muted-foreground">{cart.length} item types in cart</p>
            </div>
          </div>
          <button
            onClick={() => setMobileView('cart')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground font-bold text-xs rounded-xl shadow-md active:scale-95 cursor-pointer"
          >
            Review Cart
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          CHECKOUT MODAL
      ══════════════════════════════════════════════════════════════════ */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {stage === 'checkout' && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 bg-background/80 backdrop-blur-sm" 
                onClick={() => setStage('cart')} 
              />

              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="relative bg-card w-full max-w-lg rounded-2xl border border-border shadow-2xl flex flex-col max-h-[88vh] z-10 overflow-hidden"
              >
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-border shrink-0">
              <div className="flex items-center gap-3">
                <button onClick={() => setStage('cart')} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                  <ArrowLeft className="w-4 h-4 text-muted-foreground" />
                </button>
                <div>
                  <h2 className="text-lg font-bold">Checkout</h2>
                  <p className="text-xs text-muted-foreground">{cartCount} item{cartCount !== 1 ? 's' : ''} · ₹{grandTotal.toLocaleString('en-IN')}</p>
                </div>
              </div>
              <button onClick={() => setStage('cart')} className="p-2 hover:bg-muted rounded-full transition-colors">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <div className="overflow-y-auto scrollbar-thin flex-1 p-5 space-y-6">

              {/* Order summary */}
              <div className="bg-muted/30 border border-border rounded-xl p-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <ShoppingCart className="w-3.5 h-3.5" /> Order Summary
                </p>
                <div className="space-y-2 max-h-36 overflow-y-auto scrollbar-thin">
                  {cart.map((item) => (
                    <div key={item.productId} className="flex justify-between text-sm">
                      <span className="text-foreground truncate flex-1 pr-2">
                        {item.name} <span className="text-muted-foreground">×{item.quantity}</span>
                      </span>
                      <span className="font-semibold shrink-0">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-border mt-3 pt-3 space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>GST (18%)</span>
                    <span>₹{taxAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>Grand Total</span>
                    <span className="text-primary">₹{grandTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* Customer Details */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 mb-1">
                  <Users className="w-3.5 h-3.5 text-primary" /> Customer Details
                </p>

                {/* Select Existing Customer Dropdown */}
                {customers.length > 0 && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">Select Saved Customer Profile</label>
                    <CustomSelect
                      className="w-full"
                      icon={Building2}
                      value={selectedCustId}
                      onChange={(val) => {
                        setSelectedCustId(val);
                        const found = customers.find((c) => c._id === val);
                        if (found) {
                          setCustomerName(found.name);
                          setCustomerPhone((found.phone || '').replace(/\D/g, '').slice(-10));
                          setCustomerEmail(found.email || '');
                          setMatchedCustomer(found);
                        } else {
                          setSelectedCustId('');
                          setMatchedCustomer(null);
                        }
                      }}
                      placeholder="-- Select Existing Customer (Optional) --"
                      options={[
                        { value: '', label: '-- Select Existing Customer (Optional) --' },
                        ...customers.map((c) => ({
                          value: c._id,
                          label: `${c.name} (${formatIndianPhone(c.phone) || c.phone || 'No phone'})`,
                        })),
                      ]}
                    />
                  </div>
                )}

                {/* Mobile Number input */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-medium text-muted-foreground">Mobile Number (10 Digits Required)</label>
                    {cleanDigits.length > 0 && cleanDigits.length < 10 && (
                      <span className="text-[10px] text-amber-500 font-semibold">{cleanDigits.length}/10 digits</span>
                    )}
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="Enter 10-digit mobile number…"
                      value={customerPhone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 bg-background text-foreground border border-border rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                </div>

                {/* Customer Recognition / Auto-Save Indicator */}
                {matchedCustomer ? (
                  <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-lg animate-in fade-in duration-150">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                    Registered Account: {matchedCustomer.name} ({matchedCustomer.loyaltyPoints || 0} pts)
                  </div>
                ) : cleanDigits.length === 10 ? (
                  <div className="text-xs text-blue-600 dark:text-blue-400 font-semibold flex items-center gap-1.5 bg-blue-500/10 border border-blue-500/20 px-3 py-2 rounded-lg animate-in fade-in duration-150">
                    <UserPlus className="w-4 h-4 shrink-0 text-blue-500" />
                    New 10-Digit Mobile Number — Profile will be saved automatically
                  </div>
                ) : null}

                {/* Customer Name Input */}
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">Customer Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Customer Name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 bg-background text-foreground border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <BadgeIndianRupee className="w-3.5 h-3.5" /> Payment Method
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                  {paymentMethods.map((m) => {
                    const isActive = paymentMode === m.id;
                    const cols = pmColors[m.color];
                    return (
                      <button
                        key={m.id}
                        onClick={() => setPaymentMode(m.id)}
                        className={cn(
                          'flex flex-col items-center gap-2 py-3.5 rounded-xl border-2 text-xs font-semibold transition-all',
                          isActive ? cols.active : 'border-border bg-background text-muted-foreground hover:bg-muted'
                        )}
                      >
                        <m.icon className="w-5 h-5" />
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                {paymentMode === 'UPI' && (
                  <div className="relative">
                    <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <input
                      type="text"
                      placeholder="UPI ID (e.g. customer@upi)"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-background border border-blue-500/40 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    />
                  </div>
                )}
                {paymentMode === 'Card' && (
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="Last 4 digits of card (optional)"
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, ''))}
                      className="w-full pl-9 pr-4 py-2.5 bg-background border border-purple-500/40 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                )}
                {paymentMode === 'Cash' && (
                  <div className="space-y-2">
                    <div className="relative">
                      <Banknote className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                      <input
                        type="number"
                        placeholder={`Cash received (min ₹${grandTotal})`}
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value)}
                        min={grandTotal}
                        className="w-full pl-9 pr-4 py-2.5 bg-background border border-emerald-500/40 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                      />
                    </div>
                    {cashReceived && Number(cashReceived) >= grandTotal && (
                      <div className="flex justify-between items-center bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-4 py-2.5">
                        <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">Change to return</span>
                        <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">₹{cashChange.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                  </div>
                )}
                {paymentMode === 'Credit' && (
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-3">
                    <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">Credit Sale</p>
                    <p className="text-xs text-amber-600/80 dark:text-amber-400/80 mt-0.5">Amount will be added to the customer's credit account.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-border shrink-0 bg-muted/10 space-y-3">
              {!isCustomerValid && (
                <div className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 px-3.5 py-2.5 rounded-xl animate-in fade-in duration-150">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>Customer details required: Please enter a 10-digit mobile number &amp; customer name to generate bill.</span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Amount to Collect</span>
                <span className="text-2xl font-bold text-primary">₹{grandTotal.toLocaleString('en-IN')}</span>
              </div>
              <button
                disabled={isProcessing || !isCustomerValid}
                onClick={() => {
                  if (!isCustomerValid || cart.length === 0 || isProcessing) return;
                  setShowConfirmBillModal(true);
                }}
                className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm active:scale-[0.98] cursor-pointer"
              >
                <Receipt className="w-5 h-5" />
                Generate Bill
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )}

      {/* ══════════════════════════════════════════════════════════════════
          CONFIRM BILL GENERATION MODAL
      ══════════════════════════════════════════════════════════════════ */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
        {showConfirmBillModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 bg-background/80 backdrop-blur-sm"
              onClick={() => !isProcessing && setShowConfirmBillModal(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-[calc(100vw-2rem)] sm:w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-border/60">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl border flex items-center justify-center shrink-0 bg-primary/10 text-primary border-primary/20">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">Confirm Bill Generation</h3>
                    <p className="text-xs text-muted-foreground">Verify transaction details before finalizing</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setShowConfirmBillModal(false)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Content Body */}
              <div className="p-5 overflow-y-auto scrollbar-thin space-y-4">
                {/* Total Amount Card */}
                <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 text-center">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Total Bill Amount</span>
                  <span className="text-3xl font-extrabold text-primary">₹{grandTotal.toLocaleString('en-IN')}</span>
                </div>

                {/* Details Breakdown */}
                <div className="bg-muted/30 border border-border/60 rounded-xl p-3.5 space-y-2.5 text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-border/40">
                    <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                      <User className="w-3.5 h-3.5 text-primary" /> Customer
                    </span>
                    <span className="font-semibold text-foreground text-right truncate max-w-[200px]">
                      {customerName}
                    </span>
                  </div>

                  <div className="flex justify-between items-center py-1 border-b border-border/40">
                    <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                      <Phone className="w-3.5 h-3.5 text-primary" /> Mobile
                    </span>
                    <span className="font-mono font-medium text-foreground">
                      +91 {cleanPhoneDigits}
                    </span>
                  </div>

                  <div className="flex justify-between items-center py-1 border-b border-border/40">
                    <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                      <ShoppingCart className="w-3.5 h-3.5 text-primary" /> Items
                    </span>
                    <span className="font-medium text-foreground">
                      {cartCount} item{cartCount !== 1 ? 's' : ''} ({cart.length} unique)
                    </span>
                  </div>

                  <div className="flex justify-between items-center py-1">
                    <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                      <BadgeIndianRupee className="w-3.5 h-3.5 text-primary" /> Payment Tender
                    </span>
                    <span className={cn(
                      "font-bold px-2 py-0.5 rounded-full text-[11px]",
                      paymentMode === 'Cash' ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" :
                      paymentMode === 'UPI' ? "bg-blue-500/10 text-blue-500 border border-blue-500/20" :
                      paymentMode === 'Card' ? "bg-purple-500/10 text-purple-500 border border-purple-500/20" :
                      "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                    )}>
                      {paymentMode}
                    </span>
                  </div>

                  {paymentMode === 'Cash' && cashReceived && Number(cashReceived) >= grandTotal && (
                    <div className="mt-2 pt-2 border-t border-border/40 grid grid-cols-2 gap-2">
                      <div className="bg-background/80 p-2 rounded-lg border border-border/50">
                        <span className="text-[10px] text-muted-foreground block">Cash Given</span>
                        <span className="font-semibold text-foreground">₹{Number(cashReceived).toLocaleString('en-IN')}</span>
                      </div>
                      <div className="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20">
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block font-medium">Change Due</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">₹{cashChange.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  )}

                  {paymentMode === 'UPI' && upiId && (
                    <div className="mt-2 pt-2 border-t border-border/40 flex justify-between items-center">
                      <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                        <Smartphone className="w-3.5 h-3.5 text-blue-500" /> UPI ID
                      </span>
                      <span className="font-mono text-foreground">{upiId}</span>
                    </div>
                  )}

                  {paymentMode === 'Card' && cardLast4 && (
                    <div className="mt-2 pt-2 border-t border-border/40 flex justify-between items-center">
                      <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                        <CreditCard className="w-3.5 h-3.5 text-purple-500" /> Card Last 4
                      </span>
                      <span className="font-mono text-foreground">•••• {cardLast4}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 p-3 bg-muted/40 border border-border/50 rounded-xl text-muted-foreground text-[11px] leading-relaxed">
                  <AlertCircle className="w-4 h-4 text-primary shrink-0" />
                  <span>Confirming will immediately finalize the order, update customer loyalty ledger, and deduct inventory.</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 p-4 border-t border-border/60 bg-muted/20">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setShowConfirmBillModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Back to Edit
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleGenerateBill}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground text-xs font-bold rounded-xl hover:bg-primary/90 transition-all shadow-sm active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                      Generating Bill…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Confirm &amp; Generate Bill
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
        </AnimatePresence>,
        document.body
      )}

      {/* Clear Cart Confirmation Modal Alert */}
      <ConfirmModal
        isOpen={showClearCartModal}
        onClose={() => setShowClearCartModal(false)}
        onConfirm={() => {
          clearCart();
          setShowClearCartModal(false);
        }}
        title="Clear Cart Items"
        message="Are you sure you want to remove all products from your current POS billing cart?"
        confirmText="Yes, Clear Cart"
        cancelText="Cancel"
        variant="warning"
      />
    </div>
  );
}