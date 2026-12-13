import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../src/app.js";

test("Root endpoint returns backend service information", async () => {
  const response = await request(app).get("/");

  assert.equal(response.status, 200);
  assert.ok(response.body);
});

test("API metadata endpoint responds successfully", async () => {
  const response = await request(app).get("/api/v1");

  assert.equal(response.status, 200);
  assert.ok(response.body);
});

test("Health liveness endpoint responds successfully", async () => {
  const response = await request(app).get("/api/v1/health/live");

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
});

test("Health readiness endpoint responds successfully", async () => {
  const response = await request(app).get("/api/v1/health/ready");

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
});

test("Products endpoint returns product catalogue", async () => {
  const response = await request(app).get("/api/v1/products");

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.ok(Array.isArray(response.body.data));
});

test("Product detail endpoint returns an existing product", async () => {
  const catalogue = await request(app).get("/api/v1/products");

  assert.equal(catalogue.status, 200);
  assert.ok(catalogue.body.data.length > 0);

  const productCode = catalogue.body.data[0].code;
  const response = await request(app).get(
    `/api/v1/products/${encodeURIComponent(productCode)}`
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
});

test("Unknown product returns 404", async () => {
  const response = await request(app).get(
    "/api/v1/products/INSURECORE-UNKNOWN-PRODUCT"
  );

  assert.equal(response.status, 404);
});

test("Policy list requires authentication", async () => {
  const response = await request(app).get("/api/v1/policies");

  assert.equal(response.status, 401);
});

test("Policy detail requires authentication", async () => {
  const response = await request(app).get(
    "/api/v1/policies/IC-DEMO-1001"
  );

  assert.equal(response.status, 401);
});

test("Claim list requires authentication", async () => {
  const response = await request(app).get("/api/v1/claims");

  assert.equal(response.status, 401);
});

test("Claim detail requires authentication", async () => {
  const response = await request(app).get(
    "/api/v1/claims/CL-DEMO-2001"
  );

  assert.equal(response.status, 401);
});

test("Policy pagination endpoint does not bypass authentication", async () => {
  const response = await request(app).get(
    "/api/v1/policies?page=invalid&limit=invalid"
  );

  assert.equal(response.status, 401);
});

test("Claim pagination endpoint does not bypass authentication", async () => {
  const response = await request(app).get(
    "/api/v1/claims?page=invalid&limit=invalid"
  );

  assert.equal(response.status, 401);
});

test("Quote endpoint rejects an invalid request", async () => {
  const response = await request(app)
    .post("/api/v1/quotes")
    .send({});

  assert.equal(response.status, 400);
});

test("Quote endpoint accepts a valid synthetic quote request", async () => {
  const catalogue = await request(app).get("/api/v1/products");

  assert.equal(catalogue.status, 200);
  assert.ok(catalogue.body.data.length > 0);

  const product = catalogue.body.data[0];

  const response = await request(app)
    .post("/api/v1/quotes")
    .send({
      customerName: "Synthetic Test Customer",
      email: "synthetic.test@example.com",
      productCode: product.code,
      coverageAmount: 500000
    });

  assert.equal(response.status, 202);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.status, "received");
  assert.equal(response.body.data.premiumStatus, "not_calculated");
  assert.equal(response.body.data.persistence, "not_persisted");
});

test("Unknown API route returns 404", async () => {
  const response = await request(app).get(
    "/api/v1/route-that-does-not-exist"
  );

  assert.equal(response.status, 404);
});

test("Responses include a request identifier", async () => {
  const response = await request(app).get("/api/v1/health/live");

  assert.equal(response.status, 200);
  assert.ok(response.body.requestId);
});

test("Client supplied request identifier is propagated", async () => {
  const requestId = "insurecore-api-test-request-001";

  const response = await request(app)
    .get("/api/v1/health/live")
    .set("x-request-id", requestId);

  assert.equal(response.status, 200);
  assert.equal(response.body.requestId, requestId);
});

test("Express identification header is not exposed", async () => {
  const response = await request(app).get("/api/v1/health/live");

  assert.equal(response.headers["x-powered-by"], undefined);
});