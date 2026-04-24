import { useAppContext } from "../context/AppContext";

function ResultItemsTable({ items, formatMoney }) {
  if (!items?.length) {
    return <p className="muted-text mt-3 text-sm">No line items found.</p>;
  }

  return (
    <div className="table-soft mt-3 overflow-hidden rounded-xl border">
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className="px-3 py-2 text-left font-medium">Item</th>
            <th className="px-3 py-2 text-left font-medium">Price</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={`${item.name}-${index}`}>
              <td className="px-3 py-2">{item.name || "-"}</td>
              <td className="px-3 py-2">{formatMoney(item.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AnalysisResultsCard() {
  const {
    openAiResults,
    showAnalysisSection,
    toggleAnalysisSection,
    refreshData,
    isBusy,
    formatMoney,
    formatDateTime
  } = useAppContext();

  return (
    <section className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-medium">3. Analysis Results</h2>
        <div className="flex gap-2">
          <button
            className="btn btn-ghost"
            disabled={isBusy}
            onClick={() => refreshData().catch(() => {})}
            type="button"
          >
            Refresh
          </button>
          <button className="btn btn-ghost" onClick={toggleAnalysisSection} type="button">
            {showAnalysisSection ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      {showAnalysisSection ? (
        <div className="space-y-3">
          {openAiResults.length === 0 ? (
            <p className="muted-text text-sm">No results yet.</p>
          ) : (
            openAiResults.map((analysis, index) => (
              <details className="result-detail rounded-xl border" key={analysis.id} open={index === 0}>
                <summary className="result-summary cursor-pointer list-none px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium">Result #{index + 1}</div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="meta-pill text-sm">ID {analysis.id} · receipt #{analysis.receipt_id}</div>
                      <div className="meta-pill text-sm">Analyzed {formatDateTime(analysis.created_at)}</div>
                    </div>
                  </div>
                </summary>

                <div className="border-t px-4 py-3 text-sm">
                  <div className="grid gap-2 md:grid-cols-2">
                    <div>
                      <span className="font-medium">Vendor:</span> {analysis.result.vendor || "-"}
                    </div>
                    <div>
                      <span className="font-medium">Date:</span> {analysis.result.date || "-"}
                    </div>
                  </div>

                  <ResultItemsTable formatMoney={formatMoney} items={analysis.result.items} />

                  <div className="mt-3 grid gap-2 text-sm md:grid-cols-3">
                    <div className="total-chip rounded-xl px-3 py-2">
                      <span className="font-medium">Subtotal:</span> {formatMoney(analysis.result.subtotal)}
                    </div>
                    <div className="total-chip rounded-xl px-3 py-2">
                      <span className="font-medium">Tax:</span> {formatMoney(analysis.result.tax)}
                    </div>
                    <div className="total-chip rounded-xl px-3 py-2">
                      <span className="font-medium">Total:</span> {formatMoney(analysis.result.total)}
                    </div>
                  </div>
                </div>
              </details>
            ))
          )}
        </div>
      ) : (
        <p className="muted-text text-sm">Analysis section is hidden.</p>
      )}
    </section>
  );
}
