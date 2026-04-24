import { useAppContext } from "../context/AppContext";

export default function AnalyzeCard() {
  const { sortedReceipts, isBusy, analyzeReceipt } = useAppContext();

  return (
    <div className="card">
      <h2 className="text-lg font-medium">2. Analyze Receipts</h2>
      <p className="muted-text mt-1 text-sm">Run analysis for each uploaded receipt.</p>

      <div className="mt-3 space-y-2">
        {sortedReceipts.length === 0 ? (
          <p className="muted-text text-sm">No receipts yet.</p>
        ) : (
          sortedReceipts.map((receipt) => (
            <div className="soft-row flex items-center justify-between rounded-xl px-3 py-2" key={receipt.id}>
              <div className="text-sm">
                <div className="font-medium">Receipt #{receipt.id}</div>
                <div className="muted-text">{receipt.status}</div>
              </div>
              <button
                className="btn btn-accent"
                disabled={isBusy}
                onClick={() => analyzeReceipt(receipt.id)}
                type="button"
              >
                Analyze
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
