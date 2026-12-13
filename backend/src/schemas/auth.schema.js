import { z } from "zod";

const passwordSchema = z.string()
  .min(12, "Password must contain at least 12 characters.")
  .max(72, "Password must not exceed 72 characters.")
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must not exceed 72 UTF-8 bytes.")
  .regex(/[a-z]/, "Password must contain a lowercase letter.")
  .regex(/[A-Z]/, "Password must contain an uppercase letter.")
  .regex(/[0-9]/, "Password must contain a number.")
  .regex(/[^A-Za-z0-9]/, "Password must contain a special character.");

export const registerSchema = z.object({
  body: z.object({
    tenantCode: z.string().trim().min(2).max(50),
    fullName: z.string().trim().min(2).max(150),
    email: z.string().trim().email().max(254),
    password: passwordSchema
  }).strict(),
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough()
});

export const loginSchema = z.object({
  body: z.object({
    tenantCode: z.string().trim().min(2).max(50),
    email: z.string().trim().email().max(254),
    password: z.string().min(1).max(128)
  }).strict(),
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough()
});

export const refreshSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(40).max(200)
  }).strict(),
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough()
});

export const provisionSchema = z.object({
  body: z.object({
    tenantCode: z.string().trim().min(2).max(50),
    fullName: z.string().trim().min(2).max(150),
    email: z.string().trim().email().max(254),
    password: passwordSchema,
    role: z.enum([
      "agent",
      "underwriter",
      "claims_officer",
      "finance_officer",
      "admin",
      "policyholder"
    ])
  }).strict(),
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough()
});