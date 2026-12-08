import React, { useState, useEffect, useMemo } from 'react';
import { 
  getSuppliers, 
  getSupplierDetail,
  createSupplier, 
  updateSupplier, 
  deleteSupplier,
  createSupplierPortalAccount
} from '../api';
import { 
  Building2, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Mail, 
  Phone, 
  X, 
  KeyRound, 
  Star, 
  Clock, 
  CreditCard, 
  Copy, 
  ChevronRight, 
  RotateCcw, 
  ArrowUpDown, 
  Truck, 
  Landmark 
} from 'lucide-react';
import { cn } from '../utils/utils';
import { formatIndianPhone, formatPhoneInput } from '../utils/phoneUtils';
import ConfirmModal from '../components/ui/ConfirmModal';
import CustomSelect from '../components/ui/CustomSelect';
import Modal from '../components/ui/Modal';

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('ALL');
  const [portalFilter, setPortalFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('NAME_ASC');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Portal Account Modal
  const [portalFormTarget, setPortalFormTarget] = useState(null);
  const [portalForm, setPortalForm] = useState({ name: '', email: '', password: '', generatePassword: false });
  const [portalTarget, setPortalTarget] = useState(null);
  const [portalCreds, setPortalCreds] = useState(null);
  const [isGeneratingPortal, setIsGeneratingPortal] = useState(false);

  // Details Modal
  const [detailTarget, setDetailTarget] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [form, setForm] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    gstin: '',
    status: 'Active',
    leadTimeDays: '3',
    minimumOrderValue: '1000',
    rating: '4.8',
    paymentTerms: 'Net 30',
    address: '',
    categoriesSupplied: '',
    bankName: '',
    accountNumber: '',
    ifsc: '',
    upiId: '',
    notes: '',
  });

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const data = await getSuppliers();
      setSuppliers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching suppliers:', err);
      setSuppliers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      companyName: '',
      contactPerson: '',
      email: '',
      phone: '',
      gstin: '',
      status: 'Active',
      leadTimeDays: '3',
      minimumOrderValue: '1000',
      rating: '4.8',
      paymentTerms: 'Net 30',
      address: '',
      categoriesSupplied: '',
      bankName: '',
      accountNumber: '',
      ifsc: '',
      upiId: '',
      notes: '',
    });
    setShowModal(true);
  };

  const handleOpenEdit = (s) => {
    setEditingId(s._id);
    const addr = typeof s.address === 'string' ? s.address : (s.address?.city || '');
    setForm({
      companyName: s.companyName || s.name || '',
      contactPerson: s.contactPerson || '',
      email: s.email || '',
      phone: formatIndianPhone(s.phone) || '',
      gstin: s.gstin || s.taxId || '',
      status: s.status || 'Active',
      leadTimeDays: String(s.leadTimeDays || 3),
      minimumOrderValue: String(s.minimumOrderValue || 1000),
      rating: String(s.rating || 4.8),
      paymentTerms: s.paymentTerms || 'Net 30',
      address: addr || '',
      categoriesSupplied: Array.isArray(s.categoriesSupplied) ? s.categoriesSupplied.join(', ') : '',
      bankName: s.bankDetails?.bankName || '',
      accountNumber: s.bankDetails?.accountNumber || '',
      ifsc: s.bankDetails?.ifsc || '',
      upiId: s.bankDetails?.upiId || '',
      notes: s.notes || '',
    });
    setShowModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteSupplier(deleteTarget._id);
      setSuppliers((prev) => (Array.isArray(prev) ? prev.filter((s) => s._id !== deleteTarget._id) : []));
      setDeleteTarget(null);
    } catch (err) {
      alert('Delete error: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        phone: formatIndianPhone(form.phone),
        leadTimeDays: Number(form.leadTimeDays || 3),
        minimumOrderValue: Number(form.minimumOrderValue || 1000),
        rating: Number(form.rating || 4.8),
        categoriesSupplied: form.categoriesSupplied ? form.categoriesSupplied.split(',').map(c => c.trim()).filter(Boolean) : [],
        bankDetails: {
          bankName: form.bankName || '',
          accountNumber: form.accountNumber || '',
          ifsc: form.ifsc || '',
          upiId: form.upiId || '',
        },
      };

      if (editingId) {
        const updated = await updateSupplier(editingId, payload);
        setSuppliers((prev) => (Array.isArray(prev) ? prev.map((s) => (s._id === editingId ? { ...s, ...updated } : s)) : [updated]));
      } else {
        const created = await createSupplier(payload);
        setSuppliers((prev) => (Array.isArray(prev) ? [created, ...prev] : [created]));
      }
      setShowModal(false);
    } catch (err) {
      alert('Save error: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleCreatePortalLogin = (supplier) => {
    const compName = supplier.companyName || supplier.name || 'supplier';
    const defaultEmail = supplier.email || `portal@${compName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
    setPortalFormTarget(supplier);
    setPortalForm({
      name: supplier.contactPerson || compName,
      email: defaultEmail,
      password: '',
      generatePassword: true,
    });
  };

  const handleSubmitPortalAccount = async (e) => {
    e.preventDefault();
    if (!portalFormTarget) return;
    try {
      setIsGeneratingPortal(true);
      const res = await createSupplierPortalAccount(portalFormTarget._id, {
        name: portalForm.name.trim(),
        email: portalForm.email.trim(),
        password: portalForm.generatePassword ? undefined : portalForm.password,
        generatePassword: portalForm.generatePassword,
      });
      setPortalTarget(portalFormTarget);
      setPortalCreds(res.credentials);
      setPortalFormTarget(null);
      fetchSuppliers();
    } catch (err) {
      alert('Portal account error: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsGeneratingPortal(false);
    }
  };

  const handleViewDetails = async (supplier) => {
    try {
      setDetailTarget(supplier);
      setDetailLoading(true);
      const res = await getSupplierDetail(supplier._id);
      setDetailData(res);
    } catch (err) {
      console.error('Error fetching detail:', err);
      setDetailData(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const counts = useMemo(() => {
    let topRated = 0;
    let portalActive = 0;
    const list = Array.isArray(suppliers) ? suppliers : [];
    list.forEach((s) => {
      const r = Number(s.rating || 0);
      if (r >= 4.5) topRated++;
      if (s.portalAccess?.enabled || s.portalAccountCreated || s.userId) portalActive++;
    });
    return { total: list.length, topRated, portalActive };
  }, [suppliers]);

  const hasActiveFilters = search || ratingFilter !== 'ALL' || portalFilter !== 'ALL' || paymentFilter !== 'ALL' || sortBy !== 'NAME_ASC';

  const handleClearFilters = () => {
    setSearch('');
    setRatingFilter('ALL');
    setPortalFilter('ALL');
    setPaymentFilter('ALL');
    setSortBy('NAME_ASC');
  };

  const handleVendorFilterChange = (val) => {
    if (val === 'TOP') {
      setRatingFilter('TOP');
      setPortalFilter('ALL');
    } else if (val === 'PORTAL_ACTIVE') {
      setRatingFilter('ALL');
      setPortalFilter('ACTIVE');
    } else if (val === 'PORTAL_PENDING') {
      setRatingFilter('ALL');
      setPortalFilter('PENDING');
    } else {
      setRatingFilter('ALL');
      setPortalFilter('ALL');
    }
  };

  const filtered = useMemo(() => {
    if (!Array.isArray(suppliers)) return [];
    let list = suppliers.filter((s) => {
      const q = search.toLowerCase();
      const matchSearch = 
        !q ||
        (s.companyName || s.name || '').toLowerCase().includes(q) || 
        (s.gstin || s.taxId || '').toLowerCase().includes(q) ||
        (s.contactPerson || '').toLowerCase().includes(q);

      const r = Number(s.rating || 0);
      let matchRating = true;
      if (ratingFilter === 'TOP') matchRating = r >= 4.5;
      else if (ratingFilter === 'GOOD') matchRating = r >= 4.0;

      let matchPortal = true;
      const isPortalActive = Boolean(s.portalAccess?.enabled || s.portalAccountCreated || s.userId);
      if (portalFilter === 'ACTIVE') matchPortal = isPortalActive;
      else if (portalFilter === 'PENDING') matchPortal = !isPortalActive;

      let matchPayment = true;
      if (paymentFilter !== 'ALL') {
        const terms = (s.paymentTerms || '').toLowerCase();
        const pFilter = paymentFilter.toLowerCase();
        if (pFilter === 'advance') {
          matchPayment = terms.includes('advance') || terms.includes('cod') || terms.includes('immediate');
        } else {
          matchPayment = terms.includes(pFilter);
        }
      }

      return matchSearch && matchRating && matchPortal && matchPayment;
    });

    if (sortBy === 'NAME_ASC') {
      list.sort((a, b) => (a.companyName || a.name || '').localeCompare(b.companyName || b.name || ''));
    } else if (sortBy === 'RATING_DESC') {
      list.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    } else if (sortBy === 'LEAD_TIME_ASC') {
      list.sort((a, b) => Number(a.leadTimeDays || 3) - Number(b.leadTimeDays || 3));
    }

    return list;
  }, [suppliers, search, ratingFilter, portalFilter, paymentFilter, sortBy]);

  return (
    <div className="flex flex-col h-full gap-6 select-none">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Supplier & Vendor Directory</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
              {filtered.length} of {suppliers.length} Active Partners
            </span>
          </div>
          <p className="text-sm text-muted-foreground">Manage vendor contracts, SLAs, lead times, and portal credentials.</p>
        </div>
        
        <button 
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-semibold text-xs rounded-lg hover:bg-primary/90 transition-all shadow-xs active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Add Supplier Partner
        </button>
      </div>

      {/* Main Table Container */}
      <div className="flex-1 bg-card border border-border rounded-xl shadow-xs flex flex-col min-h-0 overflow-hidden">
        
        {/* Search & Filter Header */}
        <div className="p-3 border-b border-border bg-muted/20 flex flex-col gap-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by company, contact person, or GSTIN..."
                className="w-full pl-9 pr-8 py-1.5 bg-background border border-border rounded-md text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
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
              {/* Vendor Status / Rating Dropdown */}
              <CustomSelect
                value={
                  ratingFilter === 'TOP'
                    ? 'TOP'
                    : portalFilter === 'ACTIVE'
                    ? 'PORTAL_ACTIVE'
                    : portalFilter === 'PENDING'
                    ? 'PORTAL_PENDING'
                    : 'ALL'
                }
                onChange={handleVendorFilterChange}
                icon={Star}
                className="min-w-[170px]"
                options={[
                  { value: 'ALL', label: `All Vendors (${counts.total})` },
                  { value: 'TOP', label: `Top Rated ★ 4.5+ (${counts.topRated})` },
                  { value: 'PORTAL_ACTIVE', label: `Portal Active (${counts.portalActive})` },
                  { value: 'PORTAL_PENDING', label: `Portal Pending (${counts.total - counts.portalActive})` },
                ]}
              />

              {/* Payment Terms Filter */}
              <CustomSelect
                value={paymentFilter}
                onChange={setPaymentFilter}
                icon={CreditCard}
                className="min-w-[155px]"
                options={[
                  { value: 'ALL', label: 'All Payment Terms' },
                  { value: 'Net 30', label: 'Net 30 Days' },
                  { value: 'Net 15', label: 'Net 15 Days' },
                  { value: 'Advance', label: 'Advance / COD' },
                ]}
              />

              {/* Sort By */}
              <CustomSelect
                value={sortBy}
                onChange={setSortBy}
                icon={ArrowUpDown}
                className="min-w-[160px]"
                options={[
                  { value: 'NAME_ASC', label: 'Name: A to Z' },
                  { value: 'RATING_DESC', label: 'Highest Rating ★' },
                  { value: 'LEAD_TIME_ASC', label: 'Fastest Lead Time' },
                ]}
              />

              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                  title="Reset all filters"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
        
        {/* Table */}
        <div className="flex-1 overflow-auto scrollbar-thin overflow-touch">
          {loading ? (
            <div className="h-full flex items-center justify-center min-h-[300px]">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground min-h-[300px] p-8 text-center">
              <Building2 className="w-12 h-12 mb-4 opacity-20" />
              <p className="text-base font-semibold text-foreground">No suppliers match your filters</p>
              <p className="text-xs mt-1">Try broadening your search or resetting active filters.</p>
              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-md text-xs font-semibold transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <table className="w-full min-w-[850px] text-xs text-left">
              <thead className="text-[10px] text-muted-foreground uppercase bg-muted/50 sticky top-0 z-10 font-bold tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Vendor Partner</th>
                  <th className="px-6 py-3.5">Contact Details</th>
                  <th className="px-6 py-3.5">SLA & Terms</th>
                  <th className="px-6 py-3.5">Performance</th>
                  <th className="px-6 py-3.5">Orders & Spend</th>
                  <th className="px-6 py-3.5">Portal Access</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((s) => (
                  <tr key={s._id} className="hover:bg-muted/30 transition-colors group">
                    
                    {/* Company & Rating */}
                    <td className="px-6 py-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold text-base shrink-0">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <button 
                            onClick={() => handleViewDetails(s)}
                            className="font-bold text-foreground hover:text-primary transition-colors text-left flex items-center gap-1 text-xs"
                          >
                            {s.companyName || s.name}
                            <ChevronRight className="w-3 h-3 text-muted-foreground" />
                          </button>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="inline-flex items-center gap-0.5 text-amber-500 font-extrabold text-[11px]">
                              <Star className="w-3 h-3 fill-amber-500" />
                              {s.rating || '—'}
                            </span>
                            <span className="text-muted-foreground">•</span>
                            <span className="text-[10px] font-mono text-muted-foreground">
                              {s.gstin || s.taxId || 'GST N/A'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Contact Person & Phone */}
                    <td className="px-6 py-4">
                      <div className="space-y-0.5">
                        <div className="font-semibold text-foreground">{s.contactPerson || '—'}</div>
                        <div className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                          <Phone className="w-3 h-3 text-primary" />
                          {formatIndianPhone(s.phone) || s.phone}
                        </div>
                        {s.email && (
                          <div className="flex items-center gap-1.5 text-muted-foreground text-[10px]">
                            <Mail className="w-3 h-3" />
                            {s.email}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* SLA & Terms */}
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted text-[10px] font-semibold text-foreground">
                          <Clock className="w-3 h-3 text-muted-foreground" />
                          Lead: {s.averageLeadTime || s.leadTimeDays ? `${s.averageLeadTime || s.leadTimeDays} Days` : 'Not set'}
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          Terms: <strong className="text-foreground">{s.paymentTerms || 'Not set'}</strong>
                        </p>
                      </div>
                    </td>

                    {/* Performance */}
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-bold text-muted-foreground">AI Score:</span>
                          <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-bold", s.aiSupplierScore > 80 ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500")}>
                            {s.aiSupplierScore ?? '—'}/100
                          </span>
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          On-Time: <strong className="text-foreground">{s.onTimeDeliveryRate != null ? `${s.onTimeDeliveryRate}%` : 'Not set'}</strong>
                        </div>
                      </div>
                    </td>

                    {/* Orders & Spend */}
                    <td className="px-6 py-4">
                      <div className="font-bold text-foreground">
                        ₹{(s.totalPurchasesAmount || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        {s.totalPurchaseOrders || 0} POs • {s.pendingPurchaseOrders || 0} Pending
                      </div>
                    </td>

                    {/* Supplier Portal Credential Action */}
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleCreatePortalLogin(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-[10px] font-bold transition-colors"
                        title="Generate or view portal login credentials"
                      >
                        <KeyRound className="w-3 h-3" />
                        Portal Access
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button 
                          onClick={() => handleOpenEdit(s)}
                          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
                          title="Edit Supplier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => setDeleteTarget(s)}
                          className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                          title="Delete Supplier"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* Create Supplier Portal Account Form Modal */}
      <Modal
        isOpen={Boolean(portalFormTarget)}
        onClose={() => setPortalFormTarget(null)}
        title="Create Supplier Portal Account"
        subtitle={portalFormTarget?.companyName || portalFormTarget?.name}
        maxWidth="max-w-md"
        onSubmit={handleSubmitPortalAccount}
        footer={
          <>
            <button
              type="button"
              onClick={() => setPortalFormTarget(null)}
              className="px-4 py-2 bg-background border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isGeneratingPortal}
              className="px-5 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-all shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isGeneratingPortal ? 'Creating...' : 'Activate Portal Account'}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Contact Name</label>
            <input
              type="text"
              required
              value={portalForm.name}
              onChange={(e) => setPortalForm({ ...portalForm, name: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Portal Login Email</label>
            <input
              type="email"
              required
              value={portalForm.email}
              onChange={(e) => setPortalForm({ ...portalForm, email: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground">Password</label>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-primary font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={portalForm.generatePassword}
                  onChange={(e) => setPortalForm({ ...portalForm, generatePassword: e.target.checked })}
                  className="rounded border-border"
                />
                Auto-generate password
              </label>
            </div>
            {!portalForm.generatePassword && (
              <input
                type="password"
                required
                minLength={6}
                value={portalForm.password}
                onChange={(e) => setPortalForm({ ...portalForm, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            )}
          </div>
        </div>
      </Modal>

      {/* Supplier Portal Credential Popup Modal */}
      <Modal
        isOpen={Boolean(portalTarget && portalCreds)}
        onClose={() => { setPortalTarget(null); setPortalCreds(null); }}
        title="Supplier Portal Credentials"
        subtitle={portalTarget?.companyName}
        maxWidth="max-w-md"
        footer={
          <button
            onClick={() => {
              navigator.clipboard?.writeText(`RetailMind Supplier Portal Login\nEmail: ${portalCreds?.email}\nPassword: ${portalCreds?.temporaryPassword}`);
              alert('Credentials copied to clipboard!');
            }}
            className="px-4 py-2 bg-primary text-primary-foreground font-semibold rounded-lg text-xs flex items-center gap-1.5 hover:bg-primary/90 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Login Info
          </button>
        }
      >
        {portalCreds && (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-muted/40 rounded-xl space-y-3 border border-border/60">
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Login Portal Email</span>
                <p className="font-mono text-xs font-bold text-foreground select-all mt-0.5">{portalCreds.email}</p>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Password</span>
                <p className="font-mono text-xs font-bold text-primary select-all mt-0.5">{portalCreds.temporaryPassword}</p>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Assigned Role</span>
                <span className="inline-block px-2 py-0.5 bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold text-[10px] rounded mt-0.5">
                  Supplier Partner
                </span>
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground">
              Share these credentials with your vendor. They can sign in on the login page to acknowledge orders, update dispatch tracking, and view settlement invoices.
            </p>
          </div>
        )}
      </Modal>

      {/* Supplier Profile / Details Drawer */}
      <Modal
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget?.companyName || detailTarget?.name || 'Supplier Details'}
        subtitle={`GSTIN: ${detailTarget?.gstin || 'N/A'} • Avg. Lead Time: ${detailTarget?.leadTimeDays || 3} days`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-6 text-xs">
          {detailLoading ? (
            <div className="py-12 flex justify-center">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              {/* Performance Summary */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-muted/40 border border-border text-center">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Rating</span>
                  <span className="text-base font-extrabold text-amber-500">★ {detailTarget?.rating ?? '—'}</span>
                </div>
                <div className="p-3 rounded-xl bg-muted/40 border border-border text-center">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">On-Time Delivery</span>
                  <span className="text-base font-extrabold text-emerald-500">{detailTarget?.onTimeDeliveryRate != null ? `${detailTarget.onTimeDeliveryRate}%` : 'Not set'}</span>
                </div>
                <div className="p-3 rounded-xl bg-muted/40 border border-border text-center">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Total Volume</span>
                  <span className="text-base font-extrabold text-foreground">₹{(detailTarget?.totalPurchasesAmount || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Products Supplied */}
              <div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground mb-2">
                  Products Linked to this Vendor ({detailData?.products?.length || 0})
                </h4>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {(detailData?.products || []).map(p => (
                    <div key={p._id} className="p-2.5 rounded-lg bg-muted/30 border border-border flex items-center justify-between">
                      <span className="font-semibold text-foreground">{p.title || p.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-muted-foreground">Supply Cost: <strong className="text-foreground">₹{p.supplierCostPrice || p.costPrice}</strong></span>
                        <span className="text-muted-foreground">Stock: <strong className="text-foreground">{p.currentStock !== undefined ? p.currentStock : p.stockQuantity}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent POs */}
              <div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground mb-2">
                  Recent Purchase Orders ({detailData?.purchaseOrders?.length || 0})
                </h4>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {(detailData?.purchaseOrders || []).map(po => (
                    <div key={po._id} className="p-2.5 rounded-lg bg-muted/30 border border-border flex items-center justify-between">
                      <div>
                        <span className="font-mono font-bold text-foreground">{po.purchaseOrderNumber || po.poNumber}</span>
                        <span className="text-[10px] text-muted-foreground ml-2">{po.createdAt ? new Date(po.createdAt).toLocaleDateString() : 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground">₹{po.totalAmount || po.totalCost}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary/10 text-primary">{po.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Add / Edit Supplier Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingId ? 'Edit Supplier Partner' : 'Add Supplier Partner'}
        subtitle={editingId ? `Update partnership terms & coordinates for ${form.companyName}` : 'Enroll a certified vendor partner for replenishment supply orders.'}
        maxWidth="max-w-2xl"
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
              {editingId ? 'Save Changes' : 'Create Supplier'}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {/* Company & Contact */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-primary" /> Vendor Profile
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Company / Firm Name <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="e.g. Apex Electronics Ltd"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Contact Person</label>
                <input
                  type="text"
                  value={form.contactPerson}
                  onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="e.g. Rohan Mehta"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Vendor Status</label>
                <CustomSelect
                  className="w-full"
                  value={form.status}
                  onChange={(val) => setForm({ ...form, status: val })}
                  options={[
                    { value: 'Active', label: 'Active (Approved Vendor)' },
                    { value: 'Under Review', label: 'Under Review / Trial' },
                    { value: 'Inactive', label: 'Inactive / Suspended' },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Phone Number <span className="text-destructive">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: formatPhoneInput(e.target.value) })}
                  onBlur={(e) => setForm({ ...form, phone: formatIndianPhone(e.target.value) })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="+91 98200 11223"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Email Address</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="vendor@company.com"
                />
              </div>
            </div>
          </div>

          {/* SCM Terms & Taxation */}
          <div className="pt-3 border-t border-border/70">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-primary" /> Supply Terms &amp; Taxes
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">GSTIN / Tax ID</label>
                <input
                  type="text"
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm uppercase font-mono focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="27AAACA1234A1Z5"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Avg. Lead Time (Days)</label>
                <input
                  type="number"
                  min="1"
                  value={form.leadTimeDays}
                  onChange={(e) => setForm({ ...form, leadTimeDays: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Min. Order Value (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={form.minimumOrderValue}
                  onChange={(e) => setForm({ ...form, minimumOrderValue: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Payment Terms</label>
                <CustomSelect
                  className="w-full"
                  value={form.paymentTerms}
                  onChange={(val) => setForm({ ...form, paymentTerms: val })}
                  options={[
                    { value: 'Net 15', label: 'Net 15 Days' },
                    { value: 'Net 30', label: 'Net 30 Days' },
                    { value: 'Net 60', label: 'Net 60 Days' },
                    { value: 'Immediate', label: 'Immediate on Delivery (COD)' },
                    { value: 'Advance', label: '100% Advance Payment' },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Categories Supplied</label>
                <input
                  type="text"
                  placeholder="e.g. Electronics, Audio, Cables"
                  value={form.categoriesSupplied}
                  onChange={(e) => setForm({ ...form, categoriesSupplied: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>
          </div>

          {/* Address & Bank Details */}
          <div className="pt-3 border-t border-border/70">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-primary" /> Location &amp; Payout Details
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Physical Address / Dispatch Hub</label>
                <input
                  type="text"
                  placeholder="Plot/Street, Industrial Area, City, State, PIN"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Bank Name</label>
                <input
                  type="text"
                  placeholder="e.g. HDFC Bank"
                  value={form.bankName}
                  onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Account Number / UPI ID</label>
                <input
                  type="text"
                  placeholder="Account Number or UPI ID"
                  value={form.accountNumber || form.upiId}
                  onChange={(e) => setForm({ ...form, accountNumber: e.target.value, upiId: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Procurement Notes / Quality Terms</label>
                <textarea
                  rows="2"
                  placeholder="SLA requirements, return policy, delivery instructions..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                />
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isProcessing={isDeleting}
        title="Confirm Supplier Deletion"
        message={`Are you sure you want to delete supplier record "${deleteTarget?.companyName || deleteTarget?.name || 'this supplier'}"?`}
        confirmText="Yes, Delete Supplier"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  );
}
