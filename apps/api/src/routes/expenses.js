import express from "express";
import {
  createExpenseController,
  listExpensesController,
  matchExpenseController
} from "../controllers/expenseController.js";

const router = express.Router();

router.get("/", listExpensesController);
router.post("/", createExpenseController);
router.post("/:id/match", matchExpenseController);

export default router;
