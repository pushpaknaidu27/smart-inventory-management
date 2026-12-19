import { Router } from "express";
import {
  createSale,
  getSale,
  listSales,
} from "../controllers/saleController.js";

const router = Router();

router.get("/", listSales);
router.get("/:id", getSale);
router.post("/", createSale);

export default router;
