import { useAppContext } from "../context/AppContext";

export default function CreateExpenseCard() {
  const { isBusy, expenseForm, setExpenseField, analyzedReceipts, createExpense } = useAppContext();

  async function handleSubmit(event) {
    event.preventDefault();
    await createExpense();
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2 className="text-lg font-medium">4. Create Expense</h2>
      <div className="mt-3 grid gap-2">
        <input
          className="input-base"
          onChange={(event) => setExpenseField("title", event.target.value)}
          placeholder="Title"
          value={expenseForm.title}
        />
        <input
          className="input-base"
          onChange={(event) => setExpenseField("total_amount", event.target.value)}
          placeholder="Total amount"
          type="number"
          value={expenseForm.total_amount}
        />
        <input
          className="input-base"
          onChange={(event) => setExpenseField("date", event.target.value)}
          type="date"
          value={expenseForm.date}
        />
        <select
          className="input-base"
          onChange={(event) => setExpenseField("receipt_id", event.target.value)}
          value={expenseForm.receipt_id}
        >
          <option value="">Receipt for matching (optional)</option>
          {analyzedReceipts.map((receipt) => (
            <option key={receipt.id} value={String(receipt.id)}>
              Receipt #{receipt.id}
            </option>
          ))}
        </select>
      </div>
      <button className="btn btn-success mt-3" disabled={isBusy} type="submit">
        Create Expense
      </button>
    </form>
  );
}
