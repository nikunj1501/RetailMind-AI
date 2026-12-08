import React, { useMemo } from 'react';
import {
  Building2,
  Clock,
  FileText,
  IndianRupee,
  Package,
  Receipt,
  Ship,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import { cn } from '../../utils/utils';
import TimelineProgress from '../ui/TimelineProgress';
import {
  dateLabel,
  dateTimeLabel,
  inr,
  normalizeOrder,
} from '../../utils/orderNormalizers';

const STATUS_STYLES = {
  Received: 'bg-emerald-500/10 text-emerald-500',
  Paid: 'bg-emerald-500/10 text-emerald-500',
  Completed: 'bg-emerald-500/10 text-emerald-500',
  'In Transit': 'bg-blue-500/10 text-blue-500',
  Dispatched: 'bg-blue-500/10 text-blue-500',
  Acknowledged: 'bg-purple-500/10 text-purple-500',
  Ordered: 'bg-amber-500/10 text-amber-500',
  Partial: 'bg-amber-500/10 text-amber-500',
  Pending: 'bg-amber-500/10 text-amber-500',
  Draft: 'bg-muted text-muted-foreground',
  Cancelled: 'bg-red-500/10 text-red-500',
  Rejected: 'bg-red-500/10 text-red-500',
};

export function OrderStatusBadge({ label, tone }) {
  const style = tone || STATUS_STYLES[label] || 'bg-muted text-muted-foreground';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
        style
      )}
    >
      {label}
    </span>
  );
}

function Fact({ label, value, mono }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">{label}</p>
      <p className={cn('text-sm font-semibold text-foreground mt-0.5 break-words', mono && 'font-mono text-xs')}>
        {value || '—'}
      </p>
    </div>
  );
}

function SectionTitle({ icon: Icon, children }) {
  return (
    <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
      <Icon className="w-3.5 h-3.5" />
      {children}
    </h4>
  );
}

export default function OrderDetailView({ order, kind }) {
  const o = useMemo(() => normalizeOrder(order, kind), [order, kind]);
  if (!o) return null;

  const isPurchase = o.kind === 'purchase';
  const isCancelled = String(o.status).toLowerCase() === 'cancelled';
  const discountAmount = o.totals.discountAmount ?? o.totals.discount ?? 0;
  const taxAmount = o.totals.taxAmount ?? o.totals.tax ?? 0;

  return (
    <div className="space-y-5">
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-muted/40 border border-border">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            {isPurchase ? <Ship className="w-5 h-5" /> : <Receipt className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <p className="font-mono font-bold text-foreground truncate">{o.reference}</p>
            <p className="text-xs text-muted-foreground">{dateTimeLabel(o.date)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isCancelled && <XCircle className="w-4 h-4 text-red-500" />}
          <OrderStatusBadge label={o.status} />
          {isPurchase && o.priority !== 'Normal' && (
            <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-red-500/10 text-red-500 uppercase">
              {o.priority} priority
            </span>
          )}
        </div>
      </div>

      {/* Timeline for purchase orders */}
      {isPurchase && (
        <div className="p-4 rounded-xl border border-border">
          <SectionTitle icon={Clock}>Fulfillment progress</SectionTitle>
          <TimelineProgress currentStatus={o.status} isCancelled={isCancelled} />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            <Fact label="Ordered" value={dateLabel(o.date)} />
            <Fact label="Expected" value={dateLabel(o.fulfillment.expectedDeliveryDate)} />
            <Fact label="Dispatched" value={dateLabel(o.fulfillment.dispatchDate)} />
            <Fact label="Received" value={dateLabel(o.fulfillment.receivedDate)} />
          </div>
        </div>
      )}

      {/* Parties + payment */}
      <div className="p-4 rounded-xl border border-border">
        <SectionTitle icon={isPurchase ? Building2 : User}>
          {isPurchase ? 'Supplier & payment' : 'Customer & payment'}
        </SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-3">
          {isPurchase ? (
            <Fact label="Supplier" value={o.supplier.name} />
          ) : (
            <>
              <Fact label="Customer" value={o.customer.name} />
              <Fact label="Phone" value={o.customer.phone} />
            </>
          )}
          <Fact label="Payment mode" value={isPurchase ? o.payment.status : `Paid via ${o.payment.mode}`} />
          {isPurchase ? (
            <Fact label="Payment due" value={dateLabel(o.payment.dueDate)} />
          ) : (
            <Fact label="Payment status" value={o.payment.status} />
          )}
          <Fact label="Handled by" value={isPurchase ? o.fulfillment.carrierName || '—' : o.salesPerson} />
        </div>
        {isPurchase && (o.fulfillment.trackingNumber || o.fulfillment.supplierInvoiceNumber) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-border">
            <Fact label="Tracking" value={o.fulfillment.trackingNumber} mono />
            <Fact label="Supplier invoice" value={o.fulfillment.supplierInvoiceNumber} mono />
          </div>
        )}
        {!isPurchase && (o.campaign.couponCode || o.campaign.promotionId) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-border">
            {o.campaign.couponCode && <Fact label="Coupon" value={o.campaign.couponCode} mono />}
            {o.campaign.promotionId && <Fact label="Promotion" value={o.campaign.promotionId} mono />}
          </div>
        )}
      </div>

      {/* Line items */}
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="px-4 py-3 bg-muted/40 border-b border-border">
          <SectionTitle icon={Package}>
            {isPurchase ? 'Ordered items' : 'Items billed'} ({o.items.length})
          </SectionTitle>
        </div>
        {o.items.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-muted-foreground italic">
            No item lines recorded on this order.
          </p>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[520px] text-xs text-left">
              <thead className="text-[10px] uppercase tracking-wider text-muted-foreground bg-muted/20">
                <tr>
                  <th className="px-4 py-2.5 font-bold">#</th>
                  <th className="px-4 py-2.5 font-bold">Item</th>
                  <th className="px-4 py-2.5 font-bold text-center">Qty</th>
                  <th className="px-4 py-2.5 font-bold text-right">
                    {isPurchase ? 'Unit cost' : 'Rate'}
                  </th>
                  {isPurchase && <th className="px-4 py-2.5 font-bold text-center">Received</th>}
                  <th className="px-4 py-2.5 font-bold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {o.items.map((item, idx) => {
                  const short = isPurchase && item.receivedQuantity > 0 && item.receivedQuantity < item.quantity;
                  return (
                    <tr key={item.key || idx} className="hover:bg-muted/30">
                      <td className="px-4 py-2.5 text-muted-foreground">{idx + 1}</td>
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-foreground">{item.name}</p>
                        {item.sku && <p className="text-[10px] text-muted-foreground uppercase mt-0.5">{item.sku}</p>}
                      </td>
                      <td className="px-4 py-2.5 text-center font-bold text-foreground">{item.quantity}</td>
                      <td className="px-4 py-2.5 text-right text-muted-foreground">{inr(item.unitCost ?? item.price)}</td>
                      {isPurchase && (
                        <td className="px-4 py-2.5 text-center">
                          <span className={cn('font-bold', short ? 'text-amber-500' : 'text-emerald-500')}>
                            {item.receivedQuantity || '—'}
                          </span>
                          {item.damagedQuantity > 0 && (
                            <span className="block text-[10px] text-red-500">{item.damagedQuantity} damaged</span>
                          )}
                        </td>
                      )}
                      <td className="px-4 py-2.5 text-right font-bold text-foreground">{inr(item.lineTotal)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Totals */}
      <div className="p-4 rounded-xl border border-border space-y-2">
        <SectionTitle icon={IndianRupee}>Bill summary</SectionTitle>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">
              Subtotal ({isPurchase ? o.quantities.orderedQty : o.totals.itemCount} units)
            </span>
            <span className="font-medium">{inr(o.totals.subTotal)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Discount</span>
              <span className="font-medium text-emerald-500">-{inr(discountAmount)}</span>
            </div>
          )}
          {taxAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax / GST</span>
              <span className="font-medium">{inr(taxAmount)}</span>
            </div>
          )}
          {isPurchase && o.totals.shippingCost > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span className="font-medium">{inr(o.totals.shippingCost)}</span>
            </div>
          )}
          <div className="flex items-center justify-between pt-2.5 mt-1 border-t border-border">
            <span className="font-bold">Grand total</span>
            <span className="text-xl font-bold text-primary">{inr(o.totals.grandTotal)}</span>
          </div>
        </div>
        {isPurchase && o.quantities.receivedQty > 0 && o.quantities.receivedQty !== o.quantities.orderedQty && (
          <p className="flex items-center gap-1.5 text-[11px] text-amber-500 pt-1">
            <Truck className="w-3.5 h-3.5 shrink-0" />
            Only {o.quantities.receivedQty} of {o.quantities.orderedQty} units recorded as received
          </p>
        )}
        {isPurchase && o.quantities.receivedQty === 0 && String(o.status).toLowerCase().includes('received') && (
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-1">
            <Truck className="w-3.5 h-3.5 shrink-0" />
            Stock-in recorded, but per-line received counts were not itemised on this order
          </p>
        )}
      </div>

      {/* Notes */}
      {isPurchase && o.fulfillment.supplierNotes && (
        <div className="p-4 rounded-xl border border-border bg-muted/20">
          <SectionTitle icon={FileText}>Supplier notes</SectionTitle>
          <p className="text-sm text-foreground mt-2 whitespace-pre-wrap">{o.fulfillment.supplierNotes}</p>
        </div>
      )}
    </div>
  );
}
