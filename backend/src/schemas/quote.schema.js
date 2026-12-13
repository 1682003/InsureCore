import { z } from "zod";

const customerName = z
  .string()
  .trim()
  .min(2, "Customer name must contain at least 2 characters.")
  .max(100, "Customer name cannot exceed 100 characters.");

const email = z
  .string()
  .trim()
  .email("A valid email address is required.")
  .max(254);

const productCode = z.enum([
  "MOTOR-01",
  "HEALTH-01",
  "PROPERTY-01",
  "TRAVEL-01"
]);

const coverageAmount = z
  .number()
  .positive("Coverage amount must be positive.")
  .max(100000000, "Coverage amount exceeds the demonstration limit.");

export const createQuoteSchema = z.object({
  body: z.object({
    customerName,
    email,
    productCode,
    coverageAmount
  }).strict(),
  query: z.object({}),
  params: z.object({})
});