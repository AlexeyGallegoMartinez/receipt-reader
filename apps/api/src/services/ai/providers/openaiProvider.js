import fs from "node:fs/promises";
import path from "node:path";
import OpenAI from "openai";
import { AIProvider } from "./baseProvider.js";

function parseJsonFromText(text) {
  const trimmed = String(text ?? "").trim();
  if (!trimmed) {
    throw new Error("OpenAI returned empty output");
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    // Continue with fallbacks.
  }

  const fenced = trimmed.match(/```json\s*([\s\S]*?)```/i) || trimmed.match(/```([\s\S]*?)```/i);
  if (fenced?.[1]) {
    try {
      return JSON.parse(fenced[1].trim());
    } catch {
      // Continue with fallback.
    }
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    const maybeJson = trimmed.slice(firstBrace, lastBrace + 1);
    return JSON.parse(maybeJson);
  }

  throw new Error("Could not parse JSON from OpenAI output");
}

export class OpenAIProvider extends AIProvider {
  constructor({ mockMode = true, model = "gpt-4.1-mini" } = {}) {
    super("openai");
    this.mockMode = mockMode;
    this.model = model;
    this.client = null;
  }

  async buildInputFromFile(imagePath) {
    const extension = path.extname(imagePath).toLowerCase();
    const bytes = await fs.readFile(imagePath);
    const base64 = bytes.toString("base64");
    const filename = path.basename(imagePath);

    if (extension === ".png") {
      return {
        type: "input_image",
        detail: "high",
        image_url: `data:image/png;base64,${base64}`
      };
    }

    if (extension === ".jpg" || extension === ".jpeg") {
      return {
        type: "input_image",
        detail: "high",
        image_url: `data:image/jpeg;base64,${base64}`
      };
    }

    if (extension === ".pdf") {
      return {
        type: "input_file",
        filename,
        file_data: `data:application/pdf;base64,${base64}`
      };
    }

    throw new Error(`Unsupported file extension for OpenAI analysis: ${extension}`);
  }

  async analyzeReceipt(imagePath) {
    if (!this.mockMode && !process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is required when AI_MOCK_MODE is false");
    }

    if (!this.mockMode && this.client == null) {
      this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }

    if (this.mockMode) {
      const label = path.basename(imagePath, path.extname(imagePath));
      const normalized = this.normalizeResult({
        vendor: `OpenAI Demo (${label})`,
        date: new Date().toISOString().slice(0, 10),
        items: [
          { name: "Milk", price: 3.99 },
          { name: "Bread", price: 2.49 }
        ],
        subtotal: 6.48,
        tax: 0.52,
        total: 7.0
      });

      return {
        normalizedResult: normalized,
        rawResponse: {
          provider: "openai",
          mode: "mock",
          note: "Mock output generated for local scaffolding"
        }
      };
    }

    const fileInput = await this.buildInputFromFile(imagePath);
    const response = await this.client.responses.create({
      model: this.model,
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: [
                "Extract this receipt into strict JSON.",
                "Return ONLY JSON using this schema:",
                "{",
                '  "vendor": "string",',
                '  "date": "YYYY-MM-DD or empty string",',
                '  "items": [{ "name": "string", "price": number }],',
                '  "subtotal": number,',
                '  "tax": number,',
                '  "total": number',
                "}",
                "If uncertain, use empty strings and 0 values."
              ].join("\n")
            },
            fileInput
          ]
        }
      ]
    });

    const outputText = response.output_text?.trim();
    const parsed = parseJsonFromText(outputText);
    const normalized = this.normalizeResult(parsed);

    return {
      normalizedResult: normalized,
      rawResponse: {
        provider: "openai",
        mode: "live",
        model: this.model,
        response_id: response.id,
        output_text: outputText,
        usage: response.usage
      }
    };
  }
}
