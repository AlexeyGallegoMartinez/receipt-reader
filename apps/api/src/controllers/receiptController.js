import { listAnalysesByReceiptId } from "../models/analysisModel.js";
import {
  countReceiptAnalyses,
  createReceipt,
  getReceiptById,
  listReceipts,
  updateReceiptStatus
} from "../models/receiptModel.js";
import { analyzeReceipt } from "../services/analysisService.js";
import { parsePositiveInt } from "../utils/validators.js";

export function listReceiptsController(_req, res) {
  res.json({ receipts: listReceipts() });
}

export function uploadReceiptController(req, res) {
  if (!req.file) {
    res.status(400).json({ error: "File is required" });
    return;
  }

  const receipt = createReceipt({ filePath: req.file.path, status: "uploaded" });
  res.status(201).json({ receipt });
}

export async function analyzeReceiptController(req, res, next) {
  try {
    const receiptId = parsePositiveInt(req.params.id);
    if (!receiptId) {
      res.status(400).json({ error: "Invalid receipt id" });
      return;
    }

    const models = req.body?.models;
    if (models != null && (!Array.isArray(models) || models.some((model) => typeof model !== "string"))) {
      res.status(400).json({ error: "models must be an array of model names" });
      return;
    }

    const receipt = getReceiptById(receiptId);
    if (!receipt) {
      res.status(404).json({ error: "Receipt not found" });
      return;
    }

    updateReceiptStatus(receiptId, "processing");
    const result = await analyzeReceipt({ receipt, models });

    res.json({
      receipt_id: receiptId,
      ...result
    });
  } catch (error) {
    next(error);
  }
}

export function getReceiptController(req, res) {
  const receiptId = parsePositiveInt(req.params.id);
  if (!receiptId) {
    res.status(400).json({ error: "Invalid receipt id" });
    return;
  }

  const receipt = getReceiptById(receiptId);
  if (!receipt) {
    res.status(404).json({ error: "Receipt not found" });
    return;
  }

  res.json({
    receipt,
    analyses_count: countReceiptAnalyses(receiptId)
  });
}

export function listReceiptAnalysesController(req, res) {
  const receiptId = parsePositiveInt(req.params.id);
  if (!receiptId) {
    res.status(400).json({ error: "Invalid receipt id" });
    return;
  }

  res.json({
    analyses: listAnalysesByReceiptId(receiptId)
  });
}
