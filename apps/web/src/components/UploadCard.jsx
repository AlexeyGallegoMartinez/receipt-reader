import { useAppContext } from "../context/AppContext";

export default function UploadCard() {
  const { isBusy, receiptFile, setReceiptFile, uploadReceipt } = useAppContext();

  async function handleSubmit(event) {
    event.preventDefault();
    await uploadReceipt();
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2 className="text-lg font-medium">1. Upload Receipt</h2>
      <input
        className="input-base mt-3 block w-full"
        type="file"
        accept="image/jpeg,image/png,application/pdf"
        onChange={(event) => setReceiptFile(event.target.files?.[0] || null)}
      />
      {receiptFile?.name ? <p className="muted-text mt-2 text-xs">Selected: {receiptFile.name}</p> : null}
      <button className="btn btn-primary mt-3" disabled={isBusy} type="submit">
        Upload
      </button>
    </form>
  );
}
