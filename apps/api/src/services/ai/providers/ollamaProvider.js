import path from "node:path";
import { AIProvider } from "./baseProvider.js";

export class OllamaProvider extends AIProvider {
  constructor({ mockMode = true, baseUrl = "http://localhost:11434" } = {}) {
    super("ollama");
    this.mockMode = mockMode;
    this.baseUrl = baseUrl;
  }

  async analyzeReceipt(imagePath) {
    const label = path.basename(imagePath, path.extname(imagePath));

    if (!this.mockMode) {
      throw new Error(`Ollama integration placeholder at ${this.baseUrl}`);
    }

    const normalized = this.normalizeResult({
      vendor: `Ollama Demo (${label})`,
      date: new Date().toISOString().slice(0, 10),
      items: [
        { name: "Eggs", price: 4.25 },
        { name: "Coffee", price: 8.5 }
      ],
      subtotal: 12.75,
      tax: 0.89,
      total: 13.64
    });

    return {
      normalizedResult: normalized,
      rawResponse: {
        provider: "ollama",
        mode: "mock",
        note: "Mock output generated for local scaffolding"
      }
    };
  }
}
