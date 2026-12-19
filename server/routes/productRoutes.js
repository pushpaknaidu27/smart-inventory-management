import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getProduct,
  listLowStockProducts,
  listProducts,
  updateProduct,
} from "../controllers/productController.js";

const router = Router();

router.get("/", listProducts);
router.get("/low-stock", listLowStockProducts);
router.get("/:id", getProduct);
router.post("/", createProduct);
router.put("/:id", updateProduct);
router.delete("/:id", deleteProduct);

export default router;
