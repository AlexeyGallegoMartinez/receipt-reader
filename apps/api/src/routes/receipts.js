import express from "express";
import multer from "multer";
import path from "node:path";
import {
  analyzeReceiptController,
  getReceiptController,
  listReceiptAnalysesController,
  listReceiptsController,
  uploadReceiptController
} from "../controllers/receiptController.js";
import { UPLOAD_DIR } from "../db.js";

const router = express.Router();
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "application/pdf"]);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, UPLOAD_DIR);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1_000_000)}${extension}`;
    callback(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(new Error("Only JPG, PNG, and PDF uploads are allowed"));
      return;
    }

    callback(null, true);
  }
});

router.get("/", listReceiptsController);
router.post("/upload", upload.single("file"), uploadReceiptController);
router.post("/:id/analyze", analyzeReceiptController);
router.get("/:id", getReceiptController);
router.get("/:id/analyses", listReceiptAnalysesController);

export default router;
