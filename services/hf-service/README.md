# HuggingFace FastAPI Service

This service now runs the Donut receipt model:

- `naver-clova-ix/donut-base-finetuned-cord-v2`

## Run

```bash
cd services/hf-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Optional environment variables:

```bash
export HF_MODEL_ID=naver-clova-ix/donut-base-finetuned-cord-v2
export HF_DEVICE=auto
export HF_MAX_NEW_TOKENS=768
```

Notes:

- First run downloads model weights from Hugging Face and can take a while.
- This model is image-first. JPG/PNG works best. PDF is not handled directly by this service.

Endpoints:

- `GET http://localhost:8000/health`
- `POST http://localhost:8000/analyze`

Example request:

```bash
curl -X POST http://localhost:8000/analyze \
  -H "Content-Type: application/json" \
  -d '{"image_path":"/absolute/path/to/receipt.jpg"}'
```
