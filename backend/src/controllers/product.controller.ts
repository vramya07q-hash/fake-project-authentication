
import type { Request, Response } from "express";
import fs from "fs/promises";
import { pool } from "../config/database.js";
import {
  generateProductHash,
  generateSerialHash,
} from "../utils/productHash.js";
import {
  registerProductOnBlockchain,
  verifyProductOnBlockchain,
} from "../services/blockchain.service.js";
import {
  generateProductQR,
  getProductQRPath,
} from "../services/qr.service.js";

export async function registerProduct(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const {
    name,
    serialNumber,
    description,
    category,
    imageUrl,
    manufacturedAt,
  } = req.body;

  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof serialNumber !== "string" ||
    !serialNumber.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Product name and serial number are required",
    });
  }

  if (description !== undefined && typeof description !== "string") {
    return res.status(400).json({
      success: false,
      message: "Invalid product description",
    });
  }

  if (category !== undefined && typeof category !== "string") {
    return res.status(400).json({
      success: false,
      message: "Invalid product category",
    });
  }

  if (imageUrl !== undefined && typeof imageUrl !== "string") {
    return res.status(400).json({
      success: false,
      message: "Invalid product image URL",
    });
  }

  const normalizedSerial = serialNumber.trim().toUpperCase();

  try {
    const manufacturerResult = await pool.query(
      `SELECT id FROM manufacturers WHERE user_id = $1`,
      [req.user.id]
    );

    if (manufacturerResult.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: "Manufacturer profile not found",
      });
    }

    const manufacturerId = manufacturerResult.rows[0].id;

    const productHash = generateProductHash({
      serialNumber: normalizedSerial,
      name: name.trim(),
      manufacturerId,
    });

    const serialHash = generateSerialHash(normalizedSerial);

    const client = await pool.connect();
    let productId: string;

    try {
      await client.query("BEGIN");

      const productResult = await client.query(
        `INSERT INTO products (
          manufacturer_id, name, description, serial_number,
          category, image_url, product_hash, manufactured_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id`,
        [
          manufacturerId,
          name.trim(),
          description || null,
          normalizedSerial,
          category || null,
          imageUrl || null,
          productHash,
          manufacturedAt || null,
        ]
      );

      productId = productResult.rows[0].id;

      await client.query(
        `INSERT INTO blockchain_records (
          product_id, product_hash, status, network_name
        )
        VALUES ($1, $2, 'pending', 'hardhat-local')`,
        [productId, productHash]
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");

      const dbError = error as { code?: string };

      if (dbError.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "A product with this serial number already exists",
        });
      }

      throw error;
    } finally {
      client.release();
    }

    let blockchainResult;

    try {
      blockchainResult = await registerProductOnBlockchain(
        serialHash,
        productHash
      );

      await pool.query(
        `UPDATE blockchain_records
         SET transaction_hash = $1,
             contract_address = $2,
             block_number = $3,
             status = 'confirmed'
         WHERE product_id = $4`,
        [
          blockchainResult.transactionHash,
          blockchainResult.contractAddress,
          blockchainResult.blockNumber,
          productId,
        ]
      );
    } catch (error) {
      console.error("Blockchain registration error:", error);

      await pool.query(
        `UPDATE blockchain_records SET status = 'failed'
         WHERE product_id = $1`,
        [productId]
      );

      return res.status(502).json({
        success: false,
        message: "Product saved, but blockchain registration failed",
        productId,
        blockchainStatus: "failed",
      });
    }

    // Generate the QR only after successful blockchain registration.
    let qrCode = null;

    try {
      const qr = await generateProductQR(normalizedSerial);
      qrCode = {
        downloadUrl: `/api/products/qr/${encodeURIComponent(normalizedSerial)}`,
        verificationUrl: qr.verificationUrl,
      };
    } catch (qrError) {
      console.error("QR generation failed:", qrError);
    }

    return res.status(201).json({
      success: true,
      message: "Product registered successfully on blockchain",
      product: {
        id: productId,
        name: name.trim(),
        serialNumber: normalizedSerial,
        productHash,
      },
      blockchain: blockchainResult,
      qrCode,
      qrGenerated: qrCode !== null,
    });
  } catch (error) {
    console.error("Product registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to register product",
    });
  }
}

export async function verifyProduct(req: Request, res: Response) {
  const serialNumber = req.params.serialNumber;

  if (typeof serialNumber !== "string" || !serialNumber.trim()) {
    return res.status(400).json({
      success: false,
      message: "Serial number is required",
    });
  }

  try {
    const normalizedSerial = serialNumber.trim().toUpperCase();

    const productResult = await pool.query(
      `SELECT
        p.id, p.name, p.description, p.serial_number, p.category,
        p.image_url, p.product_hash, p.status, p.registered_at,
        b.transaction_hash, b.contract_address, b.block_number,
        b.status AS blockchain_status
       FROM products p
       LEFT JOIN blockchain_records b ON p.id = b.product_id
       WHERE p.serial_number = $1`,
      [normalizedSerial]
    );

    if (productResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        authentic: false,
        message: "Product not found in our registry",
      });
    }

    const product = productResult.rows[0];

    const blockchainResult = await verifyProductOnBlockchain(
      generateSerialHash(normalizedSerial)
    );

    const isAuthentic =
      blockchainResult.exists &&
      blockchainResult.active &&
      product.status === "active" &&
      product.blockchain_status === "confirmed" &&
      blockchainResult.productHash === product.product_hash;

    return res.status(200).json({
      success: true,
      authentic: isAuthentic,
      message: isAuthentic
        ? "Product is authentic"
        : "Product authenticity could not be verified",
      product: {
        id: product.id,
        name: product.name,
        serialNumber: product.serial_number,
        category: product.category,
        imageUrl: product.image_url,
      },
      blockchain: {
        exists: blockchainResult.exists,
        active: blockchainResult.active,
        manufacturer: blockchainResult.manufacturer,
        registeredAt: blockchainResult.registeredAt,
        transactionHash: product.transaction_hash,
        contractAddress: product.contract_address,
        blockNumber: product.block_number,
      },
    });
  } catch (error) {
    console.error("Product verification error:", error);

    return res.status(503).json({
      success: false,
      authentic: false,
      message: "Product verification service is temporarily unavailable",
    });
  }
}

// Generate or download the QR code for an existing registered product.
export async function downloadProductQR(req: Request, res: Response) {
  const serialNumber = req.params.serialNumber;

  if (typeof serialNumber !== "string" || !serialNumber.trim()) {
    return res.status(400).json({
      success: false,
      message: "Serial number is required",
    });
  }

  try {
    const normalizedSerial = serialNumber.trim().toUpperCase();

    const result = await pool.query(
      `SELECT p.serial_number
       FROM products p
       JOIN blockchain_records b ON b.product_id = p.id
       WHERE p.serial_number = $1
         AND p.status = 'active'
         AND b.status = 'confirmed'`,
      [normalizedSerial]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Registered product not found",
      });
    }

    const filePath = getProductQRPath(normalizedSerial);

    try {
      await fs.access(filePath);
    } catch {
      await generateProductQR(normalizedSerial);
    }

    return res.download(filePath, `${normalizedSerial}.png`);
  } catch (error) {
    console.error("QR download error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate or download QR code",
    });
  }
}
