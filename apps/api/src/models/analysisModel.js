import { db } from "../db.js";
import { safeJsonParse } from "../utils/serialization.js";

function mapAnalysis(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    receipt_id: row.receipt_id,
    model_name: row.model_name,
    result: safeJsonParse(row.result_json, null),
    raw_response: safeJsonParse(row.raw_response, row.raw_response),
    processing_time_ms: row.processing_time_ms,
    status: row.status,
    created_at: row.created_at
  };
}

export function createAnalysis({ receiptId, modelName, resultJson, rawResponse, processingTimeMs, status }) {
  const inserted = db
    .prepare(
      `
      INSERT INTO receipt_analyses (
        receipt_id,
        model_name,
        result_json,
        raw_response,
        processing_time_ms,
        status
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `
    )
    .run(receiptId, modelName, resultJson, rawResponse, processingTimeMs, status);

  const row = db.prepare("SELECT * FROM receipt_analyses WHERE id = ?").get(inserted.lastInsertRowid);
  return mapAnalysis(row);
}

export function listAnalysesByReceiptId(receiptId) {
  const rows = db
    .prepare("SELECT * FROM receipt_analyses WHERE receipt_id = ? ORDER BY created_at DESC, id DESC")
    .all(receiptId);

  return rows.map(mapAnalysis);
}

export function getLatestSuccessfulAnalysisByReceiptId(receiptId) {
  const row = db
    .prepare(
      "SELECT * FROM receipt_analyses WHERE receipt_id = ? AND status = 'success' ORDER BY created_at DESC, id DESC LIMIT 1"
    )
    .get(receiptId);

  return mapAnalysis(row);
}
