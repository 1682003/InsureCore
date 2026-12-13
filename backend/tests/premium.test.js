import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../src/app.js";
import {
  premiumQuoteSchema,
  policyEligibilitySchema,
  claimEligibilitySchema
} from "../src/schemas/premium.schema.js";

test("Premium quote endpoint requires authentication", async () => {
  const response = await request(app)
    .post("/api/v1/premium/quote")
    .send({});
  assert.equal(response.status, 401);
});

test("Policy eligibility endpoint requires authentication", async () => {
  const response = await request(app)
    .post("/api/v1/premium/eligibility/policy")
    .send({});
  assert.equal(response.status, 401);
});

test("Claim eligibility endpoint requires authentication", async () => {
  const response = await request(app)
    .post("/api/v1/premium/eligibility/claim")
    .send({});
  assert.equal(response.status, 401);
});

test("Premium quote schema accepts a valid engine request", () => {
  const result = premiumQuoteSchema.safeParse({
    body: {
      product_type: "health",
      age: 30,
      coverage_amount: 500000,
      deductible: 10000,
      term_months: 12,
      risk_score: 3
    },
    query: {},
    params: {}
  });
  assert.equal(result.success, true);
});

test("Premium quote schema rejects deductible equal to coverage", () => {
  const result = premiumQuoteSchema.safeParse({
    body: {
      product_type: "health",
      age: 30,
      coverage_amount: 100000,
      deductible: 100000,
      term_months: 12,
      risk_score: 3
    },
    query: {},
    params: {}
  });
  assert.equal(result.success, false);
});

test("Premium quote schema rejects unsupported product type", () => {
  const result = premiumQuoteSchema.safeParse({
    body: {
      product_type: "travel",
      age: 30,
      coverage_amount: 100000,
      deductible: 1000,
      term_months: 12,
      risk_score: 3
    },
    query: {},
    params: {}
  });
  assert.equal(result.success, false);
});

test("Policy eligibility schema rejects expiry before effective date", () => {
  const result = policyEligibilitySchema.safeParse({
    body: {
      policy_status: "active",
      effective_date: "2026-12-31",
      expiry_date: "2026-01-01",
      event_date: "2026-06-01"
    },
    query: {},
    params: {}
  });
  assert.equal(result.success, false);
});

test("Policy eligibility schema rejects invalid calendar dates", () => {
  const result = policyEligibilitySchema.safeParse({
    body: {
      policy_status: "active",
      effective_date: "2026-02-30",
      expiry_date: "2026-12-31",
      event_date: "2026-06-01"
    },
    query: {},
    params: {}
  });
  assert.equal(result.success, false);
});

test("Claim eligibility schema rejects available coverage above limit", () => {
  const result = claimEligibilitySchema.safeParse({
    body: {
      policy_status: "active",
      effective_date: "2026-01-01",
      expiry_date: "2026-12-31",
      event_date: "2026-06-01",
      coverage_limit: 500000,
      available_coverage: 600000,
      claim_amount: 100000,
      excluded_event: false
    },
    query: {},
    params: {}
  });
  assert.equal(result.success, false);
});

test("Claim eligibility schema defaults excluded_event to false", () => {
  const result = claimEligibilitySchema.safeParse({
    body: {
      policy_status: "active",
      effective_date: "2026-01-01",
      expiry_date: "2026-12-31",
      event_date: "2026-06-01",
      coverage_limit: 500000,
      available_coverage: 300000,
      claim_amount: 100000
    },
    query: {},
    params: {}
  });
  assert.equal(result.success, true);
  assert.equal(result.data.body.excluded_event, false);
});