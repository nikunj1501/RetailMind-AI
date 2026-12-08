# RetailMind AI — Enterprise ML & Data Mining Architecture

## 1. System Overview

RetailMind AI incorporates an endogenous, high-performance Data Mining and Machine Learning platform engineered directly atop verified transactional retail databases (MongoDB).

The platform enforces a closed-loop continuous intelligence architecture:

```
                      RETAILMIND AI PLATFORM
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
    Sales & POS           Inventory           Customers
          │                   │                   │
          ▼                   ▼                   ▼
      Purchasing          Suppliers           Marketing
          └───────────────────┬───────────────────┘
                              │
                              ▼
                        DATA PIPELINE
             (Sanitization, Outliers, Integrity)
                              │
                              ▼
                     FEATURE ENGINEERING
              (Lags, Seasonality, RFM, Baskets)
                              │
                              ▼
                          ML ENGINE
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
     Forecasting         Data Mining      Anomaly Detection
   (OLS/Autoreg)       (Apriori/KMeans)       (Z-Scores)
          └───────────────────┬───────────────────┘
                              │
                              ▼
                      PREDICTION ENGINE
             (Stored Forecasts & Confidence Bounds)
                              │
                              ▼
                      AI INSIGHT ENGINE
             (Categorized Decision Explanations)
                              │
                              ▼
                    RECOMMENDATION ENGINE
             (Procurement, Bundling, Campaigns)
                              │
                              ▼
                         RETAIL ACTIONS
          (Pre-filled POs, Visual Promos, Bundles)
                              │
                              ▼
                      MODEL EVALUATION
              (Actual vs Forecast: MAE, MAPE)
```

---

## 2. Logical Architecture Layers

RetailMind AI decouples intelligence into 10 modular, cohesive layers:

### Layer A: Data Collection Layer
- Extracts raw documents from active transactional collections: `Sale`, `Product`, `Customer`, `Supplier`, `PurchaseOrder`, `Festival`, and `Campaign`.
- Operates as a read-only stream without locking transaction tables.

### Layer B: Data Preparation & Sanitization Layer (`server/ml/dataPipeline.js`)
- Excludes cancelled (`CANCELLED`) and refunded transactions.
- Discards non-positive quantities ($quantity \le 0$) and corrupted/zero prices ($price \le 0$).
- Sanitizes dates, ensuring only parseable ISO timestamps enter training tensors.
- Filters out inactive or archived catalog records.

### Layer C: Feature Engineering Layer
- **Time-Series Features**: Autoregressive lag-1 ($y_{t-1}$), 7-day rolling sales velocities, day-of-week one-hot seasonality ($D_1 \dots D_7$), weekend indicator, and active festival binary indicators.
- **Customer RFM Features**: Recency (days since latest completed order), Frequency (total valid invoices), Monetary (cumulative gross spend), Average Order Value (AOV).
- **Market Basket Matrices**: Binary occurrence vectors mapping item co-purchases per unique `billNumber` or transaction ID.

### Layer D: Data Mining Layer
- **Association Mining (`server/ml/associationMining.js`)**: Pure algorithmic Apriori implementation computing itemset Support, directional Rule Confidence, and Lift ($Lift > 1.0$).
- **Customer Segmentation (`server/ml/rfmSegmentation.js`)**: Normalized Euclidean distance K-Means clustering with deterministic initial seeds ($k=5$), classifying shoppers into VIP, Loyal, Regular, New, At Risk, and Dormant.

### Layer E: Machine Learning Layer
- **Multi-variate OLS Sales Forecaster (`server/ml/salesForecaster.js`)**: Ridge-regularized ordinary least squares regression estimating baseline daily velocity, trend slope, and cyclical day-of-week multipliers.
- **Product Demand Forecaster (`server/ml/demandForecaster.js`)**: Weighted 14-day velocity demand projection accounting for current stock, open purchase orders, and supplier lead times.
- **Campaign & Festival Forecaster (`server/ml/campaignForecaster.js`)**: Multi-year CAGR (Compound Annual Growth Rate) trend projection over historical iterations (e.g. Diwali 2023, 2024, 2025).

### Layer F: Prediction Engine & Persistence Layer (`server/models/MLPrediction.js`)
- Persists all forecasted values with point estimates, lower confidence bounds ($-15\%$), and upper confidence bounds ($+15\%$).
- Stores model identifier (`modelId`) and version (`modelVersion`) for full auditability.

### Layer G: Insight Generation Layer (`server/models/AiInsight.js`)
- Generates structured, explainable insight documents.
- Every insight contains the 5-point explanation schema:
  1. **WHAT**: Phenomenon detected.
  2. **WHY**: Underlying transactional drivers.
  3. **PREDICTION**: Expected future values and numerical gap.
  4. **CONFIDENCE**: Statistical certainty percentage.
  5. **ACTION**: Explicit review procedure and routing link.

### Layer H: Recommendation Layer (`server/ml/replenishmentEngine.js`)
- Computes Recommended Order Quantity:
  $$\text{ROQ} = \max(0, \text{Demand} + \text{SafetyStock} - \text{CurrentStock} - \text{OpenPO})$$
- Evaluates candidate suppliers based on verified on-time delivery rates, lead times, and fulfillment reliability.

### Layer I: Automated Action Layer
- Closed-loop execution:
  - Inventory Stockout Risk $\rightarrow$ Pre-filled draft Purchase Order generated in purchasing workflow.
  - Product Bundle Opportunity $\rightarrow$ Automated Campaign Draft configured in AI Marketing.
- Strictly requires human review and confirmation prior to financial ledger commitments.

### Layer J: Model Evaluation Layer (`server/ml/evaluationEngine.js`)
- Closed-loop backtesting: Automatically pairs historical predictions whose forecast horizon has passed with actual retail transactions.
- Computes Mean Absolute Error (MAE), Root Mean Squared Error (RMSE), and Mean Absolute Percentage Error (MAPE).

---

## 3. Technology Stack & Execution Model

- **Engine Execution**: Native high-performance Node.js / JavaScript vector & matrix operations.
- **Persistence**: MongoDB with Mongoose ODM.
- **Concurrency**: Non-blocking background evaluation orchestrator (`server/ml/aiOrchestrator.js`).
- **Guarantees**: Zero fake numbers, zero `Math.random()`, transparent `INSUFFICIENT_DATA` guards.
