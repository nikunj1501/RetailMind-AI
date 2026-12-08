import React, { useState, useEffect, useMemo } from 'react';
import { getCustomers, getCustomerHistory, createCustomer, updateCustomer, deleteCustomer, getSales } from '../api';
import { 
  Users, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Mail, 
  Phone, 
  Star, 
  X, 
  Crown,
  ArrowUpDown,
  RotateCcw,
  History,
  ArrowLeft,
  Receipt,
  ShoppingBag,
  CalendarClock
} from 'lucide-react';
import CustomSelect from '../components/ui/CustomSelect';
import Modal from '../components/ui/Modal';
import OrderDetailView, { OrderStatusBadge } from '../components/orders/OrderDetailView';
import { dateLabel, inr, salesSummary } from '../utils/orderNormalizers';
import { formatIndianPhone, formatPhoneInput } from '../utils/phoneUtils';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL'); // 'ALL' | 'VIP' | 'HIGH_SPEND' | 'FREQUENT' | 'NEW'
  const [sortBy, setSortBy] = useState('SPEND_DESC'); // 'SPEND_DESC' | 'POINTS_DESC' | 'NAME_ASC'

  // Purchase history state
  const [historyCustomer, setHistoryCustomer] = useState(null);
  const [historyBills, setHistoryBills] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyBillId, setHistoryBillId] = useState(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    membership: 'Standard',
    customerType: 'Retail Walk-in',
    city: '',
    address: '',
    gstin: '',
    loyaltyPoints: 50,
    totalSpent: 0,
    notes: '',
  });

  const fetchCusts = async () => {
    try {
      setLoading(true);
      const data = await getCustomers();
      setCustomers(data);
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCusts();
  }, []);

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      name: '',
      phone: '',
      email: '',
      membership: 'Standard',
      customerType: 'Retail Walk-in',
      city: '',
      address: '',
      gstin: '',
      loyaltyPoints: 50,
      totalSpent: 0,
      notes: '',
    });
    setShowModal(true);
  };

  const handleOpenEdit = (c) => {
    setEditingId(c._id);
    const addr = typeof c.address === 'string' ? c.address : (c.address?.city || '');
    setForm({
      name: c.name || '',
      phone: formatIndianPhone(c.phone) || '',
      email: c.email || '',
      membership: c.membership || 'Standard',
      customerType: c.customerType || 'Retail Walk-in',
      city: c.city || (typeof c.address === 'object' ? c.address?.city : '') || '',
      address: addr || '',
      gstin: c.gstin || '',
      loyaltyPoints: c.loyaltyPoints || 0,
      totalSpent: c.totalSpent || 0,
      notes: c.notes || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this customer profile permanently?')) {
      try {
        await deleteCustomer(id);
        setCustomers(customers.filter((c) => c._id !== id));
      } catch (err) {
        alert('Error deleting customer: ' + err.message);
      }
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        phone: formatIndianPhone(form.phone),
        loyaltyPoints: Number(form.loyaltyPoints) || 0,
        totalSpent: Number(form.totalSpent) || 0,
        address: form.address || form.city,
      };
      if (editingId) {
        const updated = await updateCustomer(editingId, payload);
        setCustomers(customers.map((c) => (c._id === editingId ? updated : c)));
      } else {
        const created = await createCustomer(payload);
        setCustomers([created, ...customers]);
      }
      setShowModal(false);
    } catch (err) {
      alert('Error saving customer: ' + err.message);
    }
  };

  const handleOpenHistory = async (c) => {
    setHistoryCustomer(c);
    setHistoryBillId(null);
    setHistoryBills([]);
    try {
      setHistoryLoading(true);
      let bills = [];
      if (c._id) {
        try {
          const res = await getCustomerHistory(c._id);
          bills = res.sales || [];
        } catch {
          // Fallback to getSales if getCustomerHistory fails
          const params = { customerId: c._id };
          if (c.phone) params.customerPhone = c.phone;
          bills = await getSales(params);
        }
      } else {
        const params = {};
        if (c.phone) params.customerPhone = c.phone;
        bills = await getSales(params);
      }
      setHistoryBills(bills || []);
    } catch (err) {
      console.error('Error fetching customer purchase history:', err);
      setHistoryBills([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleCloseHistory = () => {
    setHistoryCustomer(null);
    setHistoryBillId(null);
  };

  const historySummary = useMemo(() => salesSummary(historyBills), [historyBills]);

  const activeBill = historyBills.find((s) => String(s._id) === String(historyBillId));

  const tierCounts = useMemo(() => {
    let vip = 0;
    let highSpend = 0;
    let frequent = 0;
    let newCust = 0;

    customers.forEach((c) => {
      const pts = Number(c.loyaltyPoints) || 0;
      const spent = Number(c.totalSpent) || 0;
      if (pts >= 100 || spent >= 5000) vip++;
      if (spent >= 2000) highSpend++;
      if (pts > 0) frequent++;
      if (spent <= 0 && pts <= 0) newCust++;
    });

    return { total: customers.length, vip, highSpend, frequent, newCust };
  }, [customers]);

  const hasActiveFilters = search || tierFilter !== 'ALL' || sortBy !== 'SPEND_DESC';

  const handleClearFilters = () => {
    setSearch('');
    setTierFilter('ALL');
    setSortBy('SPEND_DESC');
  };

  const filtered = useMemo(() => {
    let list = customers.filter((c) => {
      const q = search.toLowerCase();
      const cleanQ = q.replace(/\D/g, '');
      const cleanPhone = (c.phone || '').replace(/\D/g, '');
      const matchesPhone = (c.phone || '').toLowerCase().includes(q) || (cleanQ.length >= 3 && cleanPhone.includes(cleanQ));
      const matchesSearch = !q || (c.name || '').toLowerCase().includes(q) || matchesPhone || (c.email || '').toLowerCase().includes(q);

      const pts = Number(c.loyaltyPoints) || 0;
      const spent = Number(c.totalSpent) || 0;

      let matchesTier = true;
      if (tierFilter === 'VIP') {
        matchesTier = pts >= 100 || spent >= 5000;
      } else if (tierFilter === 'HIGH_SPEND') {
        matchesTier = spent >= 2000;
      } else if (tierFilter === 'FREQUENT') {
        matchesTier = pts > 0;
      } else if (tierFilter === 'NEW') {
        matchesTier = spent <= 0 && pts <= 0;
      }

      return matchesSearch && matchesTier;
    });

    if (sortBy === 'SPEND_DESC') {
      list.sort((a, b) => (Number(b.totalSpent) || 0) - (Number(a.totalSpent) || 0));
    } else if (sortBy === 'POINTS_DESC') {
      list.sort((a, b) => (Number(b.loyaltyPoints) || 0) - (Number(a.loyaltyPoints) || 0));
    } else if (sortBy === 'NAME_ASC') {
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }

    return list;
  }, [customers, search, tierFilter, sortBy]);

  return (
    <div className="flex flex-col h-full gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight">Customer Relationships</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
              {filtered.length} of {customers.length} Profiles
            </span>
          </div>
          <p className="text-sm text-muted-foreground">Directory of registered customers saved automatically via checkout.</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium text-sm rounded-lg hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      <div className="flex-1 bg-card border border-border rounded-xl shadow-sm flex flex-col min-h-0 overflow-hidden">
        {/* Search & Tier Filter Bar */}
        <div className="p-3 border-b border-border bg-muted/20 flex flex-col gap-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by name, phone, or email..."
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

            <div className="flex flex-wrap items-center gap-2">
              {/* Customer Segment Dropdown */}
              <CustomSelect
                value={tierFilter}
                onChange={setTierFilter}
                icon={Crown}
                className="min-w-[185px]"
                options={[
                  { value: 'ALL', label: `All Customers (${tierCounts.total})` },
                  { value: 'VIP', label: `VIP Club (${tierCounts.vip})` },
                  { value: 'HIGH_SPEND', label: `High Spenders (${tierCounts.highSpend})` },
                  { value: 'FREQUENT', label: `Loyalty Members (${tierCounts.frequent})` },
                  { value: 'NEW', label: `New Shoppers (${tierCounts.newCust})` },
                ]}
              />

              <CustomSelect
                value={sortBy}
                onChange={setSortBy}
                icon={ArrowUpDown}
                className="min-w-[175px]"
                options={[
                  { value: 'SPEND_DESC', label: 'Highest Spend First' },
                  { value: 'POINTS_DESC', label: 'Most Loyalty Points' },
                  { value: 'NAME_ASC', label: 'Name: A to Z' },
                ]}
              />

              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                  title="Reset filters"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex-1 overflow-auto scrollbar-thin overflow-touch">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center space-y-4 min-h-[300px]">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              <p className="text-sm text-muted-foreground">Loading directory...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground min-h-[300px] p-8 text-center">
              <Users className="w-12 h-12 mb-4 opacity-20" />
              <p className="text-lg font-medium text-foreground">No customers match your filters</p>
              <p className="text-sm mt-1">Try broadening your search query or selecting a different loyalty tier.</p>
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
            <table className="w-full min-w-[650px] text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50 sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-4 font-medium">Customer Info</th>
                  <th className="px-6 py-4 font-medium">Contact</th>
                  <th className="px-6 py-4 font-medium text-right">Loyalty Points</th>
                  <th className="px-6 py-4 font-medium text-right">Total Spent</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((c) => (
                  <tr key={c._id} className="hover:bg-muted/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{c.name}</div>
                          <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                            <Star className="w-3 h-3 text-amber-500 fill-amber-500" /> Member
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="w-3.5 h-3.5" />
                          <span className="text-foreground font-medium">{formatIndianPhone(c.phone) || c.phone}</span>
                        </div>
                        {c.email && (
                          <div className="flex items-center gap-2 text-muted-foreground text-xs">
                            <Mail className="w-3.5 h-3.5" />
                            {c.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-500 font-semibold text-xs">
                        <Star className="w-3 h-3" />
                        {c.loyaltyPoints || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="font-bold text-foreground">
                        ₹{new Intl.NumberFormat('en-IN').format(c.totalSpent || 0)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenHistory(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-border rounded-lg text-xs font-semibold text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-colors"
                          title="View purchase history"
                        >
                          <History className="w-3.5 h-3.5" />
                          History
                        </button>
                        <button 
                          onClick={() => handleOpenEdit(c)}
                          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
                          title="Edit Customer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(c._id)}
                          className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                          title="Delete Customer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Customer Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingId ? 'Edit Customer Profile' : 'Add New Customer'}
        subtitle={editingId ? `Update profile & loyalty metrics for ${form.name}` : 'Register a new customer for retail billing, loyalty rewards, and campaigns.'}
        maxWidth="max-w-xl"
        onSubmit={handleSave}
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2 bg-background border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-all shadow-xs cursor-pointer active:scale-[0.98]"
            >
              {editingId ? 'Save Changes' : 'Create Profile'}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {/* Basic Info */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Full Name <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Priya Sharma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Phone Number <span className="text-destructive">*</span>
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: formatPhoneInput(e.target.value) })}
                  onBlur={(e) => setForm({ ...form, phone: formatIndianPhone(e.target.value) })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Email Address (Optional)</label>
                <input
                  type="email"
                  placeholder="customer@email.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>
          </div>

          {/* Membership Tier & Segment */}
          <div className="pt-3 border-t border-border/70">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Membership Tier</label>
                <CustomSelect
                  className="w-full"
                  value={form.membership}
                  onChange={(val) => setForm({ ...form, membership: val })}
                  options={[
                    { value: 'Standard', label: 'Standard Member' },
                    { value: 'Silver', label: 'Silver Tier' },
                    { value: 'Gold', label: 'Gold VIP' },
                    { value: 'Platinum', label: 'Platinum Elite' },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Customer Segment</label>
                <CustomSelect
                  className="w-full"
                  value={form.customerType}
                  onChange={(val) => setForm({ ...form, customerType: val })}
                  options={[
                    { value: 'Retail Walk-in', label: 'Retail Walk-in' },
                    { value: 'B2B Wholesale', label: 'B2B Wholesale Buyer' },
                    { value: 'VIP Club', label: 'VIP Club Member' },
                    { value: 'Corporate', label: 'Corporate Account' },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Location & Tax Details */}
          <div className="pt-3 border-t border-border/70">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">City / Region</label>
                <input
                  type="text"
                  placeholder="e.g. Mumbai, Maharashtra"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">GSTIN / Tax ID (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. 27AAAAA0000A1Z5"
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm uppercase focus:outline-none focus:ring-2 focus:ring-primary/50 font-mono"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Delivery / Billing Address</label>
                <input
                  type="text"
                  placeholder="Flat/Street, Area, Pincode"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>
          </div>

          {/* Loyalty & Financials */}
          <div className="pt-3 border-t border-border/70">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {editingId ? 'Loyalty Points' : 'Opening Loyalty Bonus (pts)'}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.loyaltyPoints}
                  onChange={(e) => setForm({ ...form, loyaltyPoints: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Total Lifetime Spent (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={form.totalSpent}
                  onChange={(e) => setForm({ ...form, totalSpent: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="pt-3 border-t border-border/70">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Customer Preferences &amp; Notes</label>
              <textarea
                rows="2"
                placeholder="Product preferences, preferred staff, special discount privileges..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* Purchase History Modal */}
      <Modal
        isOpen={!!historyCustomer}
        onClose={handleCloseHistory}
        title={activeBill ? `Bill ${activeBill.orderNumber || activeBill.billNumber || ''}` : `${historyCustomer?.name || ''} · Purchase History`}
        subtitle={
          activeBill
            ? 'Full invoice with line items, GST and payment mode.'
            : historyCustomer
              ? `${historyCustomer.phone || 'No phone'} · ${historyCustomer.membership || 'Standard'} member`
              : ''
        }
        maxWidth="max-w-4xl"
        footer={
          <button
            type="button"
            onClick={handleCloseHistory}
            className="px-4 py-2 border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors"
          >
            Close
          </button>
        }
      >
        {activeBill ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setHistoryBillId(null)}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-card border border-border rounded-lg text-xs font-semibold hover:bg-muted transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-muted-foreground" />
              Back to history
            </button>
            <OrderDetailView order={activeBill} kind="sale" />
          </div>
        ) : historyLoading ? (
          <div className="h-56 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">Loading history...</p>
          </div>
        ) : historySummary.orderCount === 0 ? (
          <div className="h-56 flex flex-col items-center justify-center text-center text-muted-foreground p-6">
            <Receipt className="w-12 h-12 mb-3 opacity-20" />
            <p className="text-base font-semibold text-foreground">No bills recorded</p>
            <p className="text-xs mt-1">
              Invoices raised at the POS for this customer will appear here.
            </p>
            {historyCustomer?.totalSpent > 0 && (
              <div className="mt-3 px-3 py-1.5 rounded-lg bg-muted/40 border border-border text-xs text-muted-foreground">
                Recorded historical spend: <strong className="text-foreground">{inr(historyCustomer.totalSpent)}</strong> · {historyCustomer.loyaltyPoints || 0} loyalty pts
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Spend summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl border border-border bg-muted/20">
                <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Total Bills</p>
                <p className="text-xl font-bold text-foreground mt-1">{historySummary.orderCount}</p>
                {historyCustomer?.totalOrders > historySummary.orderCount && (
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {historyCustomer.totalOrders} total recorded
                  </p>
                )}
              </div>
              <div className="p-3.5 rounded-xl border border-border bg-muted/20">
                <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Lifetime Spend</p>
                <p className="text-xl font-bold text-primary mt-1">
                  {inr(Math.max(historyCustomer?.totalSpent || 0, historySummary.totalSpend))}
                </p>
                {historyCustomer?.totalSpent > historySummary.totalSpend && historySummary.totalSpend > 0 && (
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {inr(historySummary.totalSpend)} in recorded bills
                  </p>
                )}
              </div>
              <div className="p-3.5 rounded-xl border border-border bg-muted/20">
                <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Avg Bill Value</p>
                <p className="text-xl font-bold text-foreground mt-1">{inr(historySummary.avgOrderValue)}</p>
              </div>
              <div className="p-3.5 rounded-xl border border-border bg-muted/20">
                <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Last Visit</p>
                <p className="text-sm font-bold text-foreground mt-1.5">{dateLabel(historySummary.lastOrderAt)}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  First: {dateLabel(historySummary.firstOrderAt)}
                </p>
              </div>
            </div>

            {/* Products bought */}
            <div className="rounded-xl border border-border overflow-hidden">
              <div className="px-4 py-2.5 bg-muted/40 border-b border-border flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Products Bought
                </h4>
                <span className="text-[10px] font-semibold text-muted-foreground">
                  {historySummary.products.length} unique items
                </span>
              </div>
              <div className="divide-y divide-border">
                {historySummary.products.slice(0, 8).map((p) => (
                  <div key={p.name} className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs">
                    <span className="font-medium text-foreground truncate">{p.name}</span>
                    <span className="text-muted-foreground shrink-0">
                      {p.quantity} units · <strong className="text-foreground">{inr(p.amount)}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bill list */}
            <div className="rounded-xl border border-border overflow-hidden">
              <div className="px-4 py-2.5 bg-muted/40 border-b border-border">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <CalendarClock className="w-3.5 h-3.5" />
                  Order History ({historySummary.orderCount})
                </h4>
              </div>
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full min-w-[560px] text-xs text-left">
                  <thead className="text-[10px] uppercase tracking-wider text-muted-foreground bg-muted/20">
                    <tr>
                      <th className="px-4 py-2.5 font-bold">Bill No</th>
                      <th className="px-4 py-2.5 font-bold">Date</th>
                      <th className="px-4 py-2.5 font-bold">Items</th>
                      <th className="px-4 py-2.5 font-bold">Payment</th>
                      <th className="px-4 py-2.5 font-bold text-right">Total</th>
                      <th className="px-4 py-2.5 font-bold text-right">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {historySummary.orders.map((bill) => (
                      <tr key={bill.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-2.5 font-mono font-bold text-foreground">#{bill.reference}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{dateLabel(bill.date)}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">
                          {bill.totals.itemCount} units
                          <span className="block text-[10px] truncate max-w-[180px]">
                            {bill.items.map((i) => i.name).join(', ')}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <OrderStatusBadge label={bill.payment.mode} tone="bg-blue-500/10 text-blue-500" />
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-foreground">
                          {inr(bill.totals.grandTotal)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            onClick={() => setHistoryBillId(bill.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-border rounded-lg font-semibold text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-colors"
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
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}