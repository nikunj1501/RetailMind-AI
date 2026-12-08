import React, { useState, useEffect, useMemo } from 'react';
import { getProducts, getInventoryLogs, addInventoryLog } from '../api';
import { 
  Boxes, 
  Plus, 
  Activity, 
  ArrowDownRight, 
  ArrowUpRight, 
  AlertCircle, 
  X, 
  Search,
  Filter,
  ArrowUpDown,
  RotateCcw,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { cn } from '../utils/utils';
import CustomSelect from '../components/ui/CustomSelect';
import Modal from '../components/ui/Modal';

export default function Inventory({ onNavigate, user }) {
  const [products, setProducts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  
  // Left Catalog Filter states
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('ALL'); // 'ALL' | 'LOW' | 'OUT' | 'HEALTHY'
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('STOCK_ASC');

  // Right Movement Feed Filter states
  const [logTypeFilter, setLogTypeFilter] = useState('ALL'); // 'ALL' | 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT'

  const [form, setForm] = useState({
    productId: '',
    type: 'STOCK_IN',
    quantity: '',
    reasonCategory: 'Restock from supplier',
    customNotes: '',
    location: 'Main Central Warehouse',
    referenceDoc: '',
    performedBy: 'Admin Master',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [prods, logList] = await Promise.all([
        getProducts(),
        getInventoryLogs().catch(() => []),
      ]);
      setProducts(prods);
      setLogs(logList);

      if (prods.length > 0 && !form.productId) {
        setForm((f) => ({ ...f, productId: prods[0]._id }));
      }
    } catch (err) {
      console.error('Error loading inventory data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStockUpdate = async (e) => {
    e.preventDefault();
    try {
      const fullReason = [
        form.reasonCategory,
        form.location ? `Loc: ${form.location}` : '',
        form.referenceDoc ? `Ref: ${form.referenceDoc}` : '',
        form.customNotes ? `Note: ${form.customNotes}` : ''
      ].filter(Boolean).join(' | ');

      await addInventoryLog({
        productId: form.productId,
        type: form.type,
        quantity: Number(form.quantity),
        reason: fullReason || form.reasonCategory || 'Manual Stock Update',
        performedBy: form.performedBy || 'Admin Master',
      });
      setShowModal(false);
      setForm({
        productId: products[0]?._id || '',
        type: 'STOCK_IN',
        quantity: '',
        reasonCategory: 'Restock from supplier',
        customNotes: '',
        location: 'Main Central Warehouse',
        referenceDoc: '',
        performedBy: 'Admin Master',
      });
      await loadData();
    } catch (err) {
      alert('Error updating stock: ' + err.message);
    }
  };

  // Distinct categories from products (case-normalized)
  const categories = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      const cat = p.categoryName || (typeof p.category === 'object' ? p.category?.name : p.category);
      if (cat && typeof cat === 'string' && cat.trim()) {
        const key = cat.trim().toLowerCase();
        if (!map.has(key)) map.set(key, cat.trim());
      }
    });
    return Array.from(map.values()).sort();
  }, [products]);

  // Stock status counts
  const stockCounts = useMemo(() => {
    let low = 0;
    let out = 0;
    let healthy = 0;

    products.forEach((p) => {
      const stock = Number(p.currentStock !== undefined ? p.currentStock : (p.stockQuantity || 0));
      const thresh = Number(p.minStockAlertThreshold !== undefined ? p.minStockAlertThreshold : (p.lowStockThreshold || 10));
      if (stock <= 0) out++;
      else if (stock <= thresh) low++;
      else healthy++;
    });

    return { total: products.length, low, out, healthy };
  }, [products]);

  const hasCatalogFilters = search || stockFilter !== 'ALL' || categoryFilter !== 'ALL' || sortBy !== 'STOCK_ASC';

  const handleClearCatalogFilters = () => {
    setSearch('');
    setStockFilter('ALL');
    setCategoryFilter('ALL');
    setSortBy('STOCK_ASC');
  };

  const filteredProducts = useMemo(() => {
    let list = products.filter(p => {
      const title = (p.title || p.name || '').toLowerCase();
      const sku = (p.sku || '').toLowerCase();
      const q = search.toLowerCase();
      const matchSearch = !q || title.includes(q) || sku.includes(q);

      const cat = (p.categoryName || (typeof p.category === 'object' ? p.category?.name : p.category) || '').trim();
      const matchCat = categoryFilter === 'ALL' || cat.toLowerCase() === categoryFilter.trim().toLowerCase();

      const stock = Number(p.currentStock !== undefined ? p.currentStock : (p.stockQuantity || 0));
      const thresh = Number(p.minStockAlertThreshold !== undefined ? p.minStockAlertThreshold : (p.lowStockThreshold || 10));

      let matchStock = true;
      if (stockFilter === 'LOW') matchStock = stock > 0 && stock <= thresh;
      else if (stockFilter === 'OUT') matchStock = stock <= 0;
      else if (stockFilter === 'HEALTHY') matchStock = stock > thresh;

      return matchSearch && matchCat && matchStock;
    });

    if (sortBy === 'STOCK_ASC') {
      list.sort((a, b) => {
        const sa = Number(a.currentStock !== undefined ? a.currentStock : (a.stockQuantity || 0));
        const sb = Number(b.currentStock !== undefined ? b.currentStock : (b.stockQuantity || 0));
        return sa - sb;
      });
    } else if (sortBy === 'STOCK_DESC') {
      list.sort((a, b) => {
        const sa = Number(a.currentStock !== undefined ? a.currentStock : (a.stockQuantity || 0));
        const sb = Number(b.currentStock !== undefined ? b.currentStock : (b.stockQuantity || 0));
        return sb - sa;
      });
    } else if (sortBy === 'NAME_ASC') {
      list.sort((a, b) => (a.title || a.name || '').localeCompare(b.title || b.name || ''));
    }

    return list;
  }, [products, search, categoryFilter, stockFilter, sortBy]);

  // Unified log category classifier
  const getLogCategory = (log) => {
    const t = (log.type || log.movementType || '').toUpperCase().replace(/[\s_-]+/g, '_');
    if (t === 'STOCK_IN' || t === 'PURCHASE_RECEIPT' || t === 'TRANSFER_IN' || t === 'SALES_RETURN') return 'STOCK_IN';
    if (t === 'STOCK_OUT' || t === 'SALE' || t === 'TRANSFER_OUT' || t === 'DAMAGE' || t === 'EXPIRY' || t === 'PURCHASE_RETURN') return 'STOCK_OUT';
    if (t === 'ADJUSTMENT' || t === 'ADJUSTMENT_OVERRIDE' || t === 'STOCK_ADJUSTMENT') return 'ADJUSTMENT';
    return 'ADJUSTMENT';
  };

  // Log counts & filtering
  const logCounts = useMemo(() => {
    const counts = { ALL: logs.length, STOCK_IN: 0, STOCK_OUT: 0, ADJUSTMENT: 0 };
    logs.forEach(l => {
      const cat = getLogCategory(l);
      if (counts[cat] !== undefined) counts[cat]++;
    });
    return counts;
  }, [logs]);

  const filteredLogs = useMemo(() => {
    if (logTypeFilter === 'ALL') return logs;
    return logs.filter(l => getLogCategory(l) === logTypeFilter);
  }, [logs, logTypeFilter]);

  return (
    <div className="flex flex-col h-full gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Inventory Management</h2>
          <p className="text-sm text-muted-foreground">Real-time stock audits, in/out logging & alerts.</p>
        </div>
        <div className="flex items-center gap-2">
          {onNavigate && user?.role !== 'Staff' && (
            <button 
              onClick={() => onNavigate('purchases')}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-muted hover:bg-muted/80 text-foreground font-semibold text-xs rounded-lg transition-colors border border-border"
            >
              <Boxes className="w-3.5 h-3.5 text-primary" />
              Procure from Suppliers
            </button>
          )}
          <button 
            onClick={() => setShowModal(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-semibold text-xs rounded-lg hover:bg-primary/90 transition-colors shadow-xs"
          >
            <Activity className="w-4 h-4" />
            Adjust Stock Level
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
        
        {/* Left Column: Live Stock Catalog */}
        <div className="lg:col-span-2 flex flex-col min-h-0 bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          {/* Catalog Filter Header */}
          <div className="p-3 border-b border-border bg-muted/20 flex flex-col gap-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Boxes className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm">Live Stock Levels</h3>
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                  {filteredProducts.length} Products
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 flex-1 sm:justify-end">
                {/* Search */}
                <div className="relative flex-1 min-w-[160px] sm:max-w-xs">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search products..."
                    className="w-full pl-8 pr-7 py-1.5 bg-background border border-border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                  {search && (
                    <button
                      onClick={() => setSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Stock Status Select */}
                <CustomSelect
                  value={stockFilter}
                  onChange={setStockFilter}
                  icon={Filter}
                  className="min-w-[140px]"
                  options={[
                    { value: 'ALL', label: `All Stock (${stockCounts.total})` },
                    { value: 'LOW', label: `Low Stock (${stockCounts.low})` },
                    { value: 'OUT', label: `Out of Stock (${stockCounts.out})` },
                    { value: 'HEALTHY', label: `Healthy Stock (${stockCounts.healthy})` },
                  ]}
                />

                {/* Category Select */}
                <CustomSelect
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  className="min-w-[130px]"
                  options={[
                    { value: 'ALL', label: 'All Categories' },
                    ...categories.map((c) => ({ value: c, label: c })),
                  ]}
                />

                {/* Sort Select */}
                <CustomSelect
                  value={sortBy}
                  onChange={setSortBy}
                  className="min-w-[140px]"
                  options={[
                    { value: 'STOCK_ASC', label: 'Stock: Low to High' },
                    { value: 'STOCK_DESC', label: 'Stock: High to Low' },
                    { value: 'NAME_ASC', label: 'Name: A to Z' },
                  ]}
                />

                {hasCatalogFilters && (
                  <button
                    onClick={handleClearCatalogFilters}
                    className="p-1.5 text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                    title="Reset filters"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex-1 overflow-auto scrollbar-thin overflow-touch">
            {loading ? (
              <div className="h-full flex items-center justify-center min-h-[250px]">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground min-h-[250px] p-8 text-center">
                <Boxes className="w-10 h-10 mb-2 opacity-20" />
                <p className="text-sm font-semibold text-foreground">No stock items match filters</p>
                {hasCatalogFilters && (
                  <button
                    onClick={handleClearCatalogFilters}
                    className="mt-2 text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset Catalog Filters
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full min-w-[520px] text-sm text-left">
                <thead className="text-[10px] uppercase font-semibold text-muted-foreground bg-muted/50 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3">Product Name</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3 text-right">Stock Level</th>
                    <th className="px-4 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredProducts.map((p) => {
                    const stock = p.currentStock !== undefined ? p.currentStock : p.stockQuantity;
                    const thresh = p.minStockAlertThreshold !== undefined ? p.minStockAlertThreshold : p.lowStockThreshold;
                    const isLow = stock > 0 && stock <= thresh;
                    const isOut = stock <= 0;

                    return (
                      <tr key={p._id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-medium text-foreground">
                          {p.title || p.name}
                          <p className="text-xs text-muted-foreground font-normal">{p.categoryName || p.category}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground uppercase">{p.sku}</td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {stock} <span className="text-xs text-muted-foreground font-normal">pcs</span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider",
                            isOut ? "bg-destructive/15 text-destructive" :
                            isLow ? "bg-amber-500/15 text-amber-500" : "bg-emerald-500/15 text-emerald-500"
                          )}>
                            {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right Column: Audit Trail Timeline */}
        <div className="flex flex-col min-h-0 bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="p-3 border-b border-border bg-muted/20 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <Activity className="w-4 h-4 text-muted-foreground" />
                Audit Trail Feed
              </h3>
              {onNavigate && (
                <button
                  onClick={() => onNavigate('stock-audit')}
                  className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                >
                  View All
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Movement Type Filter Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-thin">
              {[
                { key: 'ALL', label: 'All' },
                { key: 'STOCK_IN', label: 'In' },
                { key: 'STOCK_OUT', label: 'Out' },
                { key: 'ADJUSTMENT', label: 'Adjust' },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setLogTypeFilter(key)}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors shrink-0 flex items-center gap-1",
                    logTypeFilter === key
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  {label}
                  <span className="text-[9px] opacity-75">
                    ({logCounts[key] ?? 0})
                  </span>
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto scrollbar-thin p-4">
            {loading ? (
              <div className="h-full flex items-center justify-center min-h-[250px]">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-center min-h-[200px]">
                <Activity className="w-10 h-10 mb-3 opacity-20" />
                <p className="text-sm">No inventory movements match filter.</p>
              </div>
            ) : (
              <div className="space-y-4 relative before:absolute before:inset-0 before:ml-[15px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                {filteredLogs.map((log) => {
                  const isStockIn = log.type === 'STOCK_IN' || log.type === 'Stock In';
                  const isAdjustment = log.type === 'ADJUSTMENT';
                  
                  return (
                    <div key={log._id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                      <div className={cn(
                        "flex items-center justify-center w-8 h-8 rounded-full border-4 border-background shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm",
                        isStockIn ? "bg-emerald-500 text-white" : 
                        isAdjustment ? "bg-amber-500 text-white" : "bg-destructive text-white"
                      )}>
                        {isStockIn ? <ArrowDownRight className="w-4 h-4" /> : 
                         isAdjustment ? <AlertCircle className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                      </div>
                      
                      <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-background p-3 rounded-xl border border-border shadow-sm">
                        <div className="flex items-center justify-between mb-1">
                          <span className={cn(
                            "text-[10px] font-bold uppercase tracking-wider",
                            isStockIn ? "text-emerald-500" : isAdjustment ? "text-amber-500" : "text-destructive"
                          )}>{log.type}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(log.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' })}
                          </span>
                        </div>
                        <h4 className="text-sm font-medium leading-tight mb-1">
                          {log.productName || log.productId?.title || 'Product Stock'}
                        </h4>
                        <p className="text-xs text-muted-foreground mb-1">{log.reason}</p>
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50 text-xs">
                          <span className="text-muted-foreground">Prev: {log.previousStock || 0}</span>
                          <span className="font-semibold text-foreground">New: {log.newStock || 0}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Adjust Stock Level"
        subtitle="Record inbound stock, damage deduction, or audit count reconciliation."
        maxWidth="max-w-xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <div className="text-left text-xs">
              <span className="text-muted-foreground">Projected: </span>
              <span className={cn(
                "font-bold",
                (() => {
                  const selProd = products.find((p) => p._id === form.productId);
                  const curStock = selProd ? (selProd.currentStock !== undefined ? selProd.currentStock : (selProd.stockQuantity || 0)) : 0;
                  const qty = Number(form.quantity) || 0;
                  let proj = curStock;
                  if (form.type === 'STOCK_IN') proj = curStock + qty;
                  else if (form.type === 'STOCK_OUT') proj = Math.max(0, curStock - qty);
                  else if (form.type === 'ADJUSTMENT') proj = qty;
                  return proj <= 0 ? "text-rose-500" : proj <= (selProd?.lowStockThreshold || 10) ? "text-amber-500" : "text-emerald-500";
                })()
              )}>
                {(() => {
                  const selProd = products.find((p) => p._id === form.productId);
                  const curStock = selProd ? (selProd.currentStock !== undefined ? selProd.currentStock : (selProd.stockQuantity || 0)) : 0;
                  const qty = Number(form.quantity) || 0;
                  let proj = curStock;
                  if (form.type === 'STOCK_IN') proj = curStock + qty;
                  else if (form.type === 'STOCK_OUT') proj = Math.max(0, curStock - qty);
                  else if (form.type === 'ADJUSTMENT') proj = qty;
                  return `${proj} units`;
                })()}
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
                form="adjust-stock-form"
                className="px-5 py-2 bg-primary text-primary-foreground font-semibold rounded-xl text-xs hover:bg-primary/90 transition-colors shadow-xs"
              >
                Save Movement
              </button>
            </div>
          </div>
        }
      >
        <form id="adjust-stock-form" onSubmit={handleStockUpdate} className="space-y-4 text-xs">
          {/* Select Product */}
          <div className="space-y-1.5">
            <label className="font-semibold text-muted-foreground uppercase text-[11px]">Select Product *</label>
            <CustomSelect
              className="w-full"
              placeholder="Select a product"
              value={form.productId}
              onChange={(val) => setForm({ ...form, productId: val })}
              options={products.map((p) => {
                const stock = p.currentStock !== undefined ? p.currentStock : p.stockQuantity;
                return {
                  value: p._id,
                  label: `${p.title || p.name} — Current: ${stock ?? '—'} (Alert at ${p.minStockAlertThreshold ?? p.lowStockThreshold ?? 'not set'})`,
                };
              })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Movement Type */}
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Movement Type *</label>
              <CustomSelect
                className="w-full"
                value={form.type}
                onChange={(val) => setForm({ ...form, type: val })}
                options={[
                  { value: 'STOCK_IN', label: 'STOCK IN (Inbound / Restock)' },
                  { value: 'STOCK_OUT', label: 'STOCK OUT (Damage / Scrap)' },
                  { value: 'ADJUSTMENT', label: 'ADJUSTMENT (Audit Override)' },
                ]}
              />
            </div>

            {/* Quantity */}
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">
                {form.type === 'STOCK_IN' ? 'Quantity to Add (+)' : form.type === 'STOCK_OUT' ? 'Quantity to Deduct (-)' : 'New Exact Count (=)'} *
              </label>
              <input
                type="number"
                required
                min={form.type === 'ADJUSTMENT' ? "0" : "1"}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="e.g. 15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Reason Category */}
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Reason Category *</label>
              <select
                value={form.reasonCategory}
                onChange={(e) => setForm({ ...form, reasonCategory: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                <option value="Restock from supplier">Restock from supplier</option>
                <option value="Physical Count Audit">Physical Count Audit</option>
                <option value="Damaged / Broken Goods">Damaged / Broken Goods</option>
                <option value="Expired / Past Shelf Life">Expired / Past Shelf Life</option>
                <option value="Store Demo / Display Sample">Store Demo / Display Sample</option>
                <option value="Customer Return / RMA">Customer Return / RMA</option>
                <option value="Shrinkage / Missing Discrepancy">Shrinkage / Missing Discrepancy</option>
                <option value="Internal Inter-warehouse Transfer">Internal Inter-warehouse Transfer</option>
                <option value="Other Manual Adjustment">Other Manual Adjustment</option>
              </select>
            </div>

            {/* Storage Location */}
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Storage Bin / Location</label>
              <select
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                <option value="Main Central Warehouse">Main Central Warehouse</option>
                <option value="Store POS Floor (Rack A)">Store POS Floor (Rack A)</option>
                <option value="Store POS Floor (Rack B)">Store POS Floor (Rack B)</option>
                <option value="Backroom Bay 4">Backroom Bay 4</option>
                <option value="Annex Depot Shelf 2">Annex Depot Shelf 2</option>
                <option value="Damaged Goods Quarantine">Damaged Goods Quarantine</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Reference Doc */}
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Reference / PO # (Optional)</label>
              <input
                type="text"
                value={form.referenceDoc}
                onChange={(e) => setForm({ ...form, referenceDoc: e.target.value })}
                placeholder="e.g. PO-89021 or AUDIT-Q3"
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            {/* Performed By */}
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground uppercase text-[11px]">Auditor / Staff</label>
              <input
                type="text"
                value={form.performedBy}
                onChange={(e) => setForm({ ...form, performedBy: e.target.value })}
                placeholder="Admin Master"
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>

          {/* Notes / Remarks */}
          <div className="space-y-1.5">
            <label className="font-semibold text-muted-foreground uppercase text-[11px]">Movement Remarks (Optional)</label>
            <textarea
              rows={2}
              value={form.customNotes}
              onChange={(e) => setForm({ ...form, customNotes: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
              placeholder="e.g. Verified during quarterly cycle count audit. Box had minor seal tear."
            />
          </div>

          {/* Live Impact Preview Card */}
          {(() => {
            const selProd = products.find((p) => p._id === form.productId);
            const curStock = selProd ? (selProd.currentStock !== undefined ? selProd.currentStock : (selProd.stockQuantity || 0)) : 0;
            const threshold = selProd ? (selProd.minStockAlertThreshold || selProd.lowStockThreshold || 10) : 10;
            const qty = Number(form.quantity) || 0;
            let proj = curStock;
            if (form.type === 'STOCK_IN') proj = curStock + qty;
            else if (form.type === 'STOCK_OUT') proj = Math.max(0, curStock - qty);
            else if (form.type === 'ADJUSTMENT') proj = qty;

            return (
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border/80 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Stock Impact Simulation</span>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-background border border-border">
                    <span className="text-[10px] text-muted-foreground block">Current Stock</span>
                    <span className="text-sm font-bold text-foreground">{curStock}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-background border border-border">
                    <span className="text-[10px] text-muted-foreground block">
                      {form.type === 'STOCK_IN' ? 'Addition' : form.type === 'STOCK_OUT' ? 'Deduction' : 'Set Exact'}
                    </span>
                    <span className={cn("text-sm font-bold", form.type === 'STOCK_IN' ? "text-emerald-500" : form.type === 'STOCK_OUT' ? "text-rose-500" : "text-blue-500")}>
                      {form.type === 'STOCK_IN' ? `+${qty}` : form.type === 'STOCK_OUT' ? `-${qty}` : `=${qty}`}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-background border border-border">
                    <span className="text-[10px] text-muted-foreground block">Projected Stock</span>
                    <span className={cn("text-sm font-bold", proj <= 0 ? "text-rose-500" : proj <= threshold ? "text-amber-500" : "text-emerald-500")}>
                      {proj} units
                    </span>
                  </div>
                </div>
                {proj <= threshold && (
                  <div className="flex items-center gap-1.5 text-[11px] text-amber-500 font-medium">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Warning: Projected stock will be at or below low stock threshold ({threshold} units).</span>
                  </div>
                )}
              </div>
            );
          })()}
        </form>
      </Modal>
    </div>
  );
}