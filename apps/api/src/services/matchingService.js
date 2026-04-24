function normalizeText(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/ +/g, " ")
    .trim();
}

const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "of",
  "for",
  "to",
  "with",
  "in",
  "on",
  "by"
]);

function tokenize(value) {
  return normalizeText(value)
    .split(" ")
    .map((token) => token.trim())
    .filter((token) => token && !STOP_WORDS.has(token));
}

function isNameMatch(expenseTitle, receiptItemName) {
  const expense = normalizeText(expenseTitle);
  const receipt = normalizeText(receiptItemName);

  if (!expense || !receipt) {
    return false;
  }

  if (expense === receipt || expense.includes(receipt) || receipt.includes(expense)) {
    return true;
  }

  const expenseTokens = tokenize(expense);
  const receiptTokenSet = new Set(tokenize(receipt));
  if (!expenseTokens.length || !receiptTokenSet.size) {
    return false;
  }

  const overlap = expenseTokens.filter((token) => receiptTokenSet.has(token));
  if (!overlap.length) {
    return false;
  }

  if (overlap.length === expenseTokens.length) {
    return true;
  }

  const expenseCoverage = overlap.length / expenseTokens.length;
  if (expenseCoverage >= 0.5) {
    return true;
  }

  // For short expense titles, one strong shared token can still be a valid match.
  if (expenseTokens.length <= 2 && overlap.length >= 1) {
    return true;
  }

  return overlap.some((token) => token.length >= 6);
}

function isWithinTolerance(left, right, tolerance) {
  const a = Number(left);
  const b = Number(right);

  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return false;
  }

  return Math.abs(a - b) <= tolerance;
}

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function isLikelySummaryItem({ itemPrice, maxItemPrice, receiptTotal, receiptSubtotal, tolerance }) {
  if (itemPrice <= 0) {
    return false;
  }

  const topPriced = Math.abs(itemPrice - maxItemPrice) <= 0.01;
  const closeToTotal =
    isWithinTolerance(itemPrice, receiptTotal, tolerance) ||
    isWithinTolerance(itemPrice, receiptSubtotal, tolerance);

  return topPriced && closeToTotal;
}

export function matchExpenseToAnalysis({ expense, analysis, tolerance = 1 }) {
  const items = Array.isArray(analysis?.items) ? analysis.items : [];
  const vendor = String(analysis?.vendor ?? "");
  const receiptTotal = toNumber(analysis?.total);
  const receiptSubtotal = toNumber(analysis?.subtotal);
  const maxItemPrice = items.reduce((currentMax, item) => Math.max(currentMax, toNumber(item?.price)), 0);
  const vendorMatch = isNameMatch(expense.title, vendor);

  return items.map((item) => {
    const nameMatch = isNameMatch(expense.title, item.name);
    const priceMatch = isWithinTolerance(expense.total_amount, item.price, tolerance);
    const likelySummaryItem = isLikelySummaryItem({
      itemPrice: toNumber(item.price),
      maxItemPrice,
      receiptTotal,
      receiptSubtotal,
      tolerance
    });
    const fallbackVendorAmountMatch = priceMatch && vendorMatch && likelySummaryItem;
    const matched = (nameMatch && priceMatch) || fallbackVendorAmountMatch;

    let matchReason = "name_and_price_mismatch";
    if (!priceMatch) {
      matchReason = "price_mismatch";
    } else if (nameMatch) {
      matchReason = "name_and_price_match";
    } else if (fallbackVendorAmountMatch) {
      matchReason = "vendor_and_amount_fallback_match";
    }

    return {
      expense_item: expense.title,
      receipt_item: item.name,
      matched,
      name_match: nameMatch,
      price_match: priceMatch,
      vendor_match: vendorMatch,
      likely_summary_item: likelySummaryItem,
      match_reason: matchReason
    };
  });
}
