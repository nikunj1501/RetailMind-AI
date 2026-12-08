# RetailMind AI — ML & Data Mining API Documentation

All AI & Machine Learning endpoints are secured via JWT bearer authentication (`protect` middleware) and prefixed under `/api/ai`.

---

## 1. Intelligence & Insights Endpoints

### 1.1 List AI Insights
- **Endpoint**: `GET /api/ai/insights`
- **Query Parameters**:
  - `category`: Filter by category (`INVENTORY`, `PROCUREMENT`, `SALES_TRENDS`, `PRODUCTS`, `CUSTOMERS`, `SUPPLIERS`, `MARGINS_PROFIT`, `MARKETING`, `FESTIVALS`).
  - `status`: Filter by lifecycle status (`NEW`, `REVIEWED`, `ACTIONED`, `RESOLVED`, `DISMISSED`).
  - `priority`: Filter by priority (`LOW`, `NORMAL`, `HIGH`, `URGENT`).
  - `limit`: Number of records to return (default: `50`).
- **Response**:
```json
{
  "success": true,
  "count": 6,
  "data": [
    {
      "_id": "67401a...",
      "type": "STOCKOUT_RISK",
      "category": "INVENTORY",
      "title": "Smartwatch Demand Exceeds Projected Stock",
      "currentValue": 120,
      "predictedValue": 680,
      "unit": "units",
      "confidence": 0.82,
      "recommendation": "Review procurement quantity immediately.",
      "recommendedAction": "CREATE_PURCHASE_ORDER",
      "status": "NEW"
    }
  ]
}
```

### 1.2 Update Insight Lifecycle Status
- **Endpoint**: `PUT /api/ai/insights/:id/status`
- **Request Body**:
```json
{
  "status": "REVIEWED"
}
```

### 1.3 Execute Action on Insight
- **Endpoint**: `POST /api/ai/insights/:id/action`
- **Response**:
```json
{
  "success": true,
  "message": "Created draft Purchase Order PO-1727783921 for Boat Wave Call Smartwatch",
  "purchaseOrder": { ... }
}
```

---

## 2. Machine Learning & Forecasting Endpoints

### 2.1 Sales Econometric Forecaster
- **Endpoint**: `GET /api/ai/forecasts`
- **Query Parameters**:
  - `days`: Horizon duration (`7`, `14`, `30`, default: `30`).
- **Response**:
```json
{
  "success": true,
  "modelId": "sales-forecast-ols-v1",
  "forecast": {
    "forecastDays": 30,
    "predictedTotalRevenue": 145200,
    "predictedTotalOrders": 78,
    "averageDailyRevenue": 4840,
    "dailyForecast": [
      {
        "date": "2026-10-02",
        "dayOfWeek": 5,
        "predictedRevenue": 5120,
        "lowerBound": 4352,
        "upperBound": 5888
      }
    ]
  }
}
```

### 2.2 Product Demand Forecaster
- **Endpoint**: `GET /api/ai/products/:productId/forecast` or `GET /api/ai/forecasts/demand`
- **Response**:
```json
{
  "success": true,
  "modelId": "demand-forecast-v1",
  "forecasts": [
    {
      "productId": "673f8...",
      "productName": "Boat Wave Call Smartwatch",
      "currentStock": 120,
      "openPO": 100,
      "projectedDemand30d": 680,
      "daysOfSupply": 5.3,
      "stockoutRisk": "HIGH",
      "shortage": 460
    }
  ]
}
```

### 2.3 Festival & Campaign Forecaster
- **Endpoint**: `GET /api/ai/campaigns/:campaignId/forecast` or `GET /api/ai/forecasts/campaign`
- **Query Parameters**:
  - `name`: Festival name keyword (e.g. `Diwali`, `Navratri`).
- **Response**:
```json
{
  "success": true,
  "status": "READY",
  "festivalName": "Diwali",
  "forecastYear": 2026,
  "confidence": 0.89,
  "forecast": {
    "revenue": 1820000,
    "orders": 910,
    "units": 1547,
    "customers": 801,
    "expectedROI": 264
  },
  "comparison": {
    "growthRatePercent": 18.2,
    "commentary": "Projected +18.2% revenue growth based on historical 3-year festival trend."
  }
}
```

---

## 3. Data Mining & Anomaly Endpoints

### 3.1 Market Basket Product Associations
- **Endpoint**: `GET /api/ai/associations`
- **Query Parameters**:
  - `minSupport`: Minimum support threshold (default: `0.05`).
  - `minConfidence`: Minimum confidence threshold (default: `0.35`).
- **Response**:
```json
{
  "success": true,
  "rules": [
    {
      "antecedent": ["Boat Wave Call Smartwatch"],
      "consequent": ["Boat Airdopes 141"],
      "support": 0.14,
      "confidence": 0.64,
      "lift": 2.41
    }
  ]
}
```

### 3.2 Customer RFM Segments
- **Endpoint**: `GET /api/ai/customers/segments`
- **Response**:
```json
{
  "success": true,
  "totalCustomers": 16,
  "segmentDistribution": {
    "VIP": 4,
    "Loyal": 5,
    "Regular": 3,
    "New": 2,
    "At Risk": 1,
    "Dormant": 1
  }
}
```

### 3.3 Statistical Anomaly Detection
- **Endpoint**: `GET /api/ai/anomalies`
- **Response**:
```json
{
  "success": true,
  "totalAnomalies": 2,
  "anomalies": [
    {
      "type": "SALES_SPIKE_OR_DROP",
      "zScore": -2.34,
      "message": "Unusual daily revenue drop: ₹1,200 vs rolling average of ₹8,400"
    }
  ]
}
```

---

## 4. Model Operations & Governance

### 4.1 Retrain All ML Engines
- **Endpoint**: `POST /api/ai/retrain`
- **Response**:
```json
{
  "success": true,
  "message": "Full ML and Data Mining analysis cycle completed successfully.",
  "results": {
    "salesForecast": { "modelId": "sales-forecast-ols-v1", "recordsTrained": 75 },
    "associations": { "rulesMined": 1 },
    "segments": { "customersSegmented": 16 },
    "anomalies": { "anomaliesDetected": 2 },
    "insightsCreated": 6
  }
}
```

### 4.2 Data Health & Readiness Audit
- **Endpoint**: `GET /api/ai/health`
- **Response**:
```json
{
  "success": true,
  "health": {
    "salesRecords": 186,
    "uniqueProducts": 7,
    "activeCustomers": 16,
    "campaignRecords": 4,
    "historicalDays": 75,
    "readiness": {
      "salesForecast": "READY",
      "demandForecast": "READY",
      "campaignForecast": "READY"
    }
  }
}
```

### 4.3 Model Evaluation & Validation
- **Endpoint**: `GET /api/ai/evaluation`
- **Response**:
```json
{
  "success": true,
  "aggregate": {
    "mae": 1150,
    "rmse": 1420,
    "mape": 8.4,
    "evaluatedPredictions": 12
  }
}
```
