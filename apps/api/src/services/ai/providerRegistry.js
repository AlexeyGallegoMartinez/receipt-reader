import { HuggingFaceProvider } from "./providers/huggingFaceProvider.js";
import { OllamaProvider } from "./providers/ollamaProvider.js";
import { OpenAIProvider } from "./providers/openaiProvider.js";

function toBoolean(value) {
  return String(value ?? "").toLowerCase() === "true";
}

function buildProviders() {
  const mockMode = toBoolean(process.env.AI_MOCK_MODE ?? "true");

  return {
    openai: new OpenAIProvider({
      mockMode,
      model: process.env.OPENAI_MODEL
    }),
    ollama: new OllamaProvider({ mockMode, baseUrl: process.env.OLLAMA_BASE_URL }),
    huggingface: new HuggingFaceProvider({
      mockMode,
      baseUrl: process.env.HF_SERVICE_BASE_URL
    })
  };
}

let providers = buildProviders();

export function refreshProviderRegistry() {
  providers = buildProviders();
}

export function getProvider(modelName) {
  return providers[modelName];
}

export function listProviderNames() {
  return Object.keys(providers);
}
