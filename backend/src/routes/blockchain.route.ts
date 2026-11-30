
import { Router } from "express";

import {
  getBlockchainStatus,
} from "../services/blockchain.service.js";

const router = Router();

router.get("/status", async (_req, res) => {
  try {
    const status = await getBlockchainStatus();

    res.json({
      success: true,
      message: "Blockchain connection successful",
      blockchain: status,
    });
  } catch (error) {
    console.error("Blockchain status error:", error);

    res.status(503).json({
      success: false,
      message: "Blockchain connection failed",
    });
  }
});

export default router;
