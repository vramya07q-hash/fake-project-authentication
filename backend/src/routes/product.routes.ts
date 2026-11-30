
import { Router } from "express";

import {
  registerProduct,
  verifyProduct,
  downloadProductQR,
} from "../controllers/product.controller.js";

import {
  authenticate,
  authorize,
} from "../middleware/auth.middleware.js";

const router = Router();

// Manufacturer-only product registration
router.post(
  "/",
  authenticate,
  authorize("manufacturer"),
  registerProduct
);

// Public QR code download
router.get("/qr/:serialNumber", downloadProductQR);

// Public product verification
router.get("/verify/:serialNumber", verifyProduct);

export default router;
