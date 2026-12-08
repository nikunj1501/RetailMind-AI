# RetailMind AI — AI Insights & Enterprise Action Engine

## 1. Overview

The AI Insights Engine transforms raw predictive algorithms and data mining patterns into prioritized, explainable business intelligence cards and direct retail operational workflows.

---

## 2. Insight Schema Specification (`server/models/AiInsight.js`)

Each insight document adheres to an enterprise intelligence schema:

```typescript
interface AIInsight {
  id: string;
  type: 'STOCKOUT_RISK' | 'DEMAND_FORECAST' | 'SALES_ANOMALY' | 'SUPPLIER_DELAY' | 'PRODUCT_BUNDLE' | 'CUSTOMER_CHURN_RISK';
  category: 'INVENTORY' | 'PROCUREMENT' | 'SALES_TRENDS' | 'PRODUCTS' | 'CUSTOMERS' | 'SUPPLIERS' | 'MARGINS_PROFIT' | 'MARKETING' | 'FESTIVALS';
  
  title: string;
  description: string;
  
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  status: 'NEW' | 'REVIEWED' | 'ACTIONED' | 'RESOLVED' | 'DISMISSED';

  sourceModule: string;       // e.g. 'inventory', 'sales', 'marketing'
  sourceEntityType: string;   // e.g. 'Product', 'Customer', 'Supplier'
  sourceEntityId: string;

  metric: string;             // e.g. 'Units Available vs Forecast'
  currentValue: number;       // e.g. 120
  predictedValue: number;     // e.g. 680
  unit: string;               // e.g. 'units', 'INR', 'days'
  confidence: number;         // e.g. 0.82

  modelId: string;            // e.g. 'demand-forecast-v1'
  modelVersion: string;       // e.g. '1.0.0'

  reason: {
    what: string;             // Detection summary
    why: string;              // Transactional drivers
    prediction: string;       // Numerical expectation
    confidence: string;       // Statistical backing
    action: string;           // Recommended manager review
  };

  recommendation: string;
  recommendedAction: string;  // e.g. 'CREATE_PURCHASE_ORDER', 'CREATE_CAMPAIGN'
  actionModule: string;       // e.g. 'purchases', 'ai-marketing'
  actionRoute: string;

  createdAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
}
```

---

## 3. Supported Insight Categories & Triggers

| Category | Typical Insight Type | Algorithmic Trigger | Recommended Action |
| :--- | :--- | :--- | :--- |
| `INVENTORY` | `STOCKOUT_RISK` | Forecast 30d demand exceeds available inventory + open POs | Review Purchase Order (`CREATE_PURCHASE_ORDER`) |
| `PROCUREMENT` | `SUPPLIER_DELAY` | Supplier delivery time $z\text{-score} > 2.0$ | Switch Supplier / Expedite Restock |
| `SALES_TRENDS` | `SALES_ANOMALY` | Daily revenue drops below $-2.0\sigma$ rolling mean | Audit POS Channels / Review Footfall |
| `PRODUCTS` | `PRODUCT_BUNDLE` | Apriori rule with $Lift > 2.0$, $Confidence > 40\%$ | Create Festival Bundle Offer (`CREATE_CAMPAIGN`) |
| `CUSTOMERS` | `CUSTOMER_CHURN_RISK` | VIP segment customer inactive $> 45$ days | Trigger VIP Retention Broadcast |
| `FESTIVALS` | `DEMAND_FORECAST` | Multi-year CAGR projects demand spike for upcoming season | Pre-Order Bulk Stock / Launch Promo |

---

## 4. Closed-Loop Action Integration

RetailMind AI strictly prevents automated financial ledger commits without user authorization. Instead, actionable insights provide direct workflow handoffs:

### 4.1 Stockout Risk $\rightarrow$ Purchase Order Draft
1. Manager clicks `[Review Purchase Order]` on the insight card.
2. System calls `/api/ai/insights/:id/action`.
3. Backend validates product, computes ROQ (Recommended Order Quantity), identifies the highest-ranked supplier by lead time and fulfillment score, and generates a pre-filled draft `PurchaseOrder`.
4. Manager reviews and approves the order in the Purchases module.

### 4.2 Product Association $\rightarrow$ AI Marketing Campaign
1. Manager clicks `[Create Bundle Campaign]`.
2. Handoff transmits antecedent and consequent products to the AI Marketing suite.
3. Promotional posters and messaging copy are pre-populated with verified Apriori lift metrics.
