# Receipt AI Analysis & Expense Matching — SPEC

---

## 1. Overview

This system allows users to:

- Upload receipt images
- Analyze receipts using multiple AI models
- Extract structured data (items, prices, totals)
- Create expenses from receipts
- Match receipt items to expense entries
- Compare AI model outputs

---

## 2. Architecture

### High-Level Flow

```
React Frontend
    ↓
Node.js Backend (Main API)
    ↓
AI Layer (Provider-based)
    ├── OpenAI API
    ├── Ollama (local)
    └── Python Service (HuggingFace)
```

---

## 3. Tech Stack

### Frontend

- React
- Tailwind CSS
- Fetch API

### Backend

- Node.js (Express or Next API routes)

### AI Providers

- OpenAI API (primary)
- Ollama (local models)
- Python FastAPI (HuggingFace models)

### Database

- SQLite (development)
- MSSQL (production)

### Storage

- Local file system (dev)
- Cloud storage (future)

---

## 4. Core Features

---

### 4.1 Upload Receipt

Users upload receipt images.

**Accepted formats:**

- JPG, PNG, PDF

**Process:**

1. File uploaded from frontend
2. Stored on server (local path)
3. Receipt record created in DB

**Receipt Fields:**

- id
- file_path
- status (uploaded, processing, processed, failed)
- created_at

---

### 4.2 AI Model Selection

Users select which AI model(s) to run.

**Available Models:**

- openai
- ollama
- huggingface

**Modes:**

- Single Model Mode
- Multi-Model Comparison Mode

---

### 4.3 Receipt Analysis

#### Input:

- receipt_id
- selected models

#### Output (Normalized Format):

```json
{
  "vendor": "",
  "date": "",
  "items": [{ "name": "", "price": 0 }],
  "subtotal": 0,
  "tax": 0,
  "total": 0
}
```

#### Process:

1. Node retrieves receipt file
2. For each selected model:
   - Sends image to AI provider
   - Receives response
   - Normalizes output
   - Stores result

---

### 4.4 Multi-Model Analysis

Each model produces a separate analysis.

**Stored per model:**

- model_name
- normalized_result
- raw_response
- processing_time_ms
- status (success / failed)

---

### 4.5 Expense Creation

Users can:

- Create expense manually
- Auto-create from receipt

**Expense Fields:**

- id
- title
- total_amount
- date
- receipt_id (optional)

---

### 4.6 Matching Engine

Matches:

- Expense entries
- Extracted receipt items

#### Matching Logic (MVP):

- Name similarity (string match or fuzzy)
- Price tolerance (± configurable threshold)

#### Output:

```json
[
  {
    "expense_item": "Milk",
    "receipt_item": "Milk",
    "matched": true
  }
]
```

---

## 5. AI Provider Architecture

### Interface

```ts
interface AIProvider {
  name: string;
  analyzeReceipt(imagePath: string): Promise<NormalizedReceipt>;
}
```

---

### Implementations

#### OpenAIProvider

- Sends image to OpenAI Vision model
- Returns structured JSON

#### OllamaProvider

- Calls local Ollama model
- Handles inconsistent output

#### HuggingFaceProvider

- Calls Python FastAPI service
- Uses HF model (e.g., Donut)

---

### Normalization Layer

Each provider must:

- Convert output → standard schema
- Handle missing/invalid fields
- Fail gracefully

---

## 6. API Endpoints

---

### Upload Receipt

```
POST /api/receipts/upload
```

---

### Analyze Receipt

```
POST /api/receipts/:id/analyze
```

**Body:**

```json
{
  "models": ["openai", "ollama"]
}
```

---

### Get Receipt

```
GET /api/receipts/:id
```

---

### Get Analyses

```
GET /api/receipts/:id/analyses
```

---

### Create Expense

```
POST /api/expenses
```

---

### Match Expense

```
POST /api/expenses/:id/match
```

---

## 7. Database Schema

---

### Receipts

- id
- file_path
- status
- created_at

---

### ReceiptAnalyses

- id
- receipt_id (FK)
- model_name
- result_json (JSON)
- raw_response (TEXT)
- processing_time_ms
- status
- created_at

---

### Expenses

- id
- title
- total_amount
- date
- receipt_id

---

## 8. Processing Flow

---

### Standard Flow

1. Upload receipt
2. Store file + DB record
3. User selects models
4. Backend runs analysis per model
5. Results stored
6. User views results
7. User creates expense
8. Matching engine runs

---

## 9. Development Phases

---

### Phase 1 (MVP)

- Upload receipt
- OpenAI analysis
- Store results

---

### Phase 2

- Multi-model support
- Ollama integration
- Python service (HF)

---

### Phase 3

- Expense creation
- Matching engine

---

### Phase 4

- Improved matching (fuzzy / embeddings)
- Async processing
- Performance improvements

---

## 10. Error Handling

- AI failure → mark analysis as failed
- Invalid JSON → attempt parse → fallback
- Missing fields → partial result allowed

---

## 11. Success Criteria

- ≥85% correct item extraction
- Model comparison available per receipt
- <5s OpenAI processing time
- System handles multiple models reliably

---

## 12. Future Enhancements

- Async job queue (Redis/BullMQ)
- Embedding-based matching
- User authentication
- Cloud storage (S3)
- Real-time progress updates

---
