import { z } from "zod";

const positiveAmount = z.number().finite().positive();
const nonNegativeAmount = z.number().finite().nonnegative();

const validDate = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  "Date must use YYYY-MM-DD format."
).refine((value) => {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Date must be a valid calendar date.");

const policyFields = {
  policy_status: z.enum(["active", "pending", "cancelled", "expired"]),
  effective_date: validDate,
  expiry_date: validDate,
  event_date: validDate
};

const policyDateRefinement = (value, context) => {
  if (value.expiry_date < value.effective_date) {
    context.addIssue({
      code: "custom",
      path: ["expiry_date"],
      message: "Expiry date cannot precede effective date."
    });
  }
};

export const premiumQuoteSchema = z.object({
  body: z.object({
    product_type: z.enum(["health", "motor", "property", "life"]),
    age: z.number().int().min(18).max(100),
    coverage_amount: positiveAmount.max(10000000),
    deductible: nonNegativeAmount,
    term_months: z.number().int().min(1).max(12),
    risk_score: z.number().int().min(1).max(5)
  }).strict().refine((value) => value.deductible < value.coverage_amount, {
    path: ["deductible"],
    message: "Deductible must be below coverage amount."
  }),
  query: z.object({}),
  params: z.object({})
});

export const policyEligibilitySchema = z.object({
  body: z.object(policyFields).strict().superRefine(policyDateRefinement),
  query: z.object({}),
  params: z.object({})
});

export const claimEligibilitySchema = z.object({
  body: z.object({
    ...policyFields,
    coverage_limit: positiveAmount,
    available_coverage: nonNegativeAmount,
    claim_amount: positiveAmount,
    excluded_event: z.boolean().default(false)
  }).strict().superRefine((value, context) => {
    policyDateRefinement(value, context);
    if (value.available_coverage > value.coverage_limit) {
      context.addIssue({
        code: "custom",
        path: ["available_coverage"],
        message: "Available coverage cannot exceed coverage limit."
      });
    }
  }),
  query: z.object({}),
  params: z.object({})
});