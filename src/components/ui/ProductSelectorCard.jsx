import React from 'react';
import { Check, Tag, AlertTriangle, Package, Trash2 } from 'lucide-react';
import CustomSelect from './CustomSelect';
import { formatPrice } from '../../utils/advertisementUtils';

export default function ProductSelectorCard({
  label,
  products = [],
  selectedProductId = '',
  excludedProductIds = [],
  onSelect,
  onRemove,
  loading = false,
  removable = false,
}) {
  const selectedObj = products.find((p) => String(p._id) === String(selectedProductId)) || null;
  const availableOptions = products.filter(
    (p) => String(p._id) === String(selectedProductId) || !excludedProductIds.includes(String(p._id))
  );

  const prodImage = selectedObj
    ? selectedObj.mainImage || (selectedObj.images && selectedObj.images[0]) || selectedObj.imageUrl || selectedObj.image || ''
    : '';
  const prodName = selectedObj ? selectedObj.title || selectedObj.name : '';
  const sellingPrice = selectedObj ? Number(selectedObj.sellingPrice || selectedObj.price || 0) : 0;
  const mrp = selectedObj ? Number(selectedObj.mrp || sellingPrice || 0) : 0;
  const stock = selectedObj
    ? selectedObj.currentStock !== undefined && selectedObj.currentStock !== null
      ? selectedObj.currentStock
      : selectedObj.stockQuantity || 0
    : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          {label}
        </label>
        {removable && onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-destructive hover:underline cursor-pointer"
          >
            <Trash2 className="w-3 h-3" /> Remove
          </button>
        )}
      </div>

      {loading ? (
        <div className="w-full px-3 py-2 bg-muted border border-border rounded-md text-sm text-muted-foreground animate-pulse">
          Loading catalog...
        </div>
      ) : (
        <CustomSelect
          className="w-full"
          value={selectedProductId}
          onChange={(val) => onSelect(val)}
          placeholder="Select Product"
          options={availableOptions.map((p) => ({
            value: String(p._id),
            label: `${p.title || p.name}${p.sellingPrice || p.price ? ` (₹${(p.sellingPrice || p.price).toLocaleString('en-IN')})` : ''}`,
          }))}
        />
      )}

      {selectedObj && (
        <div className="bg-muted/40 border border-border/80 rounded-xl p-3 flex items-start gap-3 shadow-xs">
          {prodImage ? (
            <img
              src={prodImage}
              alt={prodName}
              className="w-14 h-14 rounded-lg object-cover border border-border bg-background shrink-0"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          ) : (
            <div className="w-14 h-14 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Tag className="w-6 h-6 text-amber-500" />
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                <Check className="w-3 h-3" /> DB Synced
              </span>
              <span className="text-[10px] font-mono text-muted-foreground truncate">
                ID: {String(selectedObj._id).slice(-8)}
              </span>
            </div>

            <h4 className="text-xs font-bold text-foreground truncate">{prodName}</h4>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-muted-foreground">
              <span>{selectedObj.categoryName || selectedObj.category || 'General'}</span>
              {selectedObj.brand && <span>• {selectedObj.brand}</span>}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="text-xs font-bold text-primary">
                {formatPrice(sellingPrice)}
                {mrp > sellingPrice && (
                  <span className="text-[11px] text-muted-foreground line-through font-normal ml-1.5">
                    {formatPrice(mrp)}
                  </span>
                )}
              </div>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                  stock > 0
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-destructive/10 text-destructive'
                }`}
              >
                <Package className="w-3 h-3" />
                {stock > 0 ? `${stock} in stock` : 'Out of stock'}
              </span>
            </div>

            {!prodImage && (
              <div className="mt-1 flex items-center gap-1.5 text-[11px] text-amber-500 font-medium">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Missing product image — upload an image in Products before generating a combo poster.</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
