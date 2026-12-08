const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const refOf = (v) => {
  if (!v) return '';
  if (typeof v === 'object') return v.companyName || v.name || v.title || v._id || '';
  return String(v);
};

const idOf = (v) => {
  if (!v) return null;
  if (typeof v === 'object') return v._id || null;
  return String(v);
};

export const inr = (v) => `₹${num(v).toLocaleString('en-IN')}`;

export const dateLabel = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const dateTimeLabel = (d) =>
  d
    ? new Date(d).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : '—';

export function normalizeSaleItem(item = {}) {
  const quantity = num(item.quantity);
  const price = num(item.price);
  const discount = num(item.discount);
  return {
    key: item._id || `${item.productName || item.name || 'line'}-${quantity}`,
    name: item.productName || item.name || 'Unnamed product',
    sku: item.sku || '',
    quantity,
    price,
    discount,
    lineTotal: num(item.subtotal) || quantity * price - discount,
  };
}

export function normalizeSale(sale = {}) {
  const items = (sale.items || []).map(normalizeSaleItem);
  const subTotal = num(sale.subTotal) || items.reduce((s, i) => s + i.price * i.quantity, 0);
  const taxAmount = num(sale.taxAmount || sale.tax);
  const discountAmount = num(sale.discountTotal || sale.discountAmount);
  const grandTotal =
    num(sale.grandTotal || sale.totalAmount || sale.finalTotal) ||
    Math.max(0, subTotal + taxAmount - discountAmount);

  return {
    kind: 'sale',
    id: sale._id,
    reference:
      sale.orderNumber ||
      sale.billNumber ||
      sale.invoiceNo ||
      `SALE-${String(sale._id || '').slice(-6).toUpperCase()}`,
    date: sale.createdAt,
    status: sale.paymentStatus || 'Completed',
    customer: {
      id: idOf(sale.customerId || sale.customer),
      name: sale.customerName || 'Walk-in Customer',
      phone: sale.customerPhone || '',
    },
    payment: {
      mode: sale.paymentMethod || sale.paymentMode || sale.payMode || 'UPI',
      status: sale.paymentStatus || 'Completed',
    },
    salesPerson: refOf(sale.salesPersonId) || sale.createdBy || 'Staff',
    campaign: {
      id: idOf(sale.campaignId),
      promotionId: sale.promotionId || '',
      couponCode: sale.couponCode || '',
    },
    items,
    totals: {
      itemCount: items.reduce((s, i) => s + i.quantity, 0),
      subTotal,
      taxAmount,
      discountAmount,
      grandTotal,
    },
  };
}

export function normalizePurchaseItem(item = {}) {
  const quantity = num(item.quantity || item.orderedQuantity);
  const unitCost = num(item.unitCost || item.costPrice);
  return {
    key: item._id || `${item.productName || item.name || 'line'}-${quantity}`,
    name: item.productName || item.name || refOf(item.productId || item.product) || 'Unnamed product',
    sku: item.sku || '',
    quantity,
    unitCost,
    tax: num(item.tax),
    discount: num(item.discount),
    lineTotal: num(item.totalCost) || quantity * unitCost,
    receivedQuantity: num(item.receivedQuantity),
    damagedQuantity: num(item.damagedQuantity),
  };
}

export function normalizePurchaseOrder(po = {}) {
  const items = (po.items || []).map(normalizePurchaseItem);
  const orderedQty = items.reduce((s, i) => s + i.quantity, 0);
  const receivedQty = items.reduce((s, i) => s + i.receivedQuantity, 0);
  const damagedQty = items.reduce((s, i) => s + i.damagedQuantity, 0);
  const subTotal = num(po.subtotal) || items.reduce((s, i) => s + i.lineTotal, 0);
  const tax = num(po.tax);
  const discount = num(po.discount);
  const shippingCost = num(po.shippingCost);
  const grandTotal =
    num(po.totalAmount || po.totalCost || po.grandTotalCost) ||
    Math.max(0, subTotal + tax + shippingCost - discount);

  return {
    kind: 'purchase',
    id: po._id,
    reference:
      po.purchaseOrderNumber ||
      po.poNumber ||
      po.orderRef ||
      `PO-${String(po._id || '').slice(-6).toUpperCase()}`,
    date: po.createdAt,
    status: po.status || 'Ordered',
    priority: po.priority || 'Normal',
    supplier: {
      id: idOf(po.supplierId || po.supplier),
      name: po.supplierName || refOf(po.supplierId) || 'Unknown supplier',
    },
    payment: {
      status: po.paymentStatus || 'Pending',
      dueDate: po.paymentDueDate || null,
    },
    fulfillment: {
      expectedDeliveryDate: po.expectedDeliveryDate || null,
      dispatchDate: po.dispatchDate || null,
      receivedDate: po.receivedDate || null,
      trackingNumber: po.trackingNumber || '',
      carrierName: po.carrierName || '',
      supplierInvoiceNumber: po.supplierInvoiceNumber || '',
      supplierNotes: po.supplierNotes || '',
    },
    items,
    quantities: { orderedQty, receivedQty, damagedQty },
    totals: { subTotal, tax, discount, shippingCost, grandTotal },
  };
}

export function normalizeOrder(order, kind) {
  const type = kind || (order?.supplierName || order?.purchaseOrderNumber || order?.poNumber ? 'purchase' : 'sale');
  return type === 'purchase' ? normalizePurchaseOrder(order) : normalizeSale(order);
}

export function salesSummary(sales = []) {
  const orders = sales.map(normalizeSale);
  const totalSpend = orders.reduce((s, o) => s + o.totals.grandTotal, 0);
  const productMap = {};
  orders.forEach((o) => {
    o.items.forEach((i) => {
      const entry = (productMap[i.name] = productMap[i.name] || { name: i.name, quantity: 0, amount: 0 });
      entry.quantity += i.quantity;
      entry.amount += i.lineTotal;
    });
  });
  const products = Object.values(productMap).sort((a, b) => b.amount - a.amount);
  const dates = orders.map((o) => new Date(o.date).getTime()).filter((t) => Number.isFinite(t));
  const modes = {};
  orders.forEach((o) => {
    modes[o.payment.mode] = (modes[o.payment.mode] || 0) + 1;
  });

  return {
    orders,
    orderCount: orders.length,
    totalSpend,
    avgOrderValue: orders.length ? Math.round(totalSpend / orders.length) : 0,
    firstOrderAt: dates.length ? new Date(Math.min(...dates)) : null,
    lastOrderAt: dates.length ? new Date(Math.max(...dates)) : null,
    products,
    paymentModes: modes,
  };
}
