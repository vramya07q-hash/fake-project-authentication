import QRCode from "qrcode";
import fs from "fs/promises";
import path from "path";

const qrDirectory = path.resolve(process.cwd(), "storage", "qr-codes");

export async function generateProductQR(serialNumber: string) {
  await fs.mkdir(qrDirectory, { recursive: true });

  const safeSerial = serialNumber.replace(/[^a-zA-Z0-9_-]/g, "_");
  const filePath = path.join(qrDirectory, `${safeSerial}.png`);

  const verificationUrl =
    `${process.env.BACKEND_URL || "http://localhost:5000"}` +
    `/api/products/verify/${encodeURIComponent(serialNumber)}`;

  await QRCode.toFile(filePath, verificationUrl, {
    type: "png",
    width: 500,
    margin: 2,
    errorCorrectionLevel: "H",
  });

  return {
    filePath,
    fileName: `${safeSerial}.png`,
    verificationUrl,
  };
}

export function getProductQRPath(serialNumber: string) {
  const safeSerial = serialNumber.replace(/[^a-zA-Z0-9_-]/g, "_");
  return path.join(qrDirectory, `${safeSerial}.png`);
}