# 📈 Trading Tracker & AI Market Assistant

A full-stack **Indian Stock Trading Journal, Swing Trade Planner, Analytics Dashboard, and AI Portfolio Analyzer** built with **React**, **Firebase**, **FastAPI**, and a **multi-provider AI pipeline** (Google Gemini, NVIDIA NIM, and Groq).

> **Live Frontend (Vercel):** [trading-tracker-two.vercel.app](https://trading-tracker-two.vercel.app)  
> **Live AI Backend (Render):** [trade-assistant.onrender.com](https://trade-assistant.onrender.com)

---

## ✨ Key Features

### 📊 Interactive Dashboard
- **Real-time KPI Cards:** Total Trades (closed vs. holding breakdown), Net P/L (`₹`), Win Rate (`W/L` ratio), and Average P/L per closed trade.
- **Visual Charts (Recharts):**
  - **Trade Types Donut Chart:** Intraday vs. Delivery distribution.
  - **Profit vs. Loss Donut Chart:** Winning vs. losing closed trades.
  - **Recent Closed Trades Bar Chart:** P/L breakdown of the latest closed positions.

### 📝 Trade Journal & Export
- **Intraday & Delivery Logging:** Track stock symbol, trade type, buy/sell price, quantity, brokerage, taxes, and buy/sell dates with **live P/L & ROI calculation** inside the form.
- **Behavioral Mistake Tagging:** Tag each trade with structured mistake categories (`Overtrading`, `Risked Too Much`, `Exited Too Late`, `Ignored Signals`, `Ignored Stop Loss`, `Greed`, `Revenge Trading`, `Exited Too Early`, `FOMO Entry`, `No Clear Plan`, or `No Mistakes`) plus **Lessons Learned** notes.
- **Search, Filter & Inline Edit:** Filter by Intraday/Delivery, search by stock name, edit/delete trades inline, and paginate through large trade histories (30 trades/page).
- **One-Click Exports:** Download formatted **Excel (`.xls`)** and printable **PDF** reports containing Gross P/L, Net P/L, and Brokerage + Tax breakdowns.

### 🎯 Swing Trade Planner
A dedicated 3-tab workflow backed by Firestore (`swingTrades`):
1. **Plan Trade:** Define Entry Zone (Low–High), Stoploss, up to **3 Targets (T1, T2, T3)**, Timeframe (`Short-term 1–2 weeks`, `Medium 1–3 months`, `Positional 3–6 months`), Rationale, and Notes with **automatic Risk:Reward (`1:R`) calculation**.
2. **Watchlist:** View planned setups with color-coded R:R badges and convert setups into active positions with one click.
3. **Active Swings:** Track Total Invested, Max Risk Exposure, target-hit progress (`active` → `partial_exit` → `closed`).

### 📈 Detailed Analytics
- **Day-wise Success Tracker:** Inspect win/loss count, success rate, and net P/L for any selected calendar date.
- **Mistakes Analysis:** Identify recurring behavioral mistakes and their financial impact.
- **Monthly P&L & Performance:** Paginated monthly P/L cards and breakdown tables.
- **Stock-wise Performance:** Ranked breakdown of trades, open holdings, quantities, and realized P/L per stock.
- **Lessons Learned Feed:** Centralized review of post-trade takeaways.

### 🤖 AI Weekly Trade Analysis (`/weekly-analysis`)
- Select any date range and generate a structured **5-section AI coaching report** from your Firestore trade history:
  1. **Weekly Overview** (activity & Intraday vs. Delivery split)
  2. **Profit/Loss Summary** (Net P/L, best/worst trades, win rate)
  3. **Patterns & Trends** (most traded stocks & self-reported mistakes)
  4. **Actionable Recommendations**
  5. **Risk Assessment**
- Automatically skips LLM inference when no trades exist in the selected range.

### 📸 AI Portfolio Screenshot Scanner (`/portfolio-analysis`)
Upload **1 to 10 broker portfolio screenshots** (Zerodha, Groww, Upstox, Angel One, Paytm Money, etc. — JPG/PNG/WEBP, up to 8 MB each) for a **3-step AI pipeline**:
1. **Vision OCR & Multi-Image Consolidation:** Extracts holdings (`stock`, `qty`, `avg_price`, `current_price`, `invested`, `current_value`, `pnl`, `pnl_pct`) and merges/deduplicates duplicate stocks across multiple screenshots.
2. **Indian Sector Classification:** Maps stocks across **21 Indian market sectors** and computes live **sector allocation % by current market value**.
3. **Diversification & Risk Report:** Highlights concentration risks (`⚠️ >30%` Over-Concentrated, `⚡ 20–30%` High Concentration), top gainers/losers, and rebalancing actions.

### 🎨 UI & Experience
- **Dark & Light Mode** toggle persisted across sessions.
- **Responsive Collapsible Sidebar** built with Bootstrap 5 & FontAwesome.
- **Firebase Authentication** with protected routes and user-isolated Firestore data.

---

## 🏗️ Architecture & AI Fallback Chains

```text
React Frontend (Vercel)
   ├── Firebase Auth & Cloud Firestore (Trades, Swing Plans, User Sessions)
   └── FastAPI AI Backend (Render: https://trade-assistant.onrender.com)
         ├── POST /weekly-analysis
         │     └── NVIDIA NIM (Llama 4 Maverick → GPT-OSS 120B → DeepSeek v3.2 → Mistral Large 3)
         └── POST /portfolio-analysis
               ├── Step 1 (Vision OCR) : Gemini (3.8 Flash → 3.5 Flash → 3.5 Flash-Lite)
               │                         ↳ Groq Fallback (Llama 4 Scout Vision → Llama 3.2 11B Vision)
               ├── Step 2 (Sector Map) : NVIDIA NIM (Llama 4 Scout → GPT-OSS 20B → Phi-4 Mini → Mistral Small)
               │                         ↳ Gemini Fallback
               └── Step 3 (Report Gen) : NVIDIA NIM (Llama 4 Maverick → GPT-OSS 120B → DeepSeek v3.2 → Mistral Large 3)
                                         ↳ Gemini Fallback
```

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, React Router v7, React Bootstrap, Bootstrap 5, Recharts, FontAwesome |
| **Database & Auth** | Firebase Authentication, Cloud Firestore |
| **Backend API** | Python 3.11+, FastAPI, Uvicorn, Pydantic, LangChain, Pillow |
| **AI Providers** | Google GenAI (`google-genai`), NVIDIA NIM API, Groq API |
| **Hosting** | Vercel (Frontend), Render (Backend) |

---

## 📂 Project Structure

```text
├── trading-tracker/                 # React Frontend
│   ├── src/
│   │   ├── components/              # Dashboard, Sidebar, Layout, Login, Register, TradeForm, TradeTable
│   │   │   └── swing/               # SwingPlanForm, SwingWatchlist, ActiveSwings
│   │   ├── config/                  # Firebase config
│   │   ├── context/                 # ThemeContext (Dark/Light mode)
│   │   ├── pages/                   # Dashboard, AddTrade, AllTrades, SwingTrade, Analytics, AIAnalysis, PortfolioAnalysis
│   │   ├── services/                # authService, tradeService, swingTradeService
│   │   └── utils/                   # Excel & PDF download utilities
│   ├── .env.production              # Production Render backend URL
│   └── package.json
│
└── market-assistant/                # FastAPI AI Backend
    ├── src/
    │   ├── main.py                  # FastAPI endpoints (/weekly-analysis, /portfolio-analysis) & CORS
    │   ├── agent.py                 # Weekly trade analysis agent
    │   ├── portfolio_agent.py       # 3-step screenshot OCR, sector classifier & diversification agent
    │   └── firebase_utils.py        # Firebase Admin SDK Firestore loader
    └── requirements.txt
```

---

## 🚀 Local Setup

### 1. Frontend (`trading-tracker`)

```bash
cd trading-tracker
npm install
```

Create `.env.local` in `trading-tracker/`:
```env
REACT_APP_AI_API_URL=http://127.0.0.1:8000
```
*(Or point it to `https://trade-assistant.onrender.com` to use the deployed backend.)*

Run the app:
```bash
npm start
```

### 2. Backend (`market-assistant`)

```bash
cd market-assistant
python -m venv venv
# Windows: venv\Scripts\activate | macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
```

Create `.env` in `market-assistant/`:
```env
NVIDIA_API_KEY=your_nvidia_nim_api_key
GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key
FIREBASE_CREDENTIALS_PATH=./firebase-credentials.json
```

Place your Firebase Admin service account JSON at `market-assistant/firebase-credentials.json`, then start the server:
```bash
python src/main.py
```

---

## 🔌 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Health check |
| `POST` | `/weekly-analysis` | Generate AI weekly trade analysis for a `user_id` and `start_date`–`end_date` |
| `POST` | `/portfolio-analysis` | Extract holdings from 1–10 base64 screenshots, classify sectors, and generate diversification report |

---

## 🔒 Security Note

Never commit `.env`, `.env.local`, or `firebase-credentials.json` to GitHub. Ensure they remain listed in `.gitignore` and configure production secrets directly in your **Render** / **Vercel** environment settings.
