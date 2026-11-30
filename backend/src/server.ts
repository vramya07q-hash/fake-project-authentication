
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";

import {
  pool,
  connectDatabase,
} from "./config/database.js";

import { connectBlockchain } from "./config/blockchain.js";

import authRoutes from "./routes/auth.routes.js";
import blockchainRoutes from "./routes/blockchain.route.js";
import productRoutes from "./routes/product.routes.js";

import {
  authenticate,
  authorize,
} from "./middleware/auth.middleware.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Fake Product Authentication API is running",
    version: "1.0.0",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    status: "healthy",
    service: "backend",
  });
});

app.get("/api/health/database", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT current_database() AS database_name"
    );

    res.json({
      success: true,
      database: result.rows[0].database_name,
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

app.use("/api/auth", authRoutes);

app.use("/api/blockchain", blockchainRoutes);

app.use("/api/products", productRoutes);

app.get(
  "/api/admin/dashboard",
  authenticate,
  authorize("admin"),
  (_req, res) => {
    res.json({
      success: true,
      message: "Welcome to the admin dashboard",
    });
  }
);

app.get(
  "/api/manufacturer/dashboard",
  authenticate,
  authorize("manufacturer"),
  (_req, res) => {
    res.json({
      success: true,
      message: "Welcome to the manufacturer dashboard",
    });
  }
);

app.get(
  "/api/customer/dashboard",
  authenticate,
  authorize("customer"),
  (_req, res) => {
    res.json({
      success: true,
      message: "Welcome to the customer dashboard",
    });
  }
);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDatabase();

    await connectBlockchain();

    app.listen(PORT, () => {
      console.log("--------------------------------");
      console.log("Fake Product Authentication API");
      console.log(`Server: http://localhost:${PORT}`);
      console.log("PostgreSQL: Connected");
      console.log("Blockchain: Connected");
      console.log("Authentication: Ready");
      console.log("Product registration: Ready");
      console.log("--------------------------------");
    });
  } catch (error) {
    console.error("Application startup failed:", error);
    process.exit(1);
  }
}

startServer();
