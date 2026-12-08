import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Package,
  Tag,
  Hash,
  Layers,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Percent,
  Info,
  Edit2,
} from 'lucide-react';
import { cn } from '../../utils/utils';

function StatPill({ label, value, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-0.5 px-4 py-3 rounded-xl border border-border bg-muted/40', className)}>
      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{label}</span>
      <span className="text-base font-bold text-foreground">{value}</span>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-border/50 last:border-0">
      <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
        <Icon className="w-3.5 h-3.5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</p>
        <p className="text-sm font-semibold text-foreground mt-0.5 break-words">{value || '—'}</p>
      </div>
    </div>
  );
}

export default function ProductViewModal({ product, isOpen, onClose, onEdit }) {
  if (!product) return null;

  const title = product.title || product.name || 'Unknown Product';
  const sku = product.sku || '—';
  const brand = product.brand || 'Generic';
  const category = product.categoryName || (typeof product.category === 'object' ? product.category?.name : product.category) || 'General';
  const sellingPrice = Number(product.sellingPrice || product.price || 0);
  const costPrice = Number(product.costPrice || 0);
  const mrp = Number(product.mrp || sellingPrice);
  const taxRate = Number(product.taxRate ?? 18);
  const stock = Number(product.currentStock !== undefined ? product.currentStock : (product.stockQuantity || 0));
  const threshold = Number(product.minStockAlertThreshold !== undefined ? product.minStockAlertThreshold : (product.lowStockThreshold || 10));
  const reorderQty = product.reorderQuantity || 20;
  const barcode = product.barcode || '—';
  const unit = product.unit || 'pcs';
  const status = product.status || 'Active';
  const description = product.description || '';
  const img = (product.images && product.images.length > 0) ? product.images[0] : (product.imageUrl || '');

  const isOutOfStock = stock <= 0;
  const isLowStock = stock > 0 && stock <= threshold;
  const profit = sellingPrice - costPrice;
  const margin = sellingPrice > 0 ? ((profit / sellingPrice) * 100).toFixed(1) : 0;
  const discount = mrp > sellingPrice ? (((mrp - sellingPrice) / mrp) * 100).toFixed(1) : 0;

  const stockLabel = isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock' : 'In Stock';
  const stockColor = isOutOfStock
    ? 'bg-destructive/15 text-destructive border-destructive/30'
    : isLowStock
    ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
    : 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30';
  const StockIcon = isOutOfStock ? XCircle : isLowStock ? AlertTriangle : CheckCircle2;

  const content = (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            key="pv-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-md"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            key="pv-panel"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative bg-card w-full max-w-3xl rounded-2xl border border-border shadow-2xl flex flex-col z-10 max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Bar */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border shrink-0 bg-card">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Package className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Product Details</p>
                  <h2 className="text-sm font-bold text-foreground leading-tight">{title}</h2>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {onEdit && (
                  <button
                    onClick={() => { onClose(); onEdit(product); }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/20 rounded-lg transition-colors"
                  >
                    <Edit2 className="w-3 h-3" />
                    Edit
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto overflow-x-hidden flex-1 min-h-0 scrollbar-thin">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-0 md:divide-x divide-border">

                {/* LEFT: Image + Key Stats */}
                <div className="p-5 flex flex-col gap-4">
                  {/* Product Image */}
                  <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-muted border border-border flex items-center justify-center">
                    {img ? (
                      <img
                        src={img}
                        alt={title}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : (
                      <Package className="w-14 h-14 opacity-10" />
                    )}
                    {/* Status badge overlay */}
                    <div className={cn('absolute top-2.5 right-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border backdrop-blur-md', stockColor)}>
                      <StockIcon className="w-3 h-3" />
                      {stockLabel}
                    </div>
                  </div>

                  {/* Price Stats Grid */}
                  <div className="grid grid-cols-3 gap-2">
                    <StatPill label="Selling" value={`₹${sellingPrice.toLocaleString('en-IN')}`} className="bg-primary/5 border-primary/20" />
                    <StatPill label="Cost" value={`₹${costPrice.toLocaleString('en-IN')}`} />
                    <StatPill label="MRP" value={`₹${mrp.toLocaleString('en-IN')}`} />
                  </div>

                  {/* Profit & Discount Row */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className={cn('flex flex-col items-center gap-0.5 px-3 py-2.5 rounded-xl border', profit >= 0 ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-destructive/5 border-destructive/20')}>
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Profit</span>
                      <span className={cn('text-sm font-bold', profit >= 0 ? 'text-emerald-500' : 'text-destructive')}>
                        ₹{Math.abs(profit).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex flex-col items-center gap-0.5 px-3 py-2.5 rounded-xl border bg-sky-500/5 border-sky-500/20">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Margin</span>
                      <span className="text-sm font-bold text-sky-500">{margin}%</span>
                    </div>
                    <div className="flex flex-col items-center gap-0.5 px-3 py-2.5 rounded-xl border bg-violet-500/5 border-violet-500/20">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Discount</span>
                      <span className="text-sm font-bold text-violet-500">{discount}%</span>
                    </div>
                  </div>

                  {/* Stock Summary */}
                  <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold mb-3">Inventory Snapshot</p>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground text-xs">Current Stock</span>
                      <span className={cn('font-bold text-sm', isOutOfStock ? 'text-destructive' : isLowStock ? 'text-amber-500' : 'text-emerald-500')}>
                        {stock} {unit}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground text-xs">Low Stock Alert At</span>
                      <span className="font-semibold text-sm text-foreground">{threshold} {unit}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground text-xs">Reorder Quantity</span>
                      <span className="font-semibold text-sm text-foreground">{reorderQty} {unit}</span>
                    </div>
                    {/* Stock fill bar */}
                    <div className="mt-2 pt-1">
                      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className={cn('h-full rounded-full transition-all', isOutOfStock ? 'bg-destructive' : isLowStock ? 'bg-amber-500' : 'bg-emerald-500')}
                          style={{ width: `${Math.min(100, threshold > 0 ? (stock / (threshold * 3)) * 100 : 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* RIGHT: Details */}
                <div className="p-5 flex flex-col gap-4">
                  {/* Catalog Status badge */}
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      'px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full border',
                      status === 'Active' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30' :
                      status === 'Draft'  ? 'bg-amber-500/10 text-amber-500 border-amber-500/30' :
                                           'bg-muted text-muted-foreground border-border'
                    )}>
                      {status}
                    </span>
                    <span className="text-xs text-muted-foreground">Catalog Status</span>
                  </div>

                  {/* Identifiers */}
                  <div className="rounded-xl border border-border bg-muted/20 px-4 divide-y divide-border/50">
                    <DetailRow icon={Hash} label="SKU Code" value={<span className="font-mono uppercase">{sku}</span>} />
                    <DetailRow icon={Tag} label="Category" value={category} />
                    <DetailRow icon={Package} label="Brand" value={brand} />
                    <DetailRow icon={Layers} label="Unit of Measure" value={unit} />
                    <DetailRow icon={Hash} label="Barcode / EAN" value={<span className="font-mono">{barcode}</span>} />
                  </div>

                  {/* Tax Info */}
                  <div className="rounded-xl border border-border bg-muted/20 px-4 divide-y divide-border/50">
                    <DetailRow icon={Percent} label="GST / Tax Rate" value={`${taxRate}%`} />
                    <DetailRow
                      icon={TrendingUp}
                      label="Price incl. GST"
                      value={`₹${(sellingPrice * (1 + taxRate / 100)).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`}
                    />
                  </div>

                  {/* Description */}
                  {description && (
                    <div className="rounded-xl border border-border bg-muted/20 p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Info className="w-3.5 h-3.5 text-primary" />
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Description</p>
                      </div>
                      <p className="text-sm text-foreground leading-relaxed">{description}</p>
                    </div>
                  )}

                  {/* Restock alert hint */}
                  {(isOutOfStock || isLowStock) && (
                    <div className={cn('flex items-start gap-3 rounded-xl border p-3.5', isOutOfStock ? 'bg-destructive/5 border-destructive/30' : 'bg-amber-500/5 border-amber-500/30')}>
                      <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center shrink-0', isOutOfStock ? 'bg-destructive/15' : 'bg-amber-500/15')}>
                        {isOutOfStock ? <XCircle className="w-4 h-4 text-destructive" /> : <AlertTriangle className="w-4 h-4 text-amber-500" />}
                      </div>
                      <div>
                        <p className={cn('text-xs font-bold', isOutOfStock ? 'text-destructive' : 'text-amber-500')}>
                          {isOutOfStock ? 'Stock Depleted' : 'Running Low'}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {isOutOfStock
                            ? `This item is out of stock. Consider placing a reorder of ${reorderQty} ${unit}.`
                            : `Only ${stock} ${unit} remaining. Reorder threshold is ${threshold} ${unit}.`}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return createPortal(content, document.body);
}
