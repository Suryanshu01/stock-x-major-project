# STOCK X

STOCK X is a modern stock market investment intelligence platform designed for both retail and institutional investors.

STOCK X delivers:
- One concise decision memo for a US or Indian listed company with available research data
- A grounded vector/lexical retrieval workspace indexing filings, financial reports, and market intelligence
- **DataPulse** suggests follow-up questions and uses retrieved company evidence to answer them
- Executive `.docx` export containing both the full decision memo and all DataPulse interrogations

## Product Flow

1. Enter a listed-company ticker (e.g. `TITAN`, `RELIANCE`, `NVDA`, `HDFC`).
2. Generate the synthesized investment decision memo.
3. Explore auto-suggested stock questions or ask any custom question in the DataPulse Agent.
4. Drill deeper into valuation multiples, earnings momentum, margin sustainability, and risk-reward skew.
5. Export the memo and complete DataPulse thread as an editable `.docx`.

## How it works

1. The Next.js workspace sends a ticker through a server API route to FastAPI. The backend looks up annual statements and ratios from Financial Modeling Prep while Tavily searches for filings and market sources.
2. The local Groq setup summarizes the financial inputs and generates a single structured memo. The full LangGraph workflow audits the financial inputs and runs parallel finance and strategy analyses before synthesizing the memo.
3. The backend builds a per-company retrieval index from financial data, source excerpts, and memo sections. DataPulse selects up to six relevant excerpts for each follow-up question, using embeddings when available and keyword matching as a fallback.
4. A TypeScript rule set checks how reported figures align with the saved investor profile. The score is the percentage of evaluated rules that align. A score requires evidence for the investment objective and leverage checks. Visuals use reported annual figures, and the simulator multiplies adjusted revenue by adjusted operating margin.
5. The browser retains the profile and watchlist locally. The server keeps the active workspace and Q&A in memory for four hours, during which they can be exported together as a Word document.

## Profile and research tools

- **Investor Profile** saves your objective, risk tolerance, horizon, and market preference in the browser. Open a ticker to see the data and thresholds behind its profile match.
- **Visuals** shows up to five fiscal years of available FMP ratios. The what-if simulator uses reported annual revenue and operating income as a base for your revenue and margin assumptions.
- **Watchlist** saves research snapshots in the browser. Compare up to three companies by fiscal year, financial ratios, and profile match.

## Stack

- Frontend: Next.js 14, Tailwind CSS, Lucide icons
- Backend: FastAPI, Python 3.11
- RAG & Embeddings: sentence-transformers (`all-MiniLM-L6-v2`) with automatic lexical fallback
- Inference: BYOK (Bring Your Own Key) supporting OpenRouter, OpenAI, Gemini, and Groq
- Session: ephemeral, browser-cached workspace store

## Local Development

### Prerequisites

- Node.js 20+
- Python 3.11+
- `npm`
- `pip`

### Frontend

```bash
npm install
npm run dev
```

The frontend runs on `http://localhost:3000` (or `http://localhost:3001` if 3000 is occupied).

### Backend

```bash
cd verdict-backend
python3 -m venv --system-site-packages .venv
source .venv/bin/activate
pip install -r requirements.txt
python main.py --host 0.0.0.0 --port 8000
```

The backend runs on `http://localhost:8000`.

### Required Environment

Backend:
- `TAVILY_API_KEY` (in `.env` or environment) for research search
- `FMP_API_KEY` for financial statements and ratios; without it, coverage is shown as unavailable
- `INFERENCE_MAX_TOKENS` (optional, defaults to `8192`) limits output tokens per inference call

Frontend:
- `VERDICT_BACKEND_URL` or `STOCKX_BACKEND_URL` (defaults to `http://localhost:8000`)

Inference keys for OpenRouter, OpenAI, Gemini, and Groq are entered in the Inference modal and stored in the browser's `localStorage` and `sessionStorage`. Clear Key removes both copies. OpenRouter defaults to GPT-4o Mini for affordable analysis.

### Run locally with Groq

With dependencies installed and `GROQ_API_KEY` set in `verdict-backend/.env`, run these commands from the project root in PowerShell.

```powershell
npm run build
.\verdict-backend\.venv\Scripts\python.exe verdict-backend/start_local.py
```

Open `http://127.0.0.1:3000` to analyze a ticker with the server's Groq configuration. The launcher binds both services to loopback.

## Repo Structure

```text
app/
  page.tsx                 STOCK X landing page
  analyze/page.tsx         compatibility redirect into workspace
  workspace/[ticker]/      investment workspace with Memo & DataPulse Agent
  api/analyze/route.ts     frontend -> backend analyze proxy
  api/qa/route.ts          frontend -> backend DataPulse proxy
  api/export/route.ts      frontend -> backend export proxy

components/
  layout/ApiKeyModal.tsx   provider, key, and model selection

lib/
  data-store.ts            browser session state
  inference-catalog.ts     provider and model dropdown options
  workspace.ts             workspace types & DataPulse Q&A models

verdict-backend/
  main.py                  FastAPI entrypoint (STOCK X Analysis API)
  graph.py                 orchestration state graph
  agents/                  qa_agent (DataPulse Agent), unified_memo, query_intelligence, audit, IB, MC
  services/                retrieval (RAG vector/lexical), export_docx, workspace_store
  tools/                   search integration
  data/                    financial data pulling
```

## Validation

Frontend:

```bash
npm run lint
npm run build
```

Backend (from `verdict-backend`):

```bash
python -m unittest discover -s tests -v
```

Copy `verdict-backend/.env.example` to `verdict-backend/.env` and configure the research services. Fresh analysis requires retrieved research sources or financial data. If both are unavailable, analysis reports a setup error. A listing market is shown as unconfirmed until financial symbol resolution succeeds.

On Windows, start the backend with PowerShell:

```powershell
cd verdict-backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe main.py --host 127.0.0.1 --port 8000
```
