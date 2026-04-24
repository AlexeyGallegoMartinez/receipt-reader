import { db } from "../db.js";

function mapReceipt(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    file_path: row.file_path,
    status: row.status,
    created_at: row.created_at
  };
}

export function listReceipts() {
  const rows = db.prepare("SELECT * FROM receipts ORDER BY id DESC LIMIT 100").all();
  return rows.map(mapReceipt);
}

export function getReceiptById(receiptId) {
  const row = db.prepare("SELECT * FROM receipts WHERE id = ?").get(receiptId);
  return mapReceipt(row);
}

export function createReceipt({ filePath, status = "uploaded" }) {
  const inserted = db
    .prepare("INSERT INTO receipts (file_path, status) VALUES (?, ?)")
    .run(filePath, status);

  return getReceiptById(inserted.lastInsertRowid);
}

export function updateReceiptStatus(receiptId, status) {
  db.prepare("UPDATE receipts SET status = ? WHERE id = ?").run(status, receiptId);
}

export function countReceiptAnalyses(receiptId) {
  return db.prepare("SELECT COUNT(*) AS count FROM receipt_analyses WHERE receipt_id = ?").get(receiptId).count;
}
