
import "dotenv/config";

import jwt from "jsonwebtoken";
import type { AuthUser, JwtPayload } from "../types/auth.js";

const secret = process.env.JWT_SECRET;

if (!secret || secret.length < 32) {
  throw new Error("JWT_SECRET must contain at least 32 characters");
}

const JWT_SECRET: jwt.Secret = secret;

export function generateToken(user: AuthUser): string {
  const payload: JwtPayload = {
    id: user.id,
    email: user.email,
    role: user.role,
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: "1d",
  });
}

export function verifyToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, JWT_SECRET);

  if (
    typeof decoded === "string" ||
    !decoded.id ||
    !decoded.email ||
    !["admin", "manufacturer", "customer"].includes(decoded.role)
  ) {
    throw new Error("Invalid authentication token");
  }

  return decoded as JwtPayload;
}
