# ReceiptReader MVP Scaffold

Barebones implementation based on `SPEC.MD`.

## What was scaffolded

- `apps/api`: Node.js + Express API
- `apps/web`: React + Vite + Tailwind frontend
- `services/hf-service`: Python FastAPI service for HuggingFace Donut receipt analysis
- SQLite schema + local upload storage
- Provider-based AI analysis architecture (`openai`, `ollama`, `huggingface`) with mock-mode defaults

## Project layout

```text
.
├── apps
│   ├── api
│   │   ├── data
│   │   └── src
│   └── web
│       └── src
├── services
│   └── hf-service
└── SPEC.MD
```

## Quick start

1. Install dependencies:

```bash
npm install
```

2. Configure env files:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

3. Start API + Web:

```bash
npm run dev
```

4. Open frontend:

- [http://localhost:5173](http://localhost:5173)

## Optional: run HuggingFace FastAPI service

```bash
cd services/hf-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

This service is now wired to:

- `naver-clova-ix/donut-base-finetuned-cord-v2`

## Implemented API routes

- `POST /api/receipts/upload`
- `POST /api/receipts/:id/analyze`
- `GET /api/receipts/:id`
- `GET /api/receipts/:id/analyses`
- `POST /api/expenses`
- `POST /api/expenses/:id/match`

Additional helper routes:

- `GET /api/health`
- `GET /api/receipts`
- `GET /api/expenses`

## Notes

- Default mode is `AI_MOCK_MODE=true` for local scaffolding.
- Uploaded files are saved under `apps/api/data/uploads`.
- SQLite DB file is `apps/api/data/receipt_reader.db`.

## Enable Real OpenAI (ChatGPT) Analysis

1. Open `apps/api/.env` and set:

```env
AI_MOCK_MODE=false
OPENAI_API_KEY=your_real_api_key_here
OPENAI_MODEL=gpt-4.1-mini
```

2. Restart the API (`npm run dev` at repo root).

3. In the UI, select model `openai` and run Analyze on a receipt.

## Enable Real Hugging Face Donut Analysis

1. Start Hugging Face service:

```bash
cd services/hf-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

2. In `apps/api/.env`, set:

```env
AI_MOCK_MODE=false
HF_SERVICE_BASE_URL=http://localhost:8000
```

3. Restart the Node API and in UI select `huggingface` as the model.
