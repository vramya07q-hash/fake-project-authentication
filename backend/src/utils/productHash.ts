
import { keccak256, toUtf8Bytes } from "ethers";

export interface ProductHashInput {
  serialNumber: string;
  name: string;
  manufacturerId: string;
}

export function generateSerialHash(serialNumber: string): string {
  const normalizedSerial = serialNumber.trim().toUpperCase();

  if (!normalizedSerial) {
    throw new Error("Serial number cannot be empty");
  }

  return keccak256(toUtf8Bytes(normalizedSerial));
}

export function generateProductHash(
  product: ProductHashInput
): string {
  const canonicalData = JSON.stringify({
    serialNumber: product.serialNumber.trim().toUpperCase(),
    name: product.name.trim(),
    manufacturerId: product.manufacturerId,
  });

  return keccak256(toUtf8Bytes(canonicalData));
}
