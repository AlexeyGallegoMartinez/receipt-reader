import { useAppContext } from "../context/AppContext";

export default function ExpensesMatchingCard() {
  const {
    sortedExpenses,
    analyzedReceipts,
    matchReceiptSelection,
    setMatchReceiptForExpense,
    matchesByExpense,
    showComparisonsByExpense,
    toggleComparisons,
    matchExpense,
    isBusy,
    formatMoney
  } = useAppContext();

  return (
    <div className="card">
      <h2 className="text-lg font-medium">5. Receipt Reader Matcher</h2>
      <div className="mt-3 space-y-3">
        {sortedExpenses.length === 0 ? (
          <p className="muted-text text-sm">No expenses yet.</p>
        ) : (
          sortedExpenses.map((expense) => {
            const selectedReceipt =
              matchReceiptSelection[expense.id] ?? (expense.receipt_id ? String(expense.receipt_id) : "");
            const matches = matchesByExpense[expense.id] || [];
            const showComparisons = Boolean(showComparisonsByExpense[expense.id]);
            const matchedCount = matches.filter((match) => match.matched).length;

            return (
              <article className="soft-row rounded-xl p-3" key={expense.id}>
                <div className="text-sm">
                  <div className="font-medium">
                    #{expense.id} · {expense.title} · {formatMoney(expense.total_amount)}
                  </div>
                  <div className="muted-text">Date: {expense.date}</div>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <select
                    className="input-base !py-1 text-sm"
                    onChange={(event) => setMatchReceiptForExpense(expense.id, event.target.value)}
                    value={selectedReceipt}
                  >
                    <option value="">Select receipt to match</option>
                    {analyzedReceipts.map((receipt) => (
                      <option key={receipt.id} value={String(receipt.id)}>
                        Receipt #{receipt.id}
                      </option>
                    ))}
                  </select>

                  <button
                    className="btn btn-match"
                    disabled={isBusy || !selectedReceipt}
                    onClick={() => matchExpense(expense)}
                    type="button"
                  >
                    Match
                  </button>

                  {matches.length > 0 && (
                    <button className="btn btn-ghost" onClick={() => toggleComparisons(expense.id)} type="button">
                      {showComparisons ? "Collapse comparisons" : "Expand comparisons"} ({matchedCount}/{matches.length})
                    </button>
                  )}
                </div>

                {matches.length > 0 && showComparisons && (
                  <div className="mt-3 space-y-2">
                    {matches.map((match, idx) => (
                      <div
                        className={`comparison-card rounded-xl px-3 py-2 text-sm ${
                          match.matched ? "comparison-match" : "comparison-no-match"
                        }`}
                        key={`${match.receipt_item}-${idx}`}
                      >
                        <div className="font-medium">
                          {match.matched ? "Matched" : "Not matched"} · {match.receipt_item}
                        </div>
                        <div className="muted-text">Expense: {match.expense_item}</div>
                        {match.match_reason && <div className="muted-text text-xs">Reason: {match.match_reason}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
