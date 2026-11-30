
import "dotenv/config";

import bcrypt from "bcryptjs";
import { pool } from "../config/database.js";

async function seedAdmin() {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD must be configured"
    );
  }

  if (password.length < 12) {
    throw new Error("Admin password must be at least 12 characters");
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'admin')
       ON CONFLICT (email)
       DO UPDATE SET
         name = EXCLUDED.name,
         password_hash = EXCLUDED.password_hash,
         role = 'admin',
         is_active = TRUE
       RETURNING id, name, email, role`,
      [name, email, passwordHash]
    );

    console.log("Admin account created/updated successfully:");
    console.log(result.rows[0]);
  } finally {
    await pool.end();
  }
}

seedAdmin().catch((error) => {
  console.error("Admin seed failed:", error);
  process.exitCode = 1;
});
