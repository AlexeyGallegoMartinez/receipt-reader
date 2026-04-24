import { createAnalysis } from "../models/analysisModel.js";
import { updateReceiptStatus } from "../models/receiptModel.js";
import { getProvider } from "./ai/providerRegistry.js";

export async function analyzeReceipt({ receipt, models }) {
  const requestedModels = Array.isArray(models) && models.length > 0 ? models : ["openai"];
  const analyses = [];
  let successCount = 0;

  for (const modelName of requestedModels) {
    const startedAt = Date.now();
    const provider = getProvider(modelName);

    if (!provider) {
      const failed = createAnalysis({
        receiptId: receipt.id,
        modelName,
        resultJson: null,
        rawResponse: JSON.stringify({ error: `Unsupported model: ${modelName}` }),
        processingTimeMs: 0,
        status: "failed"
      });

      analyses.push({
        id: failed.id,
        model_name: modelName,
        status: "failed",
        error: `Unsupported model: ${modelName}`
      });

      continue;
    }

    try {
      const payload = await provider.analyzeReceipt(receipt.file_path);
      const normalized = provider.normalizeResult(payload.normalizedResult ?? payload);
      const processingTimeMs = Date.now() - startedAt;

      const success = createAnalysis({
        receiptId: receipt.id,
        modelName,
        resultJson: JSON.stringify(normalized),
        rawResponse: JSON.stringify(payload.rawResponse ?? payload),
        processingTimeMs,
        status: "success"
      });

      analyses.push({
        id: success.id,
        model_name: modelName,
        status: "success",
        processing_time_ms: processingTimeMs,
        result: normalized
      });

      successCount += 1;
    } catch (error) {
      const processingTimeMs = Date.now() - startedAt;
      const failed = createAnalysis({
        receiptId: receipt.id,
        modelName,
        resultJson: null,
        rawResponse: JSON.stringify({ error: error.message }),
        processingTimeMs,
        status: "failed"
      });

      analyses.push({
        id: failed.id,
        model_name: modelName,
        status: "failed",
        processing_time_ms: processingTimeMs,
        error: error.message
      });
    }
  }

  const receiptStatus = successCount > 0 ? "processed" : "failed";
  updateReceiptStatus(receipt.id, receiptStatus);

  return {
    receipt_status: receiptStatus,
    analyses
  };
}
