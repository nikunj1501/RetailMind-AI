import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getProducts, createProduct, updateProduct, deleteProduct, uploadProductImage, getCategories } from '../api';
import { 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Package, 
  Tag, 
  Filter, 
  X, 
  LayoutGrid, 
  List, 
  ArrowUpDown, 
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import ProductImage from '../components/ui/ProductImage';
import { cn } from '../utils/utils';

const MAX_IMAGE_EDGE = 1000;

// Downscales on a canvas before upload so the stored file is a sane size, not the raw camera original.
function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file is not a readable image.'));
      img.onload = () => {
        const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
        const width = Math.max(1, Math.round(img.naturalWidth * scale));
        const height = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
import ConfirmModal from '../components/ui/ConfirmModal';
import CustomSelect from '../components/ui/CustomSelect';
import Modal from '../components/ui/Modal';
import ProductViewModal from '../components/ui/ProductViewModal';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [stockFilter, setStockFilter] = useState('ALL'); // 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'
  const [sortBy, setSortBy] = useState('DEFAULT'); // 'DEFAULT' | 'PRICE_ASC' | 'PRICE_DESC' | 'STOCK_ASC' | 'STOCK_DESC' | 'NAME_ASC'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewProduct, setViewProduct] = useState(null);

  const [form, setForm] = useState({
    title: '',
    sku: '',
    categoryName: 'Electronics',
    brand: 'Generic',
    sellingPrice: '',
    costPrice: '',
    mrp: '',
    unit: 'pcs',
    taxRate: '18',
    barcode: '',
    currentStock: '',
    minStockAlertThreshold: 10,
    reorderQuantity: 20,
    status: 'Active',
    imageUrl: '',
    description: '',
  });

  const fileInputRef = useRef(null);
  const [pendingImage, setPendingImage] = useState('');
  const [imageSaving, setImageSaving] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [prods, cats] = await Promise.all([
        getProducts(),
        getCategories().catch(() => [])
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err) {
      console.error('Error loading products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setEditingId(null);
    setPendingImage('');
    setForm({
      title: '',
      sku: 'PRD-' + Math.floor(1000 + Math.random() * 9000),
      categoryName: categories.length > 0 ? categories[0].name : 'Electronics',
      brand: 'Generic',
      sellingPrice: '',
      costPrice: '',
      mrp: '',
      unit: 'pcs',
      taxRate: '18',
      barcode: '890' + Math.floor(100000000 + Math.random() * 900000000),
      currentStock: '',
      minStockAlertThreshold: 10,
      reorderQuantity: 20,
      status: 'Active',
      imageUrl: '',
      description: '',
    });
    setShowModal(true);
  };

  const handleOpenEdit = (p) => {
    setEditingId(p._id);
    setPendingImage('');
    const selling = p.sellingPrice || p.price || 0;
    setForm({
      title: p.title || p.name || '',
      sku: p.sku || '',
      categoryName: p.categoryName || p.category || 'General',
      brand: p.brand || 'Generic',
      sellingPrice: selling,
      costPrice: p.costPrice || 0,
      mrp: p.mrp || selling,
      unit: p.unit || 'pcs',
      taxRate: p.taxRate !== undefined ? String(p.taxRate) : '18',
      barcode: p.barcode || '',
      currentStock: p.currentStock !== undefined ? p.currentStock : (p.stockQuantity || 0),
      minStockAlertThreshold: p.minStockAlertThreshold !== undefined ? p.minStockAlertThreshold : (p.lowStockThreshold || 10),
      reorderQuantity: p.reorderQuantity || 20,
      status: p.status || 'Active',
      imageUrl: (p.images && p.images.length > 0) ? p.images[0] : (p.imageUrl || ''),
      description: p.description || '',
    });
    setShowModal(true);
  };

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handlePickImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setImageSaving(true);
      const dataUrl = await readImageAsDataUrl(file);
      if (editingId) {
        const updated = await uploadProductImage(editingId, dataUrl);
        setProducts((prev) => prev.map((p) => (p._id === editingId ? updated : p)));
        setForm((prev) => ({ ...prev, imageUrl: updated.imageUrl || '' }));
        setPendingImage('');
      } else {
        setPendingImage(dataUrl);
      }
    } catch (err) {
      alert('Could not use that image: ' + err.message);
    } finally {
      setImageSaving(false);
    }
  };

  // Removal is applied with the rest of the form so cancelling still keeps the old picture.
  const handleRemoveImage = () => {
    setPendingImage('');
    setForm((prev) => ({ ...prev, imageUrl: '' }));
  };

  const handleDeleteClick = (prod) => {
    setDeleteTarget(prod);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteProduct(deleteTarget._id);
      setProducts((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      alert('Failed to delete product: ' + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const selling = Number(form.sellingPrice) || 0;
      const cost = Number(form.costPrice) || 0;
      const mrp = Number(form.mrp) || selling;
      const stock = Number(form.currentStock) || 0;
      const minAlert = Number(form.minStockAlertThreshold) || 10;
      const reorderQty = Number(form.reorderQuantity) || 20;
      const tax = Number(form.taxRate) || 18;

      const payload = {
        title: form.title,
        name: form.title,
        sku: form.sku,
        categoryName: form.categoryName,
        category: form.categoryName,
        brand: form.brand || 'Generic',
        sellingPrice: selling,
        price: selling,
        costPrice: cost,
        mrp: mrp,
        unit: form.unit || 'pcs',
        taxRate: tax,
        barcode: form.barcode || '',
        currentStock: stock,
        stockQuantity: stock,
        minStockAlertThreshold: minAlert,
        lowStockThreshold: minAlert,
        reorderQuantity: reorderQty,
        status: form.status || 'Active',
        imageUrl: form.imageUrl || '',
        images: form.imageUrl ? [form.imageUrl] : [],
        description: form.description || '',
      };

      if (editingId) {
        const updated = await updateProduct(editingId, payload);
        setProducts(products.map((p) => (p._id === editingId ? updated : p)));
      } else {
        let created = await createProduct(payload);
        if (pendingImage) created = await uploadProductImage(created._id, pendingImage);
        setProducts([created, ...products]);
      }
      setPendingImage('');
      setShowModal(false);
    } catch (err) {
      alert('Error saving product: ' + err.message);
    }
  };

  // Unique categories aggregated from category master & product catalog
  const availableCategories = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => {
      if (c?.name && typeof c.name === 'string' && c.name.trim()) {
        map.set(c.name.trim().toLowerCase(), c.name.trim());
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

  // Stock status counts for quick filter pills
  const counts = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;

    products.forEach((p) => {
      const stock = Number(p.currentStock !== undefined ? p.currentStock : (p.stockQuantity || 0));
      const thresh = Number(p.minStockAlertThreshold !== undefined ? p.minStockAlertThreshold : (p.lowStockThreshold || 10));
      if (stock <= 0) {
        outOfStock++;
      } else if (stock <= thresh) {
        lowStock++;
      } else {
        inStock++;
      }
    });

    return { total: products.length, inStock, lowStock, outOfStock };
  }, [products]);

  const hasActiveFilters = search || selectedCategory !== 'All' || stockFilter !== 'ALL' || sortBy !== 'DEFAULT';

  const handleClearFilters = () => {
    setSearch('');
    setSelectedCategory('All');
    setStockFilter('ALL');
    setSortBy('DEFAULT');
  };

  const filteredProducts = useMemo(() => {
    let result = products.filter((p) => {
      const pName = (p.title || p.name || '').toLowerCase();
      const pSku = (p.sku || '').toLowerCase();
      const pBrand = (p.brand || '').toLowerCase();
      const matchesSearch = 
        !search ||
        pName.includes(search.toLowerCase()) || 
        pSku.includes(search.toLowerCase()) ||
        pBrand.includes(search.toLowerCase());

      const pCat = (p.categoryName || (typeof p.category === 'object' ? p.category?.name : p.category) || '').trim();
      const matchesCategory = selectedCategory === 'All' || pCat.toLowerCase() === selectedCategory.trim().toLowerCase();

      const stock = Number(p.currentStock !== undefined ? p.currentStock : (p.stockQuantity || 0));
      const thresh = Number(p.minStockAlertThreshold !== undefined ? p.minStockAlertThreshold : (p.lowStockThreshold || 10));

      let matchesStock = true;
      if (stockFilter === 'IN_STOCK') {
        matchesStock = stock > thresh;
      } else if (stockFilter === 'LOW_STOCK') {
        matchesStock = stock > 0 && stock <= thresh;
      } else if (stockFilter === 'OUT_OF_STOCK') {
        matchesStock = stock <= 0;
      }

      return matchesSearch && matchesCategory && matchesStock;
    });

    // Sort result
    if (sortBy === 'PRICE_ASC') {
      result.sort((a, b) => (Number(a.sellingPrice || a.price) || 0) - (Number(b.sellingPrice || b.price) || 0));
    } else if (sortBy === 'PRICE_DESC') {
      result.sort((a, b) => (Number(b.sellingPrice || b.price) || 0) - (Number(a.sellingPrice || a.price) || 0));
    } else if (sortBy === 'STOCK_ASC') {
      result.sort((a, b) => {
        const sa = Number(a.currentStock !== undefined ? a.currentStock : (a.stockQuantity || 0));
        const sb = Number(b.currentStock !== undefined ? b.currentStock : (b.stockQuantity || 0));
        return sa - sb;
      });
    } else if (sortBy === 'STOCK_DESC') {
      result.sort((a, b) => {
        const sa = Number(a.currentStock !== undefined ? a.currentStock : (a.stockQuantity || 0));
        const sb = Number(b.currentStock !== undefined ? b.currentStock : (b.stockQuantity || 0));
        return sb - sa;
      });
    } else if (sortBy === 'NAME_ASC') {
      result.sort((a, b) => (a.title || a.name || '').localeCompare(b.title || b.name || ''));
    }

    return result;
  }, [products, search, selectedCategory, stockFilter, sortBy]);

  return (
    <div className="flex flex-col h-full gap-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight">Product Catalog</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
              {filteredProducts.length} of {products.length} Products
            </span>
          </div>
          <p className="text-sm text-muted-foreground">Manage inventory, pricing, variations, and catalog status.</p>
        </div>
        <button 
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium text-sm rounded-lg hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Filter Controls Bar */}
      <div className="flex flex-col gap-3 bg-card p-3 rounded-xl border border-border shadow-xs">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          {/* Search */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by name, SKU, or brand..."
              className="w-full pl-9 pr-8 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-shadow"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button 
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Category Dropdown */}
            <CustomSelect
              value={selectedCategory}
              onChange={setSelectedCategory}
              icon={Filter}
              className="min-w-[170px]"
              options={[
                { value: 'All', label: `All Categories (${availableCategories.length})` },
                ...availableCategories.map((cat) => ({ value: cat, label: cat })),
              ]}
            />

            {/* Stock Filter Dropdown */}
            <CustomSelect
              value={stockFilter}
              onChange={setStockFilter}
              icon={Package}
              className="min-w-[150px]"
              options={[
                { value: 'ALL', label: `All Stock (${counts.total})` },
                { value: 'IN_STOCK', label: `In Stock (${counts.inStock})` },
                { value: 'LOW_STOCK', label: `Low Stock (${counts.lowStock})` },
                { value: 'OUT_OF_STOCK', label: `Out of Stock (${counts.outOfStock})` },
              ]}
            />

            {/* Sort Dropdown */}
            <CustomSelect
              value={sortBy}
              onChange={setSortBy}
              icon={ArrowUpDown}
              className="min-w-[185px]"
              options={[
                { value: 'DEFAULT', label: 'Sort: Default / Newest' },
                { value: 'PRICE_ASC', label: 'Price: Low to High' },
                { value: 'PRICE_DESC', label: 'Price: High to Low' },
                { value: 'STOCK_ASC', label: 'Stock: Low to High' },
                { value: 'STOCK_DESC', label: 'Stock: High to Low' },
                { value: 'NAME_ASC', label: 'Name: A to Z' },
              ]}
            />

            {/* View Mode Toggle */}
            <div className="flex items-center bg-muted/60 p-1 rounded-lg border border-border">
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  "p-1.5 rounded-md transition-colors",
                  viewMode === 'grid' ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                )}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  "p-1.5 rounded-md transition-colors",
                  viewMode === 'list' ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                )}
                title="List / Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {/* Clear All Filters Button */}
            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                title="Reset all active filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto min-h-[400px]">
        {loading ? (
          <div className="h-full flex flex-col items-center justify-center space-y-4">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm text-muted-foreground">Loading products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground bg-card rounded-xl border border-border border-dashed p-12 text-center">
            <Package className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-lg font-medium text-foreground">No products match your filters</p>
            <p className="text-sm mt-1">Try broadening your search or resetting active filters.</p>
            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-xs font-semibold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear All Filters
              </button>
            )}
          </div>
        ) : viewMode === 'list' ? (
          /* Table / List View */
          <div className="bg-card border border-border rounded-xl shadow-xs overflow-x-auto scrollbar-thin overflow-touch">
            <table className="w-full min-w-[760px] text-xs text-left">
              <thead className="text-[10px] text-muted-foreground uppercase bg-muted/50 sticky top-0 z-10 font-bold tracking-wider">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">SKU & Category</th>
                  <th className="px-5 py-3 text-right">Selling Price</th>
                  <th className="px-5 py-3 text-right">Cost Price</th>
                  <th className="px-5 py-3 text-center">Current Stock</th>
                  <th className="px-5 py-3 text-center">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredProducts.map((p) => {
                  const title = p.title || p.name;
                  const price = p.sellingPrice || p.price || 0;
                  const cost = p.costPrice || 0;
                  const stock = p.currentStock !== undefined ? p.currentStock : (p.stockQuantity || 0);
                  const threshold = p.minStockAlertThreshold !== undefined ? p.minStockAlertThreshold : (p.lowStockThreshold || 10);
                  const isLowStock = stock > 0 && stock <= threshold;
                  const isOutOfStock = stock <= 0;

                  return (
                    <tr
                      key={p._id}
                      className="hover:bg-muted/30 transition-colors group cursor-pointer"
                      onClick={() => setViewProduct(p)}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <ProductImage product={p} alt={title} className="w-10 h-10 rounded-lg border border-border shrink-0" />
                          <div className="min-w-0">
                            <h4 className="font-semibold text-foreground truncate max-w-[220px]">{title}</h4>
                            <span className="text-[10px] text-muted-foreground">{p.brand || 'Generic'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs text-foreground block uppercase">{p.sku}</span>
                        <span className="text-[10px] text-muted-foreground">{p.categoryName || p.category || 'General'}</span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-foreground">
                        ₹{price.toLocaleString('en-IN')}
                      </td>
                      <td className="px-5 py-3.5 text-right text-muted-foreground">
                        ₹{cost.toLocaleString('en-IN')}
                      </td>
                      <td className="px-5 py-3.5 text-center font-semibold">
                        {stock} units
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className={cn(
                          "px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md",
                          isOutOfStock ? "bg-destructive/15 text-destructive" :
                          isLowStock ? "bg-amber-500/15 text-amber-500" : "bg-emerald-500/15 text-emerald-500"
                        )}>
                          {isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleOpenEdit(p); }}
                            className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
                            title="Edit Product"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleDeleteClick(p); }}
                            className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Grid View */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredProducts.map((p) => {
              const title = p.title || p.name;
              const price = p.sellingPrice || p.price;
              const stock = p.currentStock !== undefined ? p.currentStock : p.stockQuantity;
              const threshold = p.minStockAlertThreshold !== undefined ? p.minStockAlertThreshold : p.lowStockThreshold;
              const isLowStock = stock > 0 && stock <= threshold;
              const isOutOfStock = stock <= 0;

              return (
                <div
                  key={p._id}
                  className="group flex flex-col bg-card rounded-xl border border-border overflow-hidden hover:shadow-md hover:border-primary/50 transition-all duration-200 cursor-pointer"
                  onClick={() => setViewProduct(p)}
                >
                  <div className="aspect-[4/3] bg-muted relative overflow-hidden">
                    <ProductImage
                      product={p}
                      alt={title}
                      className="w-full h-full group-hover:scale-105 transition-transform duration-300"
                      iconClassName="w-8 h-8"
                    />
                    <div className="absolute top-2 right-2 flex gap-1">
                      <span className={cn(
                        "px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded shadow-sm backdrop-blur-md",
                        isOutOfStock ? "bg-destructive/90 text-destructive-foreground" :
                        isLowStock ? "bg-amber-500/90 text-white" : "bg-emerald-500/90 text-white"
                      )}>
                        {stock} {stock === 1 ? 'Unit' : 'Units'}
                      </span>
                    </div>
                  </div>
                  <div className="p-4 flex flex-col flex-1">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">{p.sku}</span>
                        <span className="text-[10px] uppercase text-muted-foreground flex items-center gap-1 truncate max-w-[120px]">
                          <Tag className="w-3 h-3 shrink-0" /> {p.categoryName || p.category}
                        </span>
                      </div>
                      <h3 className="font-semibold text-foreground line-clamp-2 leading-tight mb-2">{title}</h3>
                      <p className="text-lg font-bold text-primary">₹{price}</p>
                    </div>
                    
                    <div className="flex items-center justify-end gap-2 pt-4 mt-auto border-t border-border/50">
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleOpenEdit(p); }}
                        className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
                        title="Edit Product"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDeleteClick(p); }}
                        className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                        title="Delete Product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingId ? 'Edit Product' : 'Add New Product'}
        subtitle={editingId ? `Update catalog details & pricing for SKU: ${form.sku}` : 'Register a new merchandise item into your inventory catalog.'}
        maxWidth="max-w-3xl"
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
              {editingId ? 'Update Product' : 'Save Product'}
            </button>
          </>
        }
      >
        <div className="space-y-5 text-xs">
          {/* Section: Basic Details */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-primary" /> Basic Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Product Title <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Wireless Noise-Cancelling Headphones"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  SKU Code <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="PRD-1001"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Category</label>
                <CustomSelect
                  value={form.categoryName}
                  onChange={(val) => setForm({ ...form, categoryName: val })}
                  className="w-full"
                  options={categories.map((c) => ({ value: c.name, label: c.name }))}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Brand / Manufacturer</label>
                <input
                  type="text"
                  placeholder="e.g. Sony, Boat, Generic"
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Unit of Measure (UOM)</label>
                <CustomSelect
                  value={form.unit}
                  onChange={(val) => setForm({ ...form, unit: val })}
                  className="w-full"
                  options={[
                    { value: 'pcs', label: 'Pieces (pcs)' },
                    { value: 'box', label: 'Box / Carton' },
                    { value: 'pack', label: 'Pack / Set' },
                    { value: 'kg', label: 'Kilograms (kg)' },
                    { value: 'g', label: 'Grams (g)' },
                    { value: 'ltr', label: 'Litres (ltr)' },
                    { value: 'pair', label: 'Pairs (pair)' },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Section: Pricing & Taxes */}
          <div className="pt-3 border-t border-border/70">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-primary" /> Pricing &amp; Taxation
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Selling Price (₹) <span className="text-destructive">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  placeholder="0.00"
                  value={form.sellingPrice}
                  onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm font-semibold text-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Cost Price (₹) <span className="text-destructive">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  placeholder="0.00"
                  value={form.costPrice}
                  onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">MRP (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Max retail price"
                  value={form.mrp}
                  onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">GST / Tax Rate</label>
                <CustomSelect
                  value={form.taxRate}
                  onChange={(val) => setForm({ ...form, taxRate: val })}
                  className="w-full"
                  options={[
                    { value: '0', label: '0% (Exempt)' },
                    { value: '5', label: '5% GST' },
                    { value: '12', label: '12% GST' },
                    { value: '18', label: '18% GST (Standard)' },
                    { value: '28', label: '28% GST (Luxury)' },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Section: Inventory Thresholds */}
          <div className="pt-3 border-t border-border/70">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Stock &amp; Replenishment
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Current / Opening Stock <span className="text-destructive">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={form.currentStock}
                  onChange={(e) => setForm({ ...form, currentStock: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Low Stock Alert At</label>
                <input
                  type="number"
                  min="1"
                  value={form.minStockAlertThreshold}
                  onChange={(e) => setForm({ ...form, minStockAlertThreshold: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Reorder Batch Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={form.reorderQuantity}
                  onChange={(e) => setForm({ ...form, reorderQuantity: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>
          </div>

          {/* Section: Status & Barcode */}
          <div className="pt-3 border-t border-border/70">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Barcode / EAN / UPC</label>
                <input
                  type="text"
                  placeholder="e.g. 8901030999999"
                  value={form.barcode}
                  onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Catalog Status</label>
                <CustomSelect
                  value={form.status}
                  onChange={(val) => setForm({ ...form, status: val })}
                  className="w-full"
                  options={[
                    { value: 'Active', label: 'Active (Available for Sale)' },
                    { value: 'Draft', label: 'Draft (Pending Review)' },
                    { value: 'Inactive', label: 'Inactive / Discontinued' },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Section: Media & Description */}
          <div className="pt-3 border-t border-border/70">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Product Image</label>
                <div className="flex items-center gap-3">
                  <ProductImage
                    product={null}
                    src={pendingImage || form.imageUrl}
                    className="w-16 h-16 rounded-lg border border-border"
                    iconClassName="w-5 h-5"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={imageSaving}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2 rounded-lg bg-secondary text-secondary-foreground text-xs font-semibold hover:bg-secondary/80 transition-colors disabled:opacity-50"
                    >
                      {imageSaving ? 'Saving…' : pendingImage || form.imageUrl ? 'Change Image' : 'Choose Image'}
                    </button>
                    {(pendingImage || form.imageUrl) && (
                      <button
                        type="button"
                        disabled={imageSaving}
                        onClick={handleRemoveImage}
                        className="px-3 py-2 rounded-lg border border-border text-xs font-semibold text-muted-foreground hover:bg-muted transition-colors disabled:opacity-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handlePickImage}
                    className="hidden"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">PNG, JPEG or WebP up to 4 MB.</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Product Description</label>
                <textarea
                  rows="2"
                  placeholder="Detailed specifications, warranty notes, key features..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                />
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* Product View Modal */}
      <ProductViewModal
        product={viewProduct}
        isOpen={Boolean(viewProduct)}
        onClose={() => setViewProduct(null)}
        onEdit={handleOpenEdit}
      />

      {/* Delete Product Confirmation Alert Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isProcessing={isDeleting}
        title="Confirm Product Deletion"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title || deleteTarget?.name || 'this product'}"? This action cannot be undone.`}
        confirmText="Yes, Delete Product"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  );
}
