const test = require("node:test");
const assert = require("node:assert/strict");

function isValidQuoteAmount(amount) {
  return Number.isFinite(amount) &&
    amount >= 10000 &&
    amount <= 100000000;
}

const roles = [
  "policyholder",
  "agent",
  "underwriter",
  "claims_officer",
  "finance_officer",
  "administrator"
];

test("accepts minimum coverage", () => {
  assert.equal(isValidQuoteAmount(10000), true);
});

test("accepts normal coverage", () => {
  assert.equal(isValidQuoteAmount(500000), true);
});

test("rejects coverage below minimum", () => {
  assert.equal(isValidQuoteAmount(9999), false);
});

test("rejects coverage above maximum", () => {
  assert.equal(isValidQuoteAmount(100000001), false);
});

test("rejects NaN", () => {
  assert.equal(isValidQuoteAmount(Number.NaN), false);
});

test("rejects infinity", () => {
  assert.equal(isValidQuoteAmount(Number.POSITIVE_INFINITY), false);
});

test("declares six required roles", () => {
  assert.equal(roles.length, 6);
});

test("includes policyholder role", () => {
  assert.ok(roles.includes("policyholder"));
});

test("includes underwriter role", () => {
  assert.ok(roles.includes("underwriter"));
});

test("includes claims officer role", () => {
  assert.ok(roles.includes("claims_officer"));
});

test("includes finance officer role", () => {
  assert.ok(roles.includes("finance_officer"));
});

test("includes administrator role", () => {
  assert.ok(roles.includes("administrator"));
});

test("does not include undeclared superuser role", () => {
  assert.equal(roles.includes("superuser"), false);
});