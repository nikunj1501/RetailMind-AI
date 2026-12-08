import React, { useState, useEffect, useMemo } from 'react';
import {
  getFestivals,
  createFestival,
  updateFestival,
  deleteFestival,
  updateFestivalStatus,
  generateFestivalAIStrategy,
  checkFestivalInventory,
  createFestivalProcurement,
  getFestivalPerformance,
  getAICampaignForecast,
} from '../api';
import {
  CalendarDays,
  Plus,
  Trash2,
  PartyPopper,
  Sparkles,
  X,
  PackageCheck,
  BarChart3,
  Send,
  TrendingUp,
  Tag,
  RefreshCw,
  Pencil,
  Search,
  RotateCcw,
  ArrowUpDown,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '../utils/utils';
import CustomSelect from '../components/ui/CustomSelect';
import Modal from '../components/ui/Modal';

export default function FestivalCalendar({ onNavigate }) {
  const [festivals, setFestivals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'APPROVED' | 'AI_PLANNING' | 'DRAFT' | 'COMPLETED'
  const [sortBy, setSortBy] = useState('START_DATE'); // 'START_DATE' | 'BUDGET_DESC' | 'DISCOUNT_DESC' | 'NAME_ASC'

  const navigateToMarketing = (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const targetUrl = `/ai-marketing${qs ? `?${qs}` : ''}`;
    window.history.pushState({ tab: 'ai-marketing' }, '', targetUrl);
    if (onNavigate) {
      onNavigate('ai-marketing', false);
    } else {
      window.location.href = targetUrl;
    }
  };

  // Inventory Check Modal state
  const [inventoryModal, setInventoryModal] = useState({ show: false, loading: false, data: null, festivalId: null });
  // Performance Modal state
  const [performanceModal, setPerformanceModal] = useState({ show: false, loading: false, data: null, festivalId: null });
  // Edit Campaign Modal state
  const [editModal, setEditModal] = useState({ show: false, loading: false, campaignId: null });
  // ML Forecast & Intelligence Modal state
  const [forecastModal, setForecastModal] = useState({ show: false, loading: false, data: null, festival: null });

  const initialCampaignForm = {
    festivalName: '',
    startDate: '',
    endDate: '',
    targetCategory: 'All Categories',
    discountType: 'PERCENTAGE',
    discountPercentage: 15,
    couponCode: '',
    targetCustomerGroup: 'All Customers',
    channels: ['WhatsApp Broadcast', 'In-Store Poster'],
    budget: 5000,
    suggestedDiscounts: '',
    aiMarketingStrategy: '',
    status: 'DRAFT',
  };

  const [form, setForm] = useState(initialCampaignForm);
  const [editForm, setEditForm] = useState(initialCampaignForm);

  const loadFestivals = async () => {
    try {
      setLoading(true);
      const data = await getFestivals();
      setFestivals(data);
    } catch (err) {
      console.error('Error loading festival campaigns:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFestivals();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const generatedCoupon = form.couponCode?.trim() || (form.festivalName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() + String(form.discountPercentage || 15));
      const created = await createFestival({
        festivalName: form.festivalName,
        name: form.festivalName,
        startDate: form.startDate ? new Date(form.startDate) : new Date(),
        endDate: form.endDate ? new Date(form.endDate) : new Date(),
        targetCategory: form.targetCategory,
        targetCustomerGroups: [form.targetCustomerGroup],
        discountPercentage: Number(form.discountPercentage) || 15,
        budget: Number(form.budget) || 5000,
        channels: form.channels,
        suggestedDiscounts: form.suggestedDiscounts || `Up to ${form.discountPercentage}% OFF`,
        aiMarketingStrategy: form.aiMarketingStrategy || 'Push notifications & WhatsApp broadcast 3 days before festival.',
        status: form.status,
        offers: {
          discountType: form.discountType || 'PERCENTAGE',
          discountValue: Number(form.discountPercentage) || 15,
          couponCode: generatedCoupon,
        },
      });
      setFestivals([created, ...festivals]);
      setShowModal(false);
      setForm(initialCampaignForm);
    } catch (err) {
      alert('Error creating campaign: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete festival campaign from database?')) {
      try {
        await deleteFestival(id);
        setFestivals(festivals.filter((f) => f._id !== id));
      } catch (err) {
        alert('Delete error: ' + err.message);
      }
    }
  };

  const handleOpenEdit = (f) => {
    const sDate = f.startDate ? new Date(f.startDate).toISOString().split('T')[0] : '';
    const eDate = f.endDate ? new Date(f.endDate).toISOString().split('T')[0] : '';
    setEditForm({
      festivalName: f.festivalName || f.name || '',
      startDate: sDate,
      endDate: eDate,
      targetCategory: f.targetCategory || 'All Categories',
      discountType: f.offers?.discountType || 'PERCENTAGE',
      discountPercentage: f.offers?.discountValue || f.discountPercentage || 15,
      couponCode: f.offers?.couponCode || '',
      targetCustomerGroup: (f.targetCustomerGroups && f.targetCustomerGroups[0]) || 'All Customers',
      channels: f.channels && f.channels.length > 0 ? f.channels : ['WhatsApp Broadcast', 'In-Store Poster'],
      budget: f.budget || 5000,
      suggestedDiscounts: f.suggestedDiscounts || '',
      aiMarketingStrategy: f.aiMarketingStrategy || '',
      status: normalizeFestivalStatus(f.status),
    });
    setEditModal({ show: true, loading: false, campaignId: f._id });
  };

  const handleUpdateCampaign = async (e) => {
    e.preventDefault();
    if (!editModal.campaignId) return;
    try {
      setEditModal(prev => ({ ...prev, loading: true }));
      const generatedCoupon = editForm.couponCode?.trim() || (editForm.festivalName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() + String(editForm.discountPercentage || 15));
      const updated = await updateFestival(editModal.campaignId, {
        festivalName: editForm.festivalName,
        name: editForm.festivalName,
        startDate: editForm.startDate ? new Date(editForm.startDate) : null,
        endDate: editForm.endDate ? new Date(editForm.endDate) : null,
        targetCategory: editForm.targetCategory,
        targetCustomerGroups: [editForm.targetCustomerGroup],
        discountPercentage: Number(editForm.discountPercentage) || 15,
        budget: Number(editForm.budget) || 5000,
        channels: editForm.channels,
        suggestedDiscounts: editForm.suggestedDiscounts,
        aiMarketingStrategy: editForm.aiMarketingStrategy,
        status: editForm.status,
        offers: {
          discountType: editForm.discountType || 'PERCENTAGE',
          discountValue: Number(editForm.discountPercentage) || 15,
          couponCode: generatedCoupon,
        }
      });
      setFestivals(festivals.map(f => f._id === editModal.campaignId ? updated : f));
      setEditModal({ show: false, loading: false, campaignId: null });
    } catch (err) {
      alert('Error updating campaign: ' + err.message);
    } finally {
      setEditModal(prev => ({ ...prev, loading: false }));
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const updated = await updateFestivalStatus(id, newStatus);
      setFestivals(festivals.map(f => f._id === id ? { ...f, status: updated.status } : f));
    } catch (err) {
      alert('Failed to update status: ' + err.message);
    }
  };

  const handleRunAIStrategy = async (id) => {
    setActionLoading(prev => ({ ...prev, [id]: 'ai' }));
    try {
      const res = await generateFestivalAIStrategy(id);
      setFestivals(festivals.map(f => f._id === id ? res.festival : f));
      alert(`AI Strategy generated! Recommended Discount: ${res.aiStrategy.recommendedDiscount}%, Code: ${res.aiStrategy.couponCode}`);
    } catch (err) {
      alert('Failed to generate AI Strategy: ' + err.message);
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
    }
  };

  const handleOpenInventoryCheck = async (id) => {
    setInventoryModal({ show: true, loading: true, data: null, festivalId: id });
    try {
      const res = await checkFestivalInventory(id);
      setInventoryModal({ show: true, loading: false, data: res, festivalId: id });
    } catch (err) {
      alert('Inventory check failed: ' + err.message);
      setInventoryModal({ show: false, loading: false, data: null, festivalId: null });
    }
  };

  const handleCreateProcurement = async (festivalId) => {
    try {
      const res = await createFestivalProcurement(festivalId);
      alert(res.message);
      handleOpenInventoryCheck(festivalId);
    } catch (err) {
      alert('Procurement request failed: ' + err.message);
    }
  };

  const handleOpenPerformance = async (id) => {
    setPerformanceModal({ show: true, loading: true, data: null, festivalId: id });
    try {
      const res = await getFestivalPerformance(id);
      setPerformanceModal({ show: true, loading: false, data: res, festivalId: id });
    } catch (err) {
      alert('Performance fetch failed: ' + err.message);
      setPerformanceModal({ show: false, loading: false, data: null, festivalId: null });
    }
  };

  const handleOpenForecast = async (f) => {
    setForecastModal({ show: true, loading: true, data: null, festival: f });
    try {
      const fName = f.festivalName || f.name || 'Diwali';
      const res = await getAICampaignForecast(f._id, { name: fName });
      setForecastModal({ show: true, loading: false, data: res, festival: f });
    } catch (err) {
      console.error('Campaign forecast failed:', err);
      setForecastModal({
        show: true,
        loading: false,
        data: { status: 'INSUFFICIENT_DATA', message: err.message },
        festival: f,
      });
    }
  };

  const normalizeFestivalStatus = (status) => {
    if (!status) return 'DRAFT';
    const s = String(status).trim().toUpperCase().replace(/\s+/g, '_');
    if (s === 'UPCOMING' || s === 'SCHEDULED') return 'UPCOMING';
    if (s === 'ACTIVE') return 'ACTIVE';
    if (s === 'APPROVED') return 'APPROVED';
    if (s === 'AI_PLANNING') return 'AI_PLANNING';
    if (s === 'PENDING_APPROVAL') return 'PENDING_APPROVAL';
    if (s === 'COMPLETED' || s === 'ANALYSED') return 'COMPLETED';
    if (s === 'CANCELLED') return 'CANCELLED';
    if (s === 'DRAFT') return 'DRAFT';
    return s;
  };

  const getStatusBadge = (status) => {
    const s = normalizeFestivalStatus(status);
    switch (s) {
      case 'ACTIVE':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'UPCOMING':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      case 'APPROVED':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
      case 'AI_PLANNING':
        return 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
      case 'COMPLETED':
        return 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20';
      case 'CANCELLED':
        return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
      default:
        return 'bg-muted text-muted-foreground border border-border';
    }
  };

  const statusCounts = useMemo(() => {
    const res = { ALL: festivals.length, UPCOMING: 0, ACTIVE: 0, APPROVED: 0, AI_PLANNING: 0, DRAFT: 0, COMPLETED: 0 };
    festivals.forEach(f => {
      const s = normalizeFestivalStatus(f.status);
      if (res[s] !== undefined) {
        res[s]++;
      } else {
        res.DRAFT++;
      }
    });
    return res;
  }, [festivals]);

  const hasActiveFilters = search || statusFilter !== 'ALL' || sortBy !== 'START_DATE';

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setSortBy('START_DATE');
  };

  const filteredFestivals = useMemo(() => {
    let list = festivals.filter(f => {
      const name = (f.festivalName || f.name || '').toLowerCase();
      const cat = (f.targetCategory || '').toLowerCase();
      const q = search.toLowerCase();
      const matchSearch = !q || name.includes(q) || cat.includes(q);

      let matchStatus = true;
      if (statusFilter !== 'ALL') {
        const s = normalizeFestivalStatus(f.status);
        matchStatus = s === statusFilter;
      }

      return matchSearch && matchStatus;
    });

    if (sortBy === 'START_DATE') {
      list.sort((a, b) => new Date(a.startDate || a.date || 0) - new Date(b.startDate || b.date || 0));
    } else if (sortBy === 'BUDGET_DESC') {
      list.sort((a, b) => (b.budget || 0) - (a.budget || 0));
    } else if (sortBy === 'DISCOUNT_DESC') {
      list.sort((a, b) => (b.discountPercentage || 0) - (a.discountPercentage || 0));
    } else if (sortBy === 'NAME_ASC') {
      list.sort((a, b) => (a.festivalName || a.name || '').localeCompare(b.festivalName || b.name || ''));
    }

    return list;
  }, [festivals, search, statusFilter, sortBy]);

  return (
    <div className="flex flex-col h-full gap-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight">Festival Campaigns</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-medium">
              {filteredFestivals.length} of {festivals.length} Campaigns
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Connect AI merchandising strategies, automated inventory replenishment, and campaign attribution.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadFestivals}
            className="p-2 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="Refresh Campaigns"
          >
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </button>
          <button 
            onClick={() => setShowModal(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium text-sm rounded-lg hover:bg-primary/90 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Campaign
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 bg-card p-3 rounded-xl border border-border shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by festival name or target category..."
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

          <div className="flex items-center gap-2">
            <CustomSelect
              value={sortBy}
              onChange={setSortBy}
              icon={ArrowUpDown}
              className="min-w-[175px]"
              options={[
                { value: 'START_DATE', label: 'Earliest Start Date' },
                { value: 'BUDGET_DESC', label: 'Budget: High to Low' },
                { value: 'DISCOUNT_DESC', label: 'Discount %: High to Low' },
                { value: 'NAME_ASC', label: 'Name: A to Z' },
              ]}
            />

            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                title="Reset filters"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 pt-2 border-t border-border/50 overflow-x-auto scrollbar-thin">
          {[
            { key: 'ALL', label: 'All Campaigns', count: statusCounts.ALL },
            { key: 'UPCOMING', label: 'Upcoming', count: statusCounts.UPCOMING },
            { key: 'ACTIVE', label: 'Active', count: statusCounts.ACTIVE },
            { key: 'APPROVED', label: 'Approved', count: statusCounts.APPROVED },
            { key: 'AI_PLANNING', label: 'AI Planning', count: statusCounts.AI_PLANNING },
            { key: 'DRAFT', label: 'Draft', count: statusCounts.DRAFT },
            { key: 'COMPLETED', label: 'Completed', count: statusCounts.COMPLETED },
          ].map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors shrink-0 flex items-center gap-1.5",
                statusFilter === key
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
              <span className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px]",
                statusFilter === key ? "bg-primary-foreground/20 text-primary-foreground" : "bg-background text-muted-foreground"
              )}>
                {count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Campaigns Grid */}
      <div className="flex-1 overflow-auto min-h-[400px]">
        {loading ? (
          <div className="h-full flex items-center justify-center space-y-4">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredFestivals.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground bg-card border border-border border-dashed rounded-xl p-8 text-center min-h-[300px]">
            <CalendarDays className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-lg font-medium text-foreground">No campaigns match your filters</p>
            <p className="text-sm mt-1">Try switching statuses or clearing search query.</p>
            {hasActiveFilters ? (
              <button
                onClick={handleClearFilters}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-sm font-medium transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Clear All Filters
              </button>
            ) : (
              <button 
                onClick={() => setShowModal(true)}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-sm font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Campaign
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredFestivals.map((f) => {
              const name = f.festivalName || f.name;
              const startDateStr = f.startDate ? new Date(f.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : f.date || 'TBD';
              const endDateStr = f.endDate ? new Date(f.endDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
              const isAiPlanning = actionLoading[f._id] === 'ai';
              const coupon = f.offers?.couponCode || f.couponCode;

              return (
                <div key={f._id} className="flex flex-col bg-card rounded-xl border border-border shadow-sm hover:shadow-md transition-shadow overflow-hidden group">
                  <div className="p-5 flex flex-col flex-1">
                    {/* Header: Title, Dates & Status */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-primary/10 text-primary">
                          <PartyPopper className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-foreground tracking-tight line-clamp-1">{name}</h4>
                          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mt-0.5">
                            <CalendarDays className="w-3.5 h-3.5" />
                            {startDateStr} {endDateStr ? `– ${endDateStr}` : ''}
                          </div>
                        </div>
                      </div>
                      
                      {/* Status Dropdown */}
                      <CustomSelect
                        size="sm"
                        value={normalizeFestivalStatus(f.status)}
                        onChange={(val) => handleStatusChange(f._id, val)}
                        className="w-auto min-w-[130px]"
                        options={[
                          { value: 'UPCOMING', label: 'Upcoming' },
                          { value: 'ACTIVE', label: 'Active' },
                          { value: 'APPROVED', label: 'Approved' },
                          { value: 'AI_PLANNING', label: 'AI Planning' },
                          { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
                          { value: 'DRAFT', label: 'Draft' },
                          { value: 'COMPLETED', label: 'Completed' },
                          { value: 'CANCELLED', label: 'Cancelled' },
                        ]}
                      />
                    </div>

                    {/* Meta info tags */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      {coupon && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-mono font-semibold">
                          <Tag className="w-3 h-3" /> {coupon}
                        </span>
                      )}
                      {f.targetCategory && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted text-muted-foreground text-xs font-medium">
                          {f.targetCategory}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted text-muted-foreground text-xs font-medium">
                        Budget: ₹{f.budget ?? 0}
                      </span>
                    </div>

                    {/* Offers & Details */}
                    <div className="space-y-3 flex-1">
                      <div className="p-3 bg-muted/40 rounded-lg border border-border/50">
                        <div className="flex justify-between items-center mb-1">
                          <h5 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            Discount & Offers
                          </h5>
                          <span className="text-xs font-bold text-primary">
                            {f.offers?.discountValue ?? f.discountPercentage ?? 0}% OFF
                          </span>
                        </div>
                        <p className="text-xs font-medium text-foreground">
                          {f.suggestedDiscounts || `Flat ${f.offers?.discountValue ?? f.discountPercentage ?? 0}% OFF on target products`}
                        </p>
                      </div>

                      {/* AI Strategy Box */}
                      {f.aiStrategy ? (
                        <div className="p-3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent rounded-lg border border-primary/20 relative overflow-hidden">
                          <Sparkles className="absolute -top-2 -right-2 w-16 h-16 text-primary/10 pointer-events-none" />
                          <h5 className="text-[10px] font-bold uppercase tracking-wider text-primary mb-1 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> AI Strategy Verified
                          </h5>
                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                            {f.aiStrategy.executiveSummary || f.aiMarketingStrategy}
                          </p>
                          {f.aiStrategy.estimatedRevenueBoost && (
                            <div className="mt-2 text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                              <TrendingUp className="w-3 h-3" /> Est. Boost: {f.aiStrategy.estimatedRevenueBoost}
                            </div>
                          )}
                        </div>
                      ) : f.aiMarketingStrategy ? (
                        <div className="p-3 bg-muted/20 rounded-lg border border-border text-xs text-muted-foreground">
                          <span className="text-[10px] font-bold uppercase text-muted-foreground block mb-0.5">Notes</span>
                          {f.aiMarketingStrategy}
                        </div>
                      ) : null}
                    </div>

                    {/* Action Bar: Campaign Workflow Buttons */}
                    <div className="mt-4 pt-3 border-t border-border space-y-2">
                      <button
                        onClick={() => handleOpenForecast(f)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-purple-500/15 via-indigo-500/15 to-purple-500/15 hover:from-purple-500/25 hover:to-indigo-500/25 text-purple-400 border border-purple-500/30 rounded-lg text-xs font-semibold transition-all shadow-xs"
                      >
                        <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
                        ML Forecast & Multi-Year Intelligence
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleRunAIStrategy(f._id)}
                          disabled={isAiPlanning}
                          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-xs font-medium transition-colors"
                        >
                          <Sparkles className={cn("w-3.5 h-3.5", isAiPlanning && "animate-spin")} />
                          {isAiPlanning ? 'Analyzing...' : 'AI Strategy'}
                        </button>

                        <button
                          onClick={() => handleOpenInventoryCheck(f._id)}
                          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/20 rounded-lg text-xs font-medium transition-colors"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          Check Stock
                        </button>

                        <button
                          onClick={() => navigateToMarketing({ festivalName: name, discount: f.offers?.discountValue ?? f.discountPercentage ?? 0 })}
                          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-muted hover:bg-muted/80 text-foreground rounded-lg text-xs font-medium transition-colors"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Marketing
                        </button>

                        <button
                          onClick={() => handleOpenPerformance(f._id)}
                          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-muted hover:bg-muted/80 text-foreground rounded-lg text-xs font-medium transition-colors"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                          Performance
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="px-5 py-2.5 border-t border-border bg-muted/20 flex justify-between items-center text-xs">
                    <span className="text-muted-foreground text-[11px]">
                      Revenue: <strong className="text-foreground">₹{f.actualRevenue || 0}</strong>
                    </span>
                    <div className="flex items-center gap-2.5">
                      <button 
                        onClick={() => handleOpenEdit(f)}
                        className="text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
                        title="Edit Campaign"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => handleDelete(f._id)}
                        className="text-muted-foreground hover:text-destructive flex items-center gap-1 transition-colors"
                        title="Delete Campaign"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* INVENTORY READINESS MODAL */}
      <Modal
        isOpen={inventoryModal.show}
        onClose={() => setInventoryModal({ show: false, loading: false, data: null, festivalId: null })}
        title="Campaign Inventory Readiness"
        subtitle="AI stock readiness assessment for high-demand festival products."
        maxWidth="max-w-2xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-xs text-muted-foreground">
              Automated Retail SCM restock bridge
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setInventoryModal({ show: false, loading: false, data: null, festivalId: null })}
                className="px-3.5 py-1.5 rounded-xl border border-border hover:bg-muted text-xs font-semibold"
              >
                Close
              </button>
              {inventoryModal.data?.shortfallItemsCount > 0 && (
                <button
                  type="button"
                  onClick={() => handleCreateProcurement(inventoryModal.festivalId)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Auto-Create Restock PRs
                </button>
              )}
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {inventoryModal.loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2">
              <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-muted-foreground">Auditing warehouse stock against forecasted demand...</p>
            </div>
          ) : inventoryModal.data ? (
            <>
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/40">
                <div>
                  <div className="text-xs text-muted-foreground">Overall Readiness</div>
                  <div className={cn(
                    "font-bold text-sm",
                    inventoryModal.data.overallStatus === 'SUFFICIENT' ? 'text-emerald-400' : 'text-amber-400'
                  )}>
                    {inventoryModal.data.overallStatus === 'SUFFICIENT' ? '✓ Ready for Launch' : '⚠ Inventory Shortfall Detected'}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Items with Shortfall</div>
                  <div className="font-bold text-sm text-foreground">
                    {inventoryModal.data.shortfallItemsCount} / {inventoryModal.data.totalItemsChecked} Products
                  </div>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                {inventoryModal.data.items?.map((it, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-xl border border-border bg-card hover:bg-muted/30 transition-colors text-xs">
                    <div>
                      <div className="font-semibold text-foreground">{it.productName}</div>
                      <div className="text-muted-foreground text-[11px] mt-0.5">
                        Stock: <strong className="text-foreground">{it.currentStock}</strong> | Demand: {it.projectedDemand} | Incoming POs: {it.incomingUnits}
                      </div>
                    </div>
                    <div className="text-right">
                      {it.shortfall > 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-red-500/10 text-red-400 font-bold border border-red-500/20 text-[11px]">
                          Shortfall: {it.shortfall} units
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 font-medium text-[11px]">
                          Sufficient
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </Modal>

      {/* PERFORMANCE MODAL */}
      <Modal
        isOpen={performanceModal.show}
        onClose={() => setPerformanceModal({ show: false, loading: false, data: null, festivalId: null })}
        title="Campaign Performance Metrics"
        subtitle="Attributed sales revenue, ROI, and units sold."
        maxWidth="max-w-lg"
        footer={
          <div className="flex justify-end w-full">
            <button
              type="button"
              onClick={() => setPerformanceModal({ show: false, loading: false, data: null, festivalId: null })}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
            >
              Done
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {performanceModal.loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2">
              <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-muted-foreground">Aggregating attributed sales and ROI...</p>
            </div>
          ) : performanceModal.data ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-muted/40 rounded-xl border border-border">
                  <div className="text-xs text-muted-foreground">Attributed Revenue</div>
                  <div className="text-xl font-bold text-foreground mt-0.5">
                    ₹{performanceModal.data.metrics?.totalRevenue?.toLocaleString('en-IN') || 0}
                  </div>
                </div>
                <div className="p-3 bg-muted/40 rounded-xl border border-border">
                  <div className="text-xs text-muted-foreground">Campaign ROI</div>
                  <div className="text-xl font-bold text-emerald-400 mt-0.5">
                    {performanceModal.data.metrics?.roi || '0x'}
                  </div>
                </div>
                <div className="p-3 bg-muted/40 rounded-xl border border-border">
                  <div className="text-xs text-muted-foreground">Total Orders</div>
                  <div className="text-base font-bold text-foreground mt-0.5">
                    {performanceModal.data.metrics?.totalOrders || 0}
                  </div>
                </div>
                <div className="p-3 bg-muted/40 rounded-xl border border-border">
                  <div className="text-xs text-muted-foreground">Units Sold</div>
                  <div className="text-base font-bold text-foreground mt-0.5">
                    {performanceModal.data.metrics?.totalUnitsSold || 0}
                  </div>
                </div>
              </div>

              {performanceModal.data.topProducts?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Top Selling Festival Items
                  </h4>
                  {performanceModal.data.topProducts.map((tp, idx) => (
                    <div key={idx} className="flex justify-between items-center p-2.5 rounded-xl bg-muted/20 border border-border/50 text-xs">
                      <span className="font-medium text-foreground">{tp.name}</span>
                      <span className="text-muted-foreground">{tp.units} units | ₹{Number(tp.revenue || 0).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>
      </Modal>

      {/* ML CAMPAIGN FORECAST & MULTI-YEAR INTELLIGENCE MODAL */}
      <Modal
        isOpen={forecastModal.show}
        onClose={() => setForecastModal({ show: false, loading: false, data: null, festival: null })}
        title={forecastModal.festival ? `${forecastModal.festival.festivalName || forecastModal.festival.name} — ML Forecast` : 'Festival Forecast'}
        subtitle="Multi-year CAGR growth trajectory, historical comparison, top products & inventory readiness"
        maxWidth="max-w-3xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-xs text-muted-foreground">
              Statistical model: Multi-Year CAGR & Category Velocity
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setForecastModal({ show: false, loading: false, data: null, festival: null })}
                className="px-3.5 py-1.5 rounded-xl border border-border hover:bg-muted text-xs font-semibold"
              >
                Close
              </button>
              {forecastModal.data?.status === 'READY' && (
                <button
                  type="button"
                  onClick={() => {
                    const fName = forecastModal.festival?.festivalName || forecastModal.festival?.name || '';
                    const discount = forecastModal.festival?.discountPercentage || 15;
                    setForecastModal({ show: false, loading: false, data: null, festival: null });
                    navigateToMarketing({ festivalName: fName, discount });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  Draft Campaign in AI Marketing
                </button>
              )}
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          {forecastModal.loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3">
              <div className="w-10 h-10 border-3 border-purple-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm font-medium text-foreground">Computing Multi-Year Forecast & Seasonality...</p>
              <p className="text-xs text-muted-foreground">Analyzing historical festival iterations, sales velocity, and basket composition</p>
            </div>
          ) : forecastModal.data?.status === 'INSUFFICIENT_DATA' ? (
            <div className="p-6 rounded-xl border border-amber-500/30 bg-amber-500/5 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-bold text-amber-400">INSUFFICIENT HISTORICAL CAMPAIGN DATA</h4>
                <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                  {forecastModal.data.message || 'Insufficient historical campaign data for reliable ML forecasting.'}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto pt-2 text-left">
                <div className="p-3 rounded-lg bg-card border border-border">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold block">Available Campaigns</span>
                  <span className="text-base font-bold text-foreground">{forecastModal.data.availableCampaigns || 0}</span>
                </div>
                <div className="p-3 rounded-lg bg-card border border-border">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold block">Available Transactions</span>
                  <span className="text-base font-bold text-foreground">{forecastModal.data.availableTransactions || 0}</span>
                </div>
                <div className="p-3 rounded-lg bg-card border border-border">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold block">Recommended Dataset</span>
                  <span className="text-base font-bold text-purple-400">{forecastModal.data.recommendedMinimumCampaigns || 3}+ Iterations</span>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground italic">
                ML forecasting activates automatically once at least 2 distinct festival campaign records exist.
              </p>
            </div>
          ) : forecastModal.data?.status === 'READY' ? (
            <>
              {/* Highlight Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-purple-500/10 rounded-xl border border-purple-500/25">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-purple-400">
                    {forecastModal.data.forecastYear} Forecast Revenue
                  </div>
                  <div className="text-xl font-bold text-foreground mt-1">
                    ₹{Number(forecastModal.data.forecast?.revenue || 0).toLocaleString('en-IN')}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    Range: ₹{Number(forecastModal.data.forecast?.lowerBoundRevenue || 0).toLocaleString('en-IN')} - ₹{Number(forecastModal.data.forecast?.upperBoundRevenue || 0).toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="p-3.5 bg-emerald-500/10 rounded-xl border border-emerald-500/25">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Expected Orders & Units
                  </div>
                  <div className="text-xl font-bold text-emerald-400 mt-1">
                    {forecastModal.data.forecast?.orders || 0} Orders
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    Est. {forecastModal.data.forecast?.units || 0} units ({forecastModal.data.forecast?.customers || 0} customers)
                  </div>
                </div>

                <div className="p-3.5 bg-blue-500/10 rounded-xl border border-blue-500/25">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-blue-400">
                    Expected Campaign ROI
                  </div>
                  <div className="text-xl font-bold text-blue-400 mt-1">
                    {forecastModal.data.forecast?.expectedROI || 0}%
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    Est. Profit: ₹{Number(forecastModal.data.forecast?.expectedProfit || 0).toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="p-3.5 bg-amber-500/10 rounded-xl border border-amber-500/25">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    Confidence Score
                  </div>
                  <div className="text-xl font-bold text-amber-400 mt-1">
                    {forecastModal.data.confidence != null ? `${Math.round(forecastModal.data.confidence * 100)}%` : 'Not available'}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    Based on {forecastModal.data.historicalCampaignsCount} historical iterations
                  </div>
                </div>
              </div>

              {/* Multi-Year Progression Table */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Historical Campaign Performance vs ML Forecast
                  </h4>
                  <span className="text-[11px] text-purple-400 font-medium">
                    Growth: {forecastModal.data.comparison?.growthRatePercent > 0 ? '+' : ''}{forecastModal.data.comparison?.growthRatePercent}%
                  </span>
                </div>
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/50 text-[10px] uppercase font-bold text-muted-foreground border-b border-border">
                      <tr>
                        <th className="px-3.5 py-2">Campaign / Year</th>
                        <th className="px-3 py-2 text-right">Revenue</th>
                        <th className="px-3 py-2 text-right">Orders</th>
                        <th className="px-3 py-2 text-right">Units</th>
                        <th className="px-3 py-2 text-right">AOV</th>
                        <th className="px-3 py-2 text-right">ROI</th>
                        <th className="px-3 py-2 text-center">Type</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {forecastModal.data.historicalData?.map((item, idx) => (
                        <tr key={idx} className="hover:bg-muted/20">
                          <td className="px-3.5 py-2 font-medium text-foreground">{item.name || `Iteration ${item.year}`}</td>
                          <td className="px-3 py-2 text-right font-semibold">₹{Number(item.revenue || 0).toLocaleString('en-IN')}</td>
                          <td className="px-3 py-2 text-right">{item.orders}</td>
                          <td className="px-3 py-2 text-right">{item.units}</td>
                          <td className="px-3 py-2 text-right">₹{item.aov}</td>
                          <td className="px-3 py-2 text-right font-medium text-emerald-400">{item.roi}%</td>
                          <td className="px-3 py-2 text-center">
                            <span className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-[10px] font-semibold">
                              ACTUAL
                            </span>
                          </td>
                        </tr>
                      ))}
                      {/* Forecast Row */}
                      <tr className="bg-purple-500/10 font-bold border-t-2 border-purple-500/30">
                        <td className="px-3.5 py-2 text-purple-400 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          {forecastModal.data.comparison?.forecastCampaign?.name || `${forecastModal.data.forecastYear} Forecast`}
                        </td>
                        <td className="px-3 py-2 text-right text-purple-300">
                          ₹{Number(forecastModal.data.forecast?.revenue || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-2 text-right text-foreground">{forecastModal.data.forecast?.orders}</td>
                        <td className="px-3 py-2 text-right text-foreground">{forecastModal.data.forecast?.units}</td>
                        <td className="px-3 py-2 text-right text-foreground">₹{forecastModal.data.comparison?.forecastCampaign?.aov}</td>
                        <td className="px-3 py-2 text-right text-emerald-400">{forecastModal.data.forecast?.expectedROI}%</td>
                        <td className="px-3 py-2 text-center">
                          <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 border border-purple-500/40 text-[10px] font-bold">
                            FORECAST
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="text-[10px] text-muted-foreground italic">
                  * Note: All values are algorithmic projections derived from historical multi-year records. Forecasts are estimates and not guarantees.
                </p>
              </div>

              {/* Top Selling Products */}
              {forecastModal.data.topProducts?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Historical Festival Drivers (Top Products)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {forecastModal.data.topProducts.map((p, idx) => (
                      <div key={idx} className="flex justify-between items-center p-2.5 rounded-xl bg-card border border-border text-xs">
                        <span className="font-semibold text-foreground truncate max-w-[200px]">{p.name}</span>
                        <div className="text-right shrink-0">
                          <span className="font-bold text-foreground">{p.units} units</span>
                          <span className="text-muted-foreground text-[10px] ml-1.5">₹{Number(p.revenue || 0).toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </Modal>

      {/* CREATE CAMPAIGN MODAL */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="New Festival Campaign"
        subtitle="Launch high-impact seasonal promotions and track demand."
        maxWidth="max-w-2xl"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2 border border-border rounded-xl text-xs font-semibold hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-campaign-form"
              className="px-5 py-2 bg-primary text-primary-foreground font-semibold rounded-xl text-xs hover:bg-primary/90 transition-colors shadow-xs"
            >
              Save Campaign
            </button>
          </div>
        }
      >
        <form id="create-campaign-form" onSubmit={handleCreate} className="space-y-5 text-xs">
          {/* Campaign Title */}
          <div className="space-y-1.5">
            <label className="font-semibold text-muted-foreground uppercase text-[11px]">Festival / Campaign Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Diwali Dhamaka 2026, Holi Color Fest"
              value={form.festivalName}
              onChange={(e) => setForm({ ...form, festivalName: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Campaign Start Date *</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Campaign End Date *</label>
              <input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>

          {/* Targeting & Audience */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-[11px] font-bold text-foreground/80 uppercase tracking-wider mb-3">Audience & Category Targeting</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[11px]">Target Product Category</label>
                <select
                  value={form.targetCategory}
                  onChange={(e) => setForm({ ...form, targetCategory: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="All Categories">All Categories (Store-wide)</option>
                  <option value="Apparel & Fashion">Apparel & Fashion</option>
                  <option value="Electronics & Gadgets">Electronics & Gadgets</option>
                  <option value="Beauty & Personal Care">Beauty & Personal Care</option>
                  <option value="Sweets & Festive Gifts">Sweets & Festive Gifts</option>
                  <option value="Home & Kitchen">Home & Kitchen</option>
                  <option value="Groceries & Staples">Groceries & Staples</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[11px]">Target Customer Segment</label>
                <select
                  value={form.targetCustomerGroup}
                  onChange={(e) => setForm({ ...form, targetCustomerGroup: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="All Customers">All Registered Customers</option>
                  <option value="VIP & High Spenders">VIP & High Spenders (Gold/Platinum)</option>
                  <option value="Frequent Shoppers">Frequent Walk-in Shoppers</option>
                  <option value="Lapsed Customers">Lapsed / Inactive Customers (Winback)</option>
                  <option value="B2B Wholesale">B2B Wholesale Clients</option>
                </select>
              </div>
            </div>
          </div>

          {/* Offer Structure */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-[11px] font-bold text-foreground/80 uppercase tracking-wider mb-3">Promotional Discount & Coupons</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[10px]">Discount Type</label>
                <select
                  value={form.discountType}
                  onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="PERCENTAGE">Percentage OFF (%)</option>
                  <option value="FLAT">Flat Cash Discount (₹)</option>
                  <option value="BOGO">Buy 1 Get 1 (BOGO)</option>
                  <option value="BUNDLE">Festive Bundle Deal</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[10px]">
                  {form.discountType === 'FLAT' ? 'Flat Discount (₹)' : 'Discount Rate (%)'}
                </label>
                <input
                  type="number"
                  min="1"
                  max={form.discountType === 'PERCENTAGE' ? "95" : undefined}
                  value={form.discountPercentage}
                  onChange={(e) => setForm({ ...form, discountPercentage: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[10px]">Coupon Code</label>
                <input
                  type="text"
                  placeholder="e.g. DIWALI25"
                  value={form.couponCode}
                  onChange={(e) => setForm({ ...form, couponCode: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs uppercase focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[10px]">Offer Headline Banner</label>
              <input
                type="text"
                placeholder="e.g. Flat 20% OFF + Festive Gift Box on orders above ₹1,999"
                value={form.suggestedDiscounts}
                onChange={(e) => setForm({ ...form, suggestedDiscounts: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>

          {/* Budget & Channels */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-[11px] font-bold text-foreground/80 uppercase tracking-wider mb-3">Execution & Budgeting</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[11px]">Marketing Budget (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[11px]">Initial Lifecycle Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="DRAFT">Draft (Planning)</option>
                  <option value="UPCOMING">Upcoming</option>
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="ACTIVE">Active (Live Now)</option>
                </select>
              </div>
            </div>

            {/* Campaign Channels */}
            <div className="mt-3 space-y-2">
              <label className="font-semibold text-muted-foreground uppercase text-[11px] block">Distribution Channels</label>
              <div className="flex flex-wrap gap-2">
                {['WhatsApp Broadcast', 'SMS Alert', 'Email Newsletter', 'In-Store Poster', 'Social Ads'].map((ch) => {
                  const active = form.channels.includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        const next = active ? form.channels.filter(c => c !== ch) : [...form.channels, ch];
                        setForm({ ...form, channels: next });
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all",
                        active ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {active ? '✓ ' : '+ '} {ch}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Execution Strategy */}
            <div className="mt-3 space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Execution Notes & AI Strategy</label>
              <textarea
                rows={2}
                value={form.aiMarketingStrategy}
                onChange={(e) => setForm({ ...form, aiMarketingStrategy: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                placeholder="e.g. Trigger WhatsApp blast 3 days prior. Place point-of-sale display standees near entrance."
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* EDIT CAMPAIGN MODAL */}
      <Modal
        isOpen={editModal.show}
        onClose={() => setEditModal({ show: false, loading: false, campaignId: null })}
        title="Edit Festival Campaign"
        subtitle="Update seasonal discount parameters, budget, and omni-channel reach."
        maxWidth="max-w-2xl"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => setEditModal({ show: false, loading: false, campaignId: null })}
              className="px-4 py-2 border border-border rounded-xl text-xs font-semibold hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="edit-campaign-form"
              disabled={editModal.loading}
              className="px-5 py-2 bg-primary text-primary-foreground font-semibold rounded-xl text-xs hover:bg-primary/90 transition-colors shadow-xs"
            >
              {editModal.loading ? 'Updating...' : 'Update Campaign'}
            </button>
          </div>
        }
      >
        <form id="edit-campaign-form" onSubmit={handleUpdateCampaign} className="space-y-5 text-xs">
          {/* Campaign Title */}
          <div className="space-y-1.5">
            <label className="font-semibold text-muted-foreground uppercase text-[11px]">Festival / Campaign Name *</label>
            <input
              type="text"
              required
              value={editForm.festivalName}
              onChange={(e) => setEditForm({ ...editForm, festivalName: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Campaign Start Date *</label>
              <input
                type="date"
                required
                value={editForm.startDate}
                onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Campaign End Date *</label>
              <input
                type="date"
                required
                value={editForm.endDate}
                onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>

          {/* Targeting & Audience */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-[11px] font-bold text-foreground/80 uppercase tracking-wider mb-3">Audience & Category Targeting</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[11px]">Target Product Category</label>
                <select
                  value={editForm.targetCategory}
                  onChange={(e) => setEditForm({ ...editForm, targetCategory: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="All Categories">All Categories (Store-wide)</option>
                  <option value="Apparel & Fashion">Apparel & Fashion</option>
                  <option value="Electronics & Gadgets">Electronics & Gadgets</option>
                  <option value="Beauty & Personal Care">Beauty & Personal Care</option>
                  <option value="Sweets & Festive Gifts">Sweets & Festive Gifts</option>
                  <option value="Home & Kitchen">Home & Kitchen</option>
                  <option value="Groceries & Staples">Groceries & Staples</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[11px]">Target Customer Segment</label>
                <select
                  value={editForm.targetCustomerGroup}
                  onChange={(e) => setEditForm({ ...editForm, targetCustomerGroup: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="All Customers">All Registered Customers</option>
                  <option value="VIP & High Spenders">VIP & High Spenders (Gold/Platinum)</option>
                  <option value="Frequent Shoppers">Frequent Walk-in Shoppers</option>
                  <option value="Lapsed Customers">Lapsed / Inactive Customers (Winback)</option>
                  <option value="B2B Wholesale">B2B Wholesale Clients</option>
                </select>
              </div>
            </div>
          </div>

          {/* Offer Structure */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-[11px] font-bold text-foreground/80 uppercase tracking-wider mb-3">Promotional Discount & Coupons</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[10px]">Discount Type</label>
                <select
                  value={editForm.discountType}
                  onChange={(e) => setEditForm({ ...editForm, discountType: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="PERCENTAGE">Percentage OFF (%)</option>
                  <option value="FLAT">Flat Cash Discount (₹)</option>
                  <option value="BOGO">Buy 1 Get 1 (BOGO)</option>
                  <option value="BUNDLE">Festive Bundle Deal</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[10px]">
                  {editForm.discountType === 'FLAT' ? 'Flat Discount (₹)' : 'Discount Rate (%)'}
                </label>
                <input
                  type="number"
                  min="1"
                  max={editForm.discountType === 'PERCENTAGE' ? "95" : undefined}
                  value={editForm.discountPercentage}
                  onChange={(e) => setEditForm({ ...editForm, discountPercentage: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[10px]">Coupon Code</label>
                <input
                  type="text"
                  placeholder="e.g. DIWALI25"
                  value={editForm.couponCode}
                  onChange={(e) => setEditForm({ ...editForm, couponCode: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs uppercase focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[10px]">Offer Headline Banner</label>
              <input
                type="text"
                placeholder="e.g. Flat 20% OFF + Festive Gift Box on orders above ₹1,999"
                value={editForm.suggestedDiscounts}
                onChange={(e) => setEditForm({ ...editForm, suggestedDiscounts: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>

          {/* Budget & Channels */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-[11px] font-bold text-foreground/80 uppercase tracking-wider mb-3">Execution & Budgeting</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[11px]">Marketing Budget (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={editForm.budget}
                  onChange={(e) => setEditForm({ ...editForm, budget: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground uppercase text-[11px]">Lifecycle Status</label>
                <CustomSelect
                  className="w-full"
                  value={editForm.status}
                  onChange={(val) => setEditForm({ ...editForm, status: val })}
                  options={[
                    { value: 'UPCOMING', label: 'Upcoming' },
                    { value: 'ACTIVE', label: 'Active (Live Now)' },
                    { value: 'APPROVED', label: 'Approved' },
                    { value: 'AI_PLANNING', label: 'AI Planning' },
                    { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
                    { value: 'DRAFT', label: 'Draft' },
                    { value: 'COMPLETED', label: 'Completed' },
                    { value: 'CANCELLED', label: 'Cancelled' },
                  ]}
                />
              </div>
            </div>

            {/* Campaign Channels */}
            <div className="mt-3 space-y-2">
              <label className="font-semibold text-muted-foreground uppercase text-[11px] block">Distribution Channels</label>
              <div className="flex flex-wrap gap-2">
                {['WhatsApp Broadcast', 'SMS Alert', 'Email Newsletter', 'In-Store Poster', 'Social Ads'].map((ch) => {
                  const active = editForm.channels.includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        const next = active ? editForm.channels.filter(c => c !== ch) : [...editForm.channels, ch];
                        setEditForm({ ...editForm, channels: next });
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all",
                        active ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {active ? '✓ ' : '+ '} {ch}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Execution Strategy */}
            <div className="mt-3 space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Execution Notes & AI Strategy</label>
              <textarea
                rows={2}
                value={editForm.aiMarketingStrategy}
                onChange={(e) => setEditForm({ ...editForm, aiMarketingStrategy: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                placeholder="Provide execution details or channel preferences..."
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}