# RetailMind AI — Machine Learning & Data Mining Explanation

RetailMind AI separates **deterministic mathematical Machine Learning** from **Generative AI**:

- **Deterministic ML & Data Mining (`server/ml/`)**: All forecasting, clustering, association rule mining, anomaly detection, inventory replenishment, and accuracy backtesting run purely in Node.js against live MongoDB collections (`Sale`, `Product`, `Customer`, `PurchaseOrder`, `Supplier`, `Festival`, `Campaign`, `InventoryLog`, `MLModel`, `MLPrediction`, `AiInsight`). They never rely on LLMs for numerical calculations.
- **Generative AI Layer (`server/services/gemini/`)**: Uses the official `@google/genai` SDK (default model `gemini-3.5-flash-lite`) exclusively for natural-language marketing copy, ad headlines/CTAs, and festival campaign strategy narratives.

---

## 1. Architecture Overview

```text
MongoDB Collections (Sale, Product, Customer, PurchaseOrder, Supplier, Festival, Campaign)
        │
        ▼
server/ml/dataPipeline.js          (Sanitization, Basket Extraction, RFM, Daily Time Series, Readiness)
        │
        ├──► salesForecaster.js          (Multi-variate OLS + L2 Ridge Regression + Autoregression)
        ├──► demandForecaster.js         (Sales Velocity, Open POs, Stockout Risk)
        ├──► campaignForecaster.js       (Multi-year Festival CAGR & ROI Forecasting)
        ├──► associationMining.js        (Apriori Algorithm: Support, Confidence, Lift)
        ├──► rfmSegmentation.js          (RFM Normalization + K-Means Clustering)
        ├──► anomalyDetection.js         (Z-Score Statistical Outlier Detection)
        ├──► replenishmentEngine.js      (Recommended Order Quantity & Supplier Scoring)
        ├──► evaluationEngine.js         (Actual vs. Forecast Backtesting: MAE, RMSE, MAPE)
        │
        ▼
server/ml/aiOrchestrator.js        (Model Registry, Full Analysis Cycle, Actionable Insights)
```

---

## 2. Core ML Components (`server/ml/`)

### 2.1 Data Pipeline & Readiness (`server/ml/dataPipeline.js`)
Prepares clean, validated datasets from MongoDB before any model runs:
- **`getSanitizedSales(filter)`**: Excludes `Cancelled` and `Refunded` transactions and normalizes sale totals (`grandTotal` / `totalAmount`) and item quantities.
- **`extractTransactionBaskets()`**: Groups purchased product titles per transaction into market baskets for Apriori mining.
- **`extractCustomerRFM(referenceDate)`**: Computes **Recency** (days since last purchase), **Frequency** (order count), and **Monetary** (total INR spend) per customer.
- **`extractDailySalesTimeSeries()`**: Aggregates daily revenue and order counts into a continuous chronological series.
- **`getDataHealthAndReadiness()`**: Reports dataset counts and readiness flags so models transparently report `INSUFFICIENT_DATA` instead of fabricating predictions when historical records are sparse.

### 2.2 Multi-Variate Sales Forecaster (`server/ml/salesForecaster.js`)
Predicts future daily/weekly/monthly revenue and order volume (`forecastSales(horizonDays)`):
- **Algorithm**: **Ordinary Least Squares (OLS) Linear Regression** (`fitLinearRegression(X, y)`) with **L2 Ridge Regularization** (`+ 0.001` on the diagonal of $X^T X$) to prevent singular matrices.
- **Engineered Features**:
  - `t`: Chronological trend index
  - `lag_1`: Previous day's sales (autoregressive term)
  - `lag_7`: Sales from 7 days prior (weekly periodicity)
  - `day_of_week`: Cyclical day-of-week index
  - `is_weekend`: Binary weekend lift indicator
- **Output**: Forward daily predictions with lower/upper confidence bounds and model status.

### 2.3 Product Demand Forecaster (`server/ml/demandForecaster.js`)
Estimates SKU-level demand and stockout risk (`forecastProductDemand(productId, horizonDays)`):
- **Inputs**: Historical sanitized sales per product, current inventory (`currentStock` / `stockQuantity`), and **Open Purchase Orders** (`Ordered`, `Acknowledged`, `In Transit`, `SENT_TO_SUPPLIER`, `ACKNOWLEDGED`, `DISPATCHED`, `IN_TRANSIT`).
- **Outputs**: Daily sales velocity (units/day), projected demand over `horizonDays`, net projected shortage after accounting for incoming POs, and risk tier (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).

### 2.4 Festival & Campaign Multi-Year Forecaster (`server/ml/campaignForecaster.js`)
Forecasts upcoming festival or promotional performance (`forecastCampaign(campaignOrFestivalId, festivalNameQuery)`):
- **Algorithm**: Matches historical `Festival` and `Campaign` records by event keyword (e.g., Diwali, Navratri) and computes **Compound Annual Growth Rate (CAGR)** across revenue, order count, and Average Order Value (AOV).
- **Outputs**: Expected revenue, projected orders, expected ROI, and year-over-year comparison commentary.

### 2.5 Product Association Mining (`server/ml/associationMining.js`)
Discovers frequently co-purchased product bundles (`mineAssociationRules(options)`):
- **Algorithm**: **Apriori Algorithm** over transaction baskets.
- **Default Thresholds**: Minimum support `0.05` (5%), minimum confidence `0.20` (20%), minimum lift `1.05`.
- **Metrics**:
  - $\text{Support}(A \rightarrow B) = \frac{\text{count}(A \cap B)}{N}$
  - $\text{Confidence}(A \rightarrow B) = \frac{\text{count}(A \cap B)}{\text{count}(A)}$
  - $\text{Lift}(A \rightarrow B) = \frac{\text{Confidence}(A \rightarrow B)}{\text{Support}(B)}$
- **Integration**: Feeds directly into **AI Marketing → ML Recommendations**, where high-lift pairs (such as `Boat Airdopes 141 Wireless Earbuds + Boat Wave Call Smartwatch`) can be launched into **Visual Ad Studio** or **Omnichannel Copy Suite** in Dual Product mode.

### 2.6 Customer Segmentation (`server/ml/rfmSegmentation.js`)
Groups customers into actionable marketing cohorts (`performCustomerSegmentation()`):
- **Algorithm**: **K-Means Clustering** (`kMeansClustering(dataPoints, k = 4, maxIterations = 30)`) applied to **Min-Max normalized** `[Recency, Frequency, Monetary]` vectors.
- **Segments (`classifyRFMSegment`)**: `VIP`, `Loyal`, `Regular`, `New`, `At Risk`, and `Dormant`.
- **Integration**: Powers targeted win-back and VIP privilege campaigns in **ML Recommendations**.

### 2.7 Statistical Anomaly Detection (`server/ml/anomalyDetection.js`)
Monitors operational and financial outliers (`detectAnomalies()`):
- **Algorithm**: **Z-Score** analysis ($Z = \frac{x - \mu}{\sigma}$) and rolling-window baseline comparisons.
- **Detects**:
  1. Sudden daily revenue drops or spikes
  2. Unusual purchase unit cost increases vs. product baseline
  3. Supplier delivery delay surges
  4. Elevated inventory shrinkage / damage logs
  5. Margin compression or negative-margin products

### 2.8 Smart Replenishment & Supplier Intelligence (`server/ml/replenishmentEngine.js`)
Translates demand forecasts into concrete procurement actions:
- **`calculateSmartReplenishments()`**: Evaluates 30-day demand forecasts, current stock, open POs, safety stock, and lead times to compute **Recommended Order Quantity (ROQ)** for at-risk SKUs.
- **`analyzeSuppliersIntelligence()`**: Ranks active suppliers by on-time delivery, fulfillment rate, and cost competitiveness to recommend the best supplier and ETA.

### 2.9 Actual vs. Forecast Evaluation Engine (`server/ml/evaluationEngine.js`)
Backtests stored `MLPrediction` records whose `forecastDate` has passed against actual `Sale` outcomes (`evaluatePredictions()`):
- **Metrics Computed**:
  - **MAE** (Mean Absolute Error)
  - **RMSE** (Root Mean Squared Error)
  - **MAPE** (Mean Absolute Percentage Error)
- Updates `MLModel` performance metrics in MongoDB for ongoing accuracy tracking.

### 2.10 AI Orchestrator (`server/ml/aiOrchestrator.js`)
Coordinates the full intelligence lifecycle:
- **`initModelRegistry()`**: Ensures all models are registered in the `MLModel` collection.
- **`runFullIntelligenceAnalysis()`**: Runs forecasting, segmentation, association mining, anomaly detection, and replenishment in sequence, persists `MLPrediction` records, and generates prioritized `AiInsight` records that support closed-loop actions (e.g., auto-generating draft Purchase Orders).

---

## 3. Generative AI Complement (`server/services/gemini/`)

While `server/ml/` handles all quantitative predictions and mining, `server/services/gemini/` (`geminiClient.js`, `geminiConfig.js`, `geminiModelResolver.js`, `geminiErrorHandler.js`, `geminiHealthCheck.js`) uses `@google/genai` (`gemini-3.5-flash-lite`) for:
- **Visual Ad Studio**: Generating concise campaign headlines, subheadlines, CTAs, and product benefit bullets.
- **Omnichannel Copy Suite**: Drafting WhatsApp, SMS, Email, Social, and Banner copy for single or multi-product combos.
- **Festival Campaigns (`server/controllers/festivalController.js`)**: Generating executive strategy summaries from historical festival and product stats.

---

## 4. Key API Endpoints (`server/routes/aiRoutes.js`)

| Endpoint | Purpose |
| :--- | :--- |
| `GET /api/ai/health` | Data pipeline readiness + live Gemini API health check |
| `POST /api/ai/retrain` | Runs `runFullIntelligenceAnalysis()` across all ML engines |
| `GET /api/ai/models` | Lists registered ML models and their evaluation metrics |
| `GET /api/ai/evaluation` | Runs `evaluatePredictions()` (MAE, RMSE, MAPE) |
| `GET /api/ai/forecasts` | Sales forecast (`salesForecaster.js`) |
| `GET /api/ai/forecasts/demand` | Product demand & stockout risk (`demandForecaster.js`) |
| `GET /api/ai/forecasts/campaign` | Multi-year festival/campaign forecast (`campaignForecaster.js`) |
| `GET /api/ai/associations` | Apriori product bundle rules (`associationMining.js`) |
| `GET /api/ai/customers/segments` | K-Means RFM customer segments (`rfmSegmentation.js`) |
| `GET /api/ai/anomalies` | Z-score anomaly alerts (`anomalyDetection.js`) |
| `GET /api/ai/suppliers/analysis` | Smart replenishment & supplier intelligence |
