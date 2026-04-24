import { createContext, useContext, useEffect, useMemo, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";
const ANALYSIS_MODEL = "openai";

const AppContext = createContext(null);

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status})`);
  }

  return payload;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatMoney(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return "-";
  }

  return `$${numeric.toFixed(2)}`;
}

function formatDateTime(value) {
  if (!value) {
    return "-";
  }

  const raw = String(value);
  const normalized =
    raw.includes("T") || raw.endsWith("Z") ? raw : `${raw.replace(" ", "T")}Z`;
  const parsed = new Date(normalized);

  if (!Number.isFinite(parsed.getTime())) {
    return raw;
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(parsed);
}

function normalizeAnalysisList(list) {
  return (list || []).filter((analysis) => analysis.model_name === ANALYSIS_MODEL && analysis.result);
}

function getInitialTheme() {
  if (typeof window === "undefined") {
    return "light";
  }

  const saved = window.localStorage.getItem("receipt_reader_theme");
  if (saved === "light" || saved === "dark") {
    return saved;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);
  const [receiptFile, setReceiptFile] = useState(null);
  const [receipts, setReceipts] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [analysesByReceipt, setAnalysesByReceipt] = useState({});
  const [matchesByExpense, setMatchesByExpense] = useState({});
  const [showComparisonsByExpense, setShowComparisonsByExpense] = useState({});
  const [matchReceiptSelection, setMatchReceiptSelection] = useState({});
  const [showAnalysisSection, setShowAnalysisSection] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("Ready");
  const [expenseForm, setExpenseForm] = useState({
    title: "",
    total_amount: "",
    date: todayISO(),
    receipt_id: ""
  });

  const sortedReceipts = useMemo(() => {
    return [...receipts].sort((a, b) => b.id - a.id);
  }, [receipts]);

  const sortedExpenses = useMemo(() => {
    return [...expenses].sort((a, b) => b.id - a.id);
  }, [expenses]);

  const openAiResults = useMemo(() => {
    const merged = Object.values(analysesByReceipt).flat();
    return normalizeAnalysisList(merged).sort((a, b) => b.id - a.id);
  }, [analysesByReceipt]);

  const analyzedReceipts = useMemo(() => {
    const ids = new Set(openAiResults.map((result) => result.receipt_id));
    return sortedReceipts.filter((receipt) => ids.has(receipt.id));
  }, [openAiResults, sortedReceipts]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.body.setAttribute("data-theme", theme);
    window.localStorage.setItem("receipt_reader_theme", theme);
  }, [theme]);

  async function loadReceipts() {
    const payload = await apiRequest("/api/receipts");
    const rows = payload.receipts || [];
    setReceipts(rows);
    return rows;
  }

  async function loadExpenses() {
    const payload = await apiRequest("/api/expenses");
    setExpenses(payload.expenses || []);
  }

  async function loadAnalyses(receiptId) {
    const payload = await apiRequest(`/api/receipts/${receiptId}/analyses`);
    setAnalysesByReceipt((current) => ({
      ...current,
      [receiptId]: normalizeAnalysisList(payload.analyses)
    }));
  }

  async function loadAnalysesForReceipts(receiptRows) {
    if (!receiptRows.length) {
      setAnalysesByReceipt({});
      return;
    }

    const entries = await Promise.all(
      receiptRows.map(async (receipt) => {
        try {
          const payload = await apiRequest(`/api/receipts/${receipt.id}/analyses`);
          return [receipt.id, normalizeAnalysisList(payload.analyses)];
        } catch {
          return [receipt.id, []];
        }
      })
    );

    const next = {};
    for (const [receiptId, analyses] of entries) {
      next[receiptId] = analyses;
    }

    setAnalysesByReceipt(next);
  }

  async function refreshData() {
    const receiptRows = await loadReceipts();
    await Promise.all([loadExpenses(), loadAnalysesForReceipts(receiptRows)]);
  }

  useEffect(() => {
    refreshData().catch((error) => setMessage(error.message));
  }, []);

  async function uploadReceipt() {
    if (!receiptFile) {
      setMessage("Choose a file before uploading");
      return;
    }

    const formData = new FormData();
    formData.append("file", receiptFile);

    setIsBusy(true);
    try {
      await apiRequest("/api/receipts/upload", {
        method: "POST",
        body: formData
      });

      setReceiptFile(null);
      setMessage("Receipt uploaded");
      await refreshData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  async function analyzeReceipt(receiptId) {
    setIsBusy(true);
    try {
      await apiRequest(`/api/receipts/${receiptId}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ models: [ANALYSIS_MODEL] })
      });

      await Promise.all([loadReceipts(), loadAnalyses(receiptId)]);
      setMessage(`Analysis completed for receipt ${receiptId}`);
      setShowAnalysisSection(true);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  async function createExpense() {
    if (!expenseForm.title.trim()) {
      setMessage("Expense title is required");
      return;
    }

    const amount = Number(expenseForm.total_amount);
    if (!Number.isFinite(amount)) {
      setMessage("Expense amount must be a number");
      return;
    }

    const receiptId = expenseForm.receipt_id.trim() ? Number(expenseForm.receipt_id) : null;
    const payload = {
      title: expenseForm.title.trim(),
      total_amount: amount,
      date: expenseForm.date || todayISO()
    };

    if (receiptId) {
      payload.receipt_id = receiptId;
    }

    setIsBusy(true);
    try {
      await apiRequest("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      setExpenseForm({
        title: "",
        total_amount: "",
        date: todayISO(),
        receipt_id: ""
      });
      setMessage("Expense created");
      await loadExpenses();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  async function matchExpense(expense) {
    const selectedReceipt =
      matchReceiptSelection[expense.id] != null
        ? Number(matchReceiptSelection[expense.id])
        : Number(expense.receipt_id || 0);

    if (!selectedReceipt) {
      setMessage(`Select a receipt for expense ${expense.id} before matching`);
      return;
    }

    setIsBusy(true);
    try {
      const payload = await apiRequest(`/api/expenses/${expense.id}/match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receipt_id: selectedReceipt })
      });

      setMatchesByExpense((current) => ({
        ...current,
        [expense.id]: payload.matches || []
      }));

      setShowComparisonsByExpense((current) => ({
        ...current,
        [expense.id]: true
      }));

      setMatchReceiptSelection((current) => ({
        ...current,
        [expense.id]: String(selectedReceipt)
      }));

      setMessage(`Matching completed for expense ${expense.id}`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  function toggleTheme() {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  }

  function toggleAnalysisSection() {
    setShowAnalysisSection((current) => !current);
  }

  function toggleComparisons(expenseId) {
    setShowComparisonsByExpense((current) => ({
      ...current,
      [expenseId]: !current[expenseId]
    }));
  }

  function setExpenseField(field, value) {
    setExpenseForm((current) => ({
      ...current,
      [field]: value
    }));
  }

  function setMatchReceiptForExpense(expenseId, receiptId) {
    setMatchReceiptSelection((current) => ({
      ...current,
      [expenseId]: receiptId
    }));
  }

  const value = {
    theme,
    toggleTheme,
    receiptFile,
    setReceiptFile,
    sortedReceipts,
    sortedExpenses,
    openAiResults,
    analyzedReceipts,
    matchesByExpense,
    showComparisonsByExpense,
    matchReceiptSelection,
    showAnalysisSection,
    isBusy,
    message,
    expenseForm,
    setExpenseField,
    setMatchReceiptForExpense,
    setShowAnalysisSection,
    toggleAnalysisSection,
    toggleComparisons,
    refreshData,
    uploadReceipt,
    analyzeReceipt,
    createExpense,
    matchExpense,
    formatMoney,
    formatDateTime
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const value = useContext(AppContext);
  if (!value) {
    throw new Error("useAppContext must be used inside AppProvider");
  }

  return value;
}
