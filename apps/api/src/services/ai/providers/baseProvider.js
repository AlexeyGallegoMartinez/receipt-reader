function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeItem(item) {
  return {
    name: String(item?.name ?? "").trim(),
    price: toNumber(item?.price)
  };
}

export class AIProvider {
  constructor(name) {
    this.name = name;
  }

  // eslint-disable-next-line class-methods-use-this
  async analyzeReceipt(_imagePath) {
    throw new Error("analyzeReceipt must be implemented by provider");
  }

  normalizeResult(result = {}) {
    const items = Array.isArray(result.items) ? result.items.map(normalizeItem) : [];

    return {
      vendor: String(result.vendor ?? "").trim(),
      date: String(result.date ?? "").trim(),
      items,
      subtotal: toNumber(result.subtotal),
      tax: toNumber(result.tax),
      total: toNumber(result.total)
    };
  }
}
