# RetailMind AI — Machine Learning Models & Algorithms

## 1. Registered Models Overview

All mathematical algorithms and statistical models in RetailMind AI are registered in the `MLModel` schema and tracked with execution metrics, training timestamps, and data volume records:

| Model ID | Target Module | Algorithm Family | Validation Metric | Status |
| :--- | :--- | :--- | :--- | :--- |
| `sales-forecast-ols-v1` | Sales & POS / Analytics | Multi-variate OLS Regression + Autoregression Lag-1 | MAPE / MAE | READY |
| `demand-forecast-v1` | Inventory / SCM | Weighted Velocity + Safety Stock Gap Analysis | MAE (Units) | READY |
| `campaign-forecast-v1` | Festivals / AI Marketing | Multi-Year Bounded CAGR Trend Extrapolation | MAPE (%) | READY |
| `rfm-kmeans-v1` | Customers / Marketing | Normalized Euclidean K-Means Clustering ($k=5$) | Silhouette Index | READY |
| `association-apriori-v1` | Merchandising / Bundles | Frequent Itemset Apriori ($Support \ge 0.05$) | Lift Factor | READY |
| `anomaly-zscore-v1` | Finance / Auditing | Statistical Standardized Z-Score Deviation | $|z| > 2.0\sigma$ | READY |

---

## 2. Model Formulations & Mechanics

### 2.1 Multi-Variate Sales Forecaster (`sales-forecast-ols-v1`)

- **Objective**: Forecast daily and aggregate gross sales revenue over 7-day to 30-day forecast horizons.
- **Input Feature Vector**:
  $$\mathbf{x}_t = [1, \; t, \; y_{t-1}, \; \text{IsWeekend}_t, \; D_{\text{dow}, t}]$$
  where:
  - $t$: Normalized chronological trend step.
  - $y_{t-1}$: Autoregressive revenue of the immediately preceding day.
  - $\text{IsWeekend}_t \in \{0, 1\}$: Binary retail footfall multiplier.
  - $D_{\text{dow}, t}$: Day-of-week seasonality weight.
- **Formulation**:
  Ridge-regularized Normal Equations:
  $$\mathbf{w} = (\mathbf{X}^T \mathbf{X} + \lambda \mathbf{I})^{-1} \mathbf{X}^T \mathbf{y}$$
  with L2 penalty $\lambda = 0.01$ ensuring invertibility even on sparse datasets.
- **Confidence Intervals**:
  80% prediction corridors are computed using the standard error of regression ($s_e$):
  $$\hat{y}_t \pm 1.28 \cdot s_e$$

---

### 2.2 Product Demand Forecaster (`demand-forecast-v1`)

- **Objective**: Predict product unit demand over a 30-day horizon to detect stockout vulnerability.
- **Input Metrics**:
  - $V_{14}$: Exponentially weighted 14-day sales velocity (recent 7 days weighted 1.5x).
  - $S_{\text{current}}$: Available warehouse stock.
  - $PO_{\text{open}}$: Undelivered purchase order units.
  - $SS$: Safety stock threshold based on category lead time variability.
- **Equations**:
  $$\text{Demand}_{30d} = \max(1, \lceil V_{14} \cdot 30 \rceil)$$
  $$\text{Projected Available} = S_{\text{current}} + PO_{\text{open}} - SS$$
  $$\text{Shortage} = \max(0, \text{Demand}_{30d} - \text{Projected Available})$$
  $$\text{Days of Supply} = \frac{S_{\text{current}}}{V_{14}}$$
- **Stockout Risk Trigger**:
  If $\text{Days of Supply} \le 14$ or $\text{Shortage} > 0$, flagged as `HIGH` severity.

---

### 2.3 Festival & Campaign Multi-Year Forecaster (`campaign-forecast-v1`)

- **Objective**: Predict upcoming festival revenue, order counts, and customer attendance from historical multi-year iterations.
- **Growth Rate (CAGR)**:
  $$\text{CAGR} = \left(\frac{R_{\text{latest}}}{R_{\text{first}}}\right)^{\frac{1}{n - 1}} - 1$$
  Bounded to realistic retail expansion ranges: $-20\% \le g \le +45\%$.
- **Forecast Projections**:
  $$\hat{R}_{\text{next}} = R_{\text{latest}} \cdot (1 + g)$$
  $$\hat{\text{Orders}}_{\text{next}} = \frac{\hat{R}_{\text{next}}}{\text{AOV}_{\text{prev}}}$$
  $$\hat{\text{Units}}_{\text{next}} = \hat{\text{Orders}}_{\text{next}} \cdot \text{UnitsPerOrder}_{\text{prev}}$$
- **Strict Guardrail**:
  Requires at least 2 distinct historical campaign records. If $< 2$, returns `status: INSUFFICIENT_DATA` with explicit requirements.

---

### 2.4 Market Basket Association Mining (`association-apriori-v1`)

- **Objective**: Discover high-probability product co-purchases from basket transactions.
- **Calculations**:
  $$\text{Support}(A \cup B) = \frac{|\{T \mid A \subseteq T \land B \subseteq T\}|}{|T|}$$
  $$\text{Confidence}(A \Rightarrow B) = \frac{\text{Support}(A \cup B)}{\text{Support}(A)}$$
  $$\text{Lift}(A \Rightarrow B) = \frac{\text{Confidence}(A \Rightarrow B)}{\text{Support}(B)}$$
- **Rule Selection Thresholds**:
  - $\text{Support} \ge 0.05$ (at least 5% of total shopping baskets)
  - $\text{Confidence} \ge 0.35$ (at least 35% probability of buying B given A)
  - $\text{Lift} > 1.0$ (statistically positive correlation)

---

### 2.5 Customer RFM Segmentation (`rfm-kmeans-v1`)

- **Objective**: Unsupervised clustering of customer database based on Recency, Frequency, and Monetary scores.
- **Normalization**:
  All features are min-max scaled into $[0, 1]$:
  $$\tilde{x} = \frac{x - x_{\min}}{x_{\max} - x_{\min}}$$
- **Clustering**:
  Standard Euclidean K-Means clustering with deterministic centroid seeds classifying shoppers into 6 strategic segments:
  - **VIP**: Low recency, top monetary spend, high repeat cadence.
  - **Loyal**: Consistent repeat buyers with dependable revenue.
  - **Regular**: Average frequency and standard basket value.
  - **New**: Recent first-time purchasers.
  - **At Risk**: High previous spend but no orders in $> 45$ days.
  - **Dormant**: Inactive for $> 90$ days with low frequency.

---

### 2.6 Statistical Anomaly Detection (`anomaly-zscore-v1`)

- **Objective**: Detect revenue collapse, abnormal purchasing costs, supplier delivery latency spikes, and inventory shrinkage.
- **Formulation**:
  $$z = \frac{x_i - \mu}{\sigma}$$
  where $\mu$ is the rolling mean and $\sigma$ is the sample standard deviation.
- **Classification**:
  Points with $|z| \ge 2.0$ are classified as significant anomalies, generating actionable insight records for managerial review.
