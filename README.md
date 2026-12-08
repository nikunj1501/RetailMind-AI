# RetailMind AI — Intelligent Retail Platform

RetailMind AI is an enterprise-grade intelligent retail system featuring endogenous Data Mining and Machine Learning capabilities built directly on transactional databases. It provides automated demand forecasting, market basket analysis (Apriori), customer segmentation (RFM / K-Means), anomaly detection, and AI-driven business insights.

---

## 🚀 Key Features

- **End-to-End Retail Operations**: POS billing, inventory management, supplier tracking, purchase orders, customer management, and invoicing.
- **Demand Forecasting Engine**: Linear/Autoregressive models with seasonal indexing, confidence intervals, and tracking signals (MAE/MAPE/RMSE).
- **Market Basket Mining (Apriori)**: Automated itemset mining to discover cross-selling opportunities and bundle promotions.
- **Customer Segmentation (RFM / K-Means)**: Automated cohort analysis for targeted marketing campaigns.
- **Anomaly Detection**: Z-Score and statistical anomaly detection for unusual sales, inventory discrepancies, and margin leaks.
- **AI Decision Explanations**: Explainable AI recommendations powered by statistical heuristics and optional Google Gemini / OpenAI integrations.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, Recharts, Framer Motion, Radix UI, TanStack Query & Table
- **Backend**: Node.js, Express 5, MongoDB (Mongoose)
- **AI / ML**: In-engine statistical computing (`simple-statistics`), Google Gen AI SDK (`@google/genai`)
- **Linting & Tooling**: Oxlint, Concurrently

---

## 📦 Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB instance running locally or hosted (e.g. MongoDB Atlas)

### Installation

1. Download or copy the project folder to your machine and move into it:
   ```bash
   cd RetailMindAi
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   Create a `.env` file in the project root and set your MongoDB connection string:
   ```bash
   MONGODB_URI=mongodb://127.0.0.1:27017/retailmind_ai
   JWT_SECRET=your_super_secret_jwt_key_here
   PORT=5000
   ```

   | Variable | Required | Description |
   |---|---|---|
   | `MONGODB_URI` | yes | Connection string for the database (local or MongoDB Atlas). `MONGO_URI` is accepted as an alias. |
   | `JWT_SECRET` | yes | Secret used to sign and verify authentication tokens. |
   | `PORT` | no | Express API port, defaults to `5000`. |
   | `GEMINI_API_KEY` | no | Enables natural-language AI explanations. Without it the insight endpoints still return rule-based results. |

4. Run development servers (Client + API):
   ```bash
   npm run dev
   ```

The client will be accessible at `http://localhost:5173` and the server at `http://localhost:5000`.

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Runs client and server concurrently |
| `npm run dev:client` | Starts Vite frontend dev server |
| `npm run dev:server` | Starts Express server with nodemon |
| `npm run build` | Builds the frontend for production |
| `npm run backup` | Backs up MongoDB collections to JSON |
| `npm run restore` | Restores database from backups |
| `npm run lint` | Runs oxlint code linter |

---

## 📚 Documentation

Detailed documentation is available in the project:
- [AI Architecture](AI_ARCHITECTURE.md)
- [ML Models & Algorithms](ML_MODELS.md)
- [Data Pipeline](DATA_PIPELINE.md)
- [API Documentation](API_DOCUMENTATION.md)
- [AI Insights](AI_INSIGHTS.md)

---

## 📄 License

Private / Proprietary.

