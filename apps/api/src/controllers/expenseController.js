import { getLatestSuccessfulAnalysisByReceiptId } from "../models/analysisModel.js";
import { createExpense, getExpenseById, listExpenses } from "../models/expenseModel.js";
import { matchExpenseToAnalysis } from "../services/matchingService.js";
import { parsePositiveInt } from "../utils/validators.js";

export function listExpensesController(_req, res) {
  res.json({ expenses: listExpenses() });
}

export function createExpenseController(req, res) {
  const title = String(req.body?.title ?? "").trim();
  const totalAmount = Number(req.body?.total_amount);
  const date = String(req.body?.date ?? new Date().toISOString().slice(0, 10));
  const receiptId = req.body?.receipt_id == null ? null : parsePositiveInt(req.body.receipt_id);

  if (!title) {
    res.status(400).json({ error: "title is required" });
    return;
  }

  if (!Number.isFinite(totalAmount)) {
    res.status(400).json({ error: "total_amount must be a valid number" });
    return;
  }

  if (req.body?.receipt_id != null && !receiptId) {
    res.status(400).json({ error: "receipt_id must be a positive integer" });
    return;
  }

  const expense = createExpense({
    title,
    totalAmount,
    date,
    receiptId
  });

  res.status(201).json({ expense });
}

export function matchExpenseController(req, res) {
  const expenseId = parsePositiveInt(req.params.id);
  if (!expenseId) {
    res.status(400).json({ error: "Invalid expense id" });
    return;
  }

  const expense = getExpenseById(expenseId);
  if (!expense) {
    res.status(404).json({ error: "Expense not found" });
    return;
  }

  const bodyReceiptId = req.body?.receipt_id == null ? null : parsePositiveInt(req.body.receipt_id);
  if (req.body?.receipt_id != null && !bodyReceiptId) {
    res.status(400).json({ error: "receipt_id must be a positive integer" });
    return;
  }

  const receiptId = bodyReceiptId ?? expense.receipt_id;
  if (!receiptId) {
    res.status(400).json({ error: "Expense does not reference a receipt. Pass receipt_id in request body." });
    return;
  }

  const latestAnalysis = getLatestSuccessfulAnalysisByReceiptId(receiptId);
  if (!latestAnalysis) {
    res.status(404).json({ error: "No successful analysis found for this receipt" });
    return;
  }

  const toleranceValue = Number(req.body?.price_tolerance ?? process.env.MATCH_PRICE_TOLERANCE ?? 1);
  const tolerance = Number.isFinite(toleranceValue) ? toleranceValue : 1;

  const matches = matchExpenseToAnalysis({
    expense,
    analysis: latestAnalysis.result,
    tolerance
  });

  res.json({
    expense_id: expense.id,
    receipt_id: receiptId,
    matches
  });
}
