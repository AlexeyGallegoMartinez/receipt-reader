import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { initDb, UPLOAD_DIR } from "./db.js";
import expensesRouter from "./routes/expenses.js";
import receiptsRouter from "./routes/receipts.js";
import {
  listProviderNames,
  refreshProviderRegistry,
} from "./services/ai/providerRegistry.js";

dotenv.config();

initDb();
refreshProviderRegistry();

const app = express();
const port = Number(process.env.PORT || 4000);

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  : null;

app.use(cors(allowedOrigins ? { origin: allowedOrigins } : undefined));
app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(UPLOAD_DIR));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    providers: listProviderNames(),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/receipts", receiptsRouter);
app.use("/api/expenses", expensesRouter);

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

app.use((error, _req, res, _next) => {
  const status = error.statusCode || error.status || 500;
  res.status(status).json({
    error: error.message || "Internal server error",
  });
});

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`ReceiptReader API listening on http://localhost:${port}`);
});
