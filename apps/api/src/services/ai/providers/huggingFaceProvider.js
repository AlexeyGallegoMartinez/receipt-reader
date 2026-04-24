import path from "node:path";
import { AIProvider } from "./baseProvider.js";

export class HuggingFaceProvider extends AIProvider {
  constructor({ mockMode = true, baseUrl = "http://localhost:8000" } = {}) {
    super("huggingface");
    this.mockMode = mockMode;
    this.baseUrl = baseUrl;
  }

  async analyzeReceipt(imagePath) {
    if (!this.mockMode) {
      const response = await fetch(`${this.baseUrl}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_path: imagePath })
      });

      if (!response.ok) {
        const details = await response.text();
        throw new Error(`HuggingFace service failed with status ${response.status}: ${details}`);
      }

      const payload = await response.json();
      return {
        normalizedResult: this.normalizeResult(payload),
        rawResponse: {
          provider: "huggingface",
          mode: "live",
          service_response: payload
        }
      };
    }

    const label = path.basename(imagePath, path.extname(imagePath));
    const normalized = this.normalizeResult({
      vendor: `HF Demo (${label})`,
      date: new Date().toISOString().slice(0, 10),
      items: [
        { name: "Notebook", price: 6.99 },
        { name: "Pen", price: 1.99 }
      ],
      subtotal: 8.98,
      tax: 0.72,
      total: 9.7
    });

    return {
      normalizedResult: normalized,
      rawResponse: {
        provider: "huggingface",
        mode: "mock",
        note: "Mock output generated for local scaffolding"
      }
    };
  }
}
