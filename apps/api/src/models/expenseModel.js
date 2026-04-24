import { db } from "../db.js";

function mapExpense(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    title: row.title,
    total_amount: row.total_amount,
    date: row.date,
    receipt_id: row.receipt_id,
    created_at: row.created_at
  };
}

export function listExpenses() {
  const rows = db.prepare("SELECT * FROM expenses ORDER BY id DESC LIMIT 100").all();
  return rows.map(mapExpense);
}

export function getExpenseById(expenseId) {
  const row = db.prepare("SELECT * FROM expenses WHERE id = ?").get(expenseId);
  return mapExpense(row);
}

export function createExpense({ title, totalAmount, date, receiptId }) {
  const inserted = db
    .prepare("INSERT INTO expenses (title, total_amount, date, receipt_id) VALUES (?, ?, ?, ?)")
    .run(title, totalAmount, date, receiptId ?? null);

  return getExpenseById(inserted.lastInsertRowid);
}
