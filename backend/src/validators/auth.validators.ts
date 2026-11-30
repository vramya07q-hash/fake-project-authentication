
import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(150),

  email: z.string().trim().email().max(255),

  password: z.string().min(8).max(72),

  role: z.enum(["customer", "manufacturer"]),

  companyName: z.string().trim().min(2).max(200).optional(),
}).superRefine((data, ctx) => {
  if (data.role === "manufacturer" && !data.companyName) {
    ctx.addIssue({
      code: "custom",
      path: ["companyName"],
      message: "Company name is required for manufacturers",
    });
  }
});

export const loginSchema = z.object({
  email: z.string().trim().email(),

  password: z.string().min(1).max(72),
});
