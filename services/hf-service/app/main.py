import os
import re
import threading
from pathlib import Path
from typing import Any

import torch
from fastapi import FastAPI, HTTPException
from PIL import Image
from pydantic import BaseModel, Field
from transformers import DonutProcessor, VisionEncoderDecoderModel

MODEL_ID_DEFAULT = "naver-clova-ix/donut-base-finetuned-cord-v2"
TASK_PROMPT_DEFAULT = "<s_cord-v2>"

app = FastAPI(title="ReceiptReader HuggingFace Service", version="0.2.0")


class AnalyzeRequest(BaseModel):
    image_path: str
    task_prompt: str = Field(default=TASK_PROMPT_DEFAULT)


class NormalizedItem(BaseModel):
    name: str
    price: float


class NormalizedReceipt(BaseModel):
    vendor: str
    date: str
    items: list[NormalizedItem]
    subtotal: float
    tax: float
    total: float


class AnalyzeResponse(NormalizedReceipt):
    model_id: str
    raw_text: str
    raw_structured: dict[str, Any]


def parse_float(value: Any) -> float | None:
    if isinstance(value, (int, float)):
        return float(value)

    if isinstance(value, str):
        cleaned = value.strip().replace(",", "")
        match = re.search(r"-?\d+(?:\.\d+)?", cleaned)
        if match:
            try:
                return float(match.group(0))
            except ValueError:
                return None

    return None


def flatten_scalars(node: Any, path: str = "") -> list[tuple[str, Any]]:
    output: list[tuple[str, Any]] = []
    if isinstance(node, dict):
        for key, value in node.items():
            child_path = f"{path}.{key}" if path else str(key)
            output.extend(flatten_scalars(value, child_path))
    elif isinstance(node, list):
        for index, value in enumerate(node):
            child_path = f"{path}[{index}]"
            output.extend(flatten_scalars(value, child_path))
    else:
        output.append((path.lower(), node))

    return output


def first_text_by_tokens(
    flattened: list[tuple[str, Any]], tokens: tuple[str, ...], allow_list_paths: bool = True
) -> str:
    for key, value in flattened:
        if not allow_list_paths and "[" in key:
            continue
        if any(token in key for token in tokens):
            text = str(value).strip()
            if text:
                return text
    return ""


def first_number_by_tokens(
    flattened: list[tuple[str, Any]],
    include_tokens: tuple[str, ...],
    exclude_tokens: tuple[str, ...] = (),
) -> float:
    for key, value in flattened:
        if any(token in key for token in include_tokens) and not any(
            excluded in key for excluded in exclude_tokens
        ):
            number = parse_float(value)
            if number is not None:
                return number
    return 0.0


def find_menu_lists(node: Any) -> list[list[dict[str, Any]]]:
    lists: list[list[dict[str, Any]]] = []
    if isinstance(node, dict):
        for key, value in node.items():
            key_lower = str(key).lower()
            if key_lower in {"menu", "items", "line_items"} and isinstance(value, list):
                dict_values = [item for item in value if isinstance(item, dict)]
                if dict_values:
                    lists.append(dict_values)
            lists.extend(find_menu_lists(value))
    elif isinstance(node, list):
        for item in node:
            lists.extend(find_menu_lists(item))

    return lists


def normalize_items(token_json: dict[str, Any]) -> list[NormalizedItem]:
    items: list[NormalizedItem] = []

    for menu_list in find_menu_lists(token_json):
        for entry in menu_list:
            flattened_entry = flatten_scalars(entry)
            name = first_text_by_tokens(
                flattened_entry,
                ("nm", "name", "item", "description", "menu"),
                allow_list_paths=False,
            )
            price = first_number_by_tokens(
                flattened_entry, ("price", "unitprice", "unit_price", "amount", "total")
            )

            if name or price > 0:
                items.append(NormalizedItem(name=name or "Item", price=price))

    return items


def normalize_date(flattened: list[tuple[str, Any]]) -> str:
    direct_date = first_text_by_tokens(flattened, ("date",), allow_list_paths=False)
    if direct_date:
        return direct_date

    year = first_text_by_tokens(flattened, ("year",), allow_list_paths=False)
    month = first_text_by_tokens(flattened, ("month",), allow_list_paths=False)
    day = first_text_by_tokens(flattened, ("day",), allow_list_paths=False)
    if year and month and day:
        return f"{year}-{month.zfill(2)}-{day.zfill(2)}"

    return ""


def normalize_vendor(flattened: list[tuple[str, Any]]) -> str:
    vendor = first_text_by_tokens(
        flattened,
        (
            "vendor",
            "merchant",
            "store",
            "seller",
            "company",
            "shop",
            "receipt_name",
            "store_name",
        ),
        allow_list_paths=False,
    )
    return vendor or "Unknown Vendor"


def normalize_receipt(token_json: dict[str, Any]) -> NormalizedReceipt:
    flattened = flatten_scalars(token_json)
    items = normalize_items(token_json)

    subtotal = first_number_by_tokens(
        flattened, ("subtotal_price", "subtotal", "sub_total", "sum_price"), ("tax",)
    )
    tax = first_number_by_tokens(flattened, ("tax", "vat", "tax_price", "total_tax"))
    total = first_number_by_tokens(
        flattened,
        ("total_price", "grand_total", "amount_due", "amount_payable", "total"),
        ("subtotal", "sub_total", "tax"),
    )

    if subtotal == 0.0 and items:
        subtotal = sum(item.price for item in items)

    if total == 0.0:
        if subtotal > 0 and tax > 0:
            total = subtotal + tax
        else:
            total = subtotal

    return NormalizedReceipt(
        vendor=normalize_vendor(flattened),
        date=normalize_date(flattened),
        items=items,
        subtotal=float(subtotal),
        tax=float(tax),
        total=float(total),
    )


class DonutService:
    def __init__(self) -> None:
        self.model_id = os.getenv("HF_MODEL_ID", MODEL_ID_DEFAULT)
        self.requested_device = os.getenv("HF_DEVICE", "auto").lower()
        self.max_new_tokens = int(os.getenv("HF_MAX_NEW_TOKENS", "768"))
        self._processor: DonutProcessor | None = None
        self._model: VisionEncoderDecoderModel | None = None
        self._device = "cpu"
        self._lock = threading.Lock()

    @property
    def loaded(self) -> bool:
        return self._processor is not None and self._model is not None

    @property
    def device(self) -> str:
        return self._device

    def _resolve_device(self) -> str:
        if self.requested_device == "cpu":
            return "cpu"
        if self.requested_device == "cuda":
            return "cuda" if torch.cuda.is_available() else "cpu"
        return "cuda" if torch.cuda.is_available() else "cpu"

    def ensure_loaded(self) -> None:
        if self.loaded:
            return

        with self._lock:
            if self.loaded:
                return

            self._device = self._resolve_device()
            self._processor = DonutProcessor.from_pretrained(self.model_id)
            self._model = VisionEncoderDecoderModel.from_pretrained(self.model_id)
            self._model.to(self._device)
            self._model.eval()

    def analyze_image(self, image_path: str, task_prompt: str) -> tuple[dict[str, Any], str]:
        self.ensure_loaded()
        if self._processor is None or self._model is None:
            raise RuntimeError("Model failed to initialize")

        file_path = Path(image_path)
        if not file_path.exists():
            raise FileNotFoundError(f"Image path does not exist: {image_path}")

        suffix = file_path.suffix.lower()
        if suffix == ".pdf":
            raise ValueError(
                "This Donut model currently supports image files only. "
                "Use JPG/PNG or convert PDF to image first."
            )

        image = Image.open(file_path).convert("RGB")
        pixel_values = self._processor(image, return_tensors="pt").pixel_values.to(self._device)
        decoder_input_ids = self._processor.tokenizer(
            task_prompt, add_special_tokens=False, return_tensors="pt"
        ).input_ids.to(self._device)

        with torch.inference_mode():
            outputs = self._model.generate(
                pixel_values,
                decoder_input_ids=decoder_input_ids,
                max_new_tokens=self.max_new_tokens,
                pad_token_id=self._processor.tokenizer.pad_token_id,
                eos_token_id=self._processor.tokenizer.eos_token_id,
                bad_words_ids=[[self._processor.tokenizer.unk_token_id]],
                use_cache=True,
                num_beams=1,
                return_dict_in_generate=True,
            )

        sequence = self._processor.batch_decode(outputs.sequences)[0]
        cleaned = sequence.replace(self._processor.tokenizer.eos_token, "").replace(
            self._processor.tokenizer.pad_token, ""
        )
        cleaned = re.sub(r"<.*?>", "", cleaned, count=1).strip()
        token_json = self._processor.token2json(cleaned)
        return token_json, cleaned


service = DonutService()


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "model_id": service.model_id,
        "loaded": service.loaded,
        "device": service.device,
    }


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(payload: AnalyzeRequest) -> AnalyzeResponse:
    try:
        token_json, raw_text = service.analyze_image(payload.image_path, payload.task_prompt)
        normalized = normalize_receipt(token_json)
        return AnalyzeResponse(
            **normalized.model_dump(),
            model_id=service.model_id,
            raw_text=raw_text,
            raw_structured=token_json,
        )
    except FileNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"HuggingFace analysis failed: {error}") from error
