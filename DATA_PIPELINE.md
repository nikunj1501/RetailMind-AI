# RetailMind AI — Data Engineering & Processing Pipeline

## 1. Pipeline Overview

The RetailMind AI Data Pipeline transforms noisy, real-world retail transactions into structured, normalized feature tensors suitable for statistical learning and association mining.

```
                      Retail Operational Collections
              [Sale, Product, Customer, Supplier, PO]
                                 │
                                 ▼
                     Integrity & Sanitization
              (Exclude Cancelled, Invalid, Negative)
                                 │
                                 ▼
                      Feature Extraction Engines
           ┌─────────────────────┼─────────────────────┐
           ▼                     ▼                     ▼
     Time Series            RFM Vectors         Basket Sets
   (Daily Revenue)      (Recency, Freq, Spend)   (Itemsets)
           │                     │                     │
           ▼                     ▼                     ▼
     Sales/Demand             K-Means               Apriori
      Forecaster            Clustering               Rules
```

---

## 2. Sanitization & Cleansing Rules

1. **Transaction Status Filtering**:
   - `status: { $ne: 'CANCELLED' }` is enforced across all analytics extractions.
   - Refunded or voided line items are discarded.
2. **Quantity and Price Bounds**:
   - Line items with `quantity <= 0` or `price <= 0` are excluded.
3. **Date Validation**:
   - Timestamps must parse to valid ECMAScript dates (`!isNaN(date.getTime())`).
   - Transactions outside reasonable historical envelopes ($< 2000$ or $> 2100$) are rejected.
4. **Inactive Entity Handling**:
   - Products marked `isActive: false` or archived are excluded from future replenishment recommendations.

---

## 3. Data Extraction Modules (`server/ml/dataPipeline.js`)

### 3.1 Market Basket Extraction (`extractBaskets`)
- Groups valid completed `Sale` records by unique `billNumber` or `orderNumber`.
- Extracts item identifier and sanitized name arrays per transaction:
  $$T_k = \{ \text{item}_1, \text{item}_2, \dots, \text{item}_m \}$$
- Filters out single-item baskets when computing co-purchase matrices.

### 3.2 Customer RFM Extraction (`extractCustomerRFM`)
- Aggregates each customer's lifetime purchase history:
  - **Recency**: $\text{DaysSinceLastPurchase} = \frac{T_{\text{now}} - \max(T_{\text{sale}})}{86,400,000}$
  - **Frequency**: Count of non-cancelled order records.
  - **Monetary**: $\sum \text{grandTotal}$.
  - **AOV**: $\frac{\text{Monetary}}{\text{Frequency}}$.

### 3.3 Daily Time-Series Aggregation (`extractDailyTimeSeries`)
- Buckets valid transactions into discrete calendar days:
  $$\text{Day}_d = \{ \text{Date}, \; \text{Revenue}, \; \text{OrderCount}, \; \text{UnitsSold}, \; \text{DayOfWeek}, \; \text{IsWeekend} \}$$
- Zero-fills inactive calendar dates across the sample window to prevent artificial time-compression distortion in autoregressive lags.

---

## 4. Data Readiness & Health Guardrails (`checkDataHealth`)

Before running resource-intensive model retraining or returning predictions, the pipeline audits database volume:

```javascript
{
  salesRecords: 186,
  uniqueProducts: 7,
  activeCustomers: 16,
  campaignRecords: 4,
  historicalDays: 75,
  readiness: {
    salesForecast: "READY",        // Threshold: >= 10 transactions
    demandForecast: "READY",       // Threshold: >= 3 products & sales
    campaignForecast: "READY",     // Threshold: >= 2 campaign iterations
    associationMining: "READY",    // Threshold: >= 10 multi-item baskets
    rfmSegmentation: "READY"       // Threshold: >= 5 customers
  }
}
```

If any readiness threshold is not met, the engine returns a transparent `INSUFFICIENT_DATA` response containing the exact count of available records versus the required dataset minimum.
