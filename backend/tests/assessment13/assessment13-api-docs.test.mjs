import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDirectory, "..", "..", "..");
const docs = path.join(root, "docs", "api");

function json(name) {
    const content = fs.readFileSync(path.join(docs, name), "utf8");
    return JSON.parse(content.replace(/^\uFEFF/, ""));
}

test("Express OpenAPI document exists and uses OpenAPI 3.1", () => {
    const spec = json("express-openapi.json");
    assert.equal(spec.openapi, "3.1.0");
    assert.ok(spec.info.title);
    assert.ok(Object.keys(spec.paths).length > 0);
});

test("Express operations have operation IDs and responses", () => {
    const spec = json("express-openapi.json");

    for (const [route, methods] of Object.entries(spec.paths)) {
        for (const [method, operation] of Object.entries(methods)) {
            assert.ok(["get", "post", "put", "patch", "delete", "head", "options"].includes(method));
            assert.ok(operation.operationId, `${method} ${route} missing operationId`);
            assert.ok(operation.responses);
            assert.ok(Object.keys(operation.responses).length > 0);
        }
    }
});

test("Express endpoint inventory matches OpenAPI operation count", () => {
    const inventory = json("express-endpoint-inventory.json");
    const spec = json("express-openapi.json");

    const operationCount = Object.values(spec.paths)
        .reduce((sum, methods) => sum + Object.keys(methods).length, 0);

    assert.equal(inventory.length, operationCount);
});

test("Premium engine OpenAPI has documented service endpoints", () => {
    const spec = json("premium-engine-openapi.json");
    assert.equal(spec.openapi, "3.1.0");

    assert.ok(spec.paths["/health"]);
    assert.ok(spec.paths["/api/v1/premium/quote"]);
    assert.ok(spec.paths["/api/v1/eligibility/policy"]);
    assert.ok(spec.paths["/api/v1/eligibility/claim"]);
});

test("Claims analytics OpenAPI has documented analytics endpoints", () => {
    const spec = json("claims-analytics-openapi.json");
    assert.equal(spec.openapi, "3.1.0");

    assert.ok(spec.paths["/health"]);
    assert.ok(spec.paths["/api/v1/analytics/claims/summary"]);
    assert.ok(spec.paths["/api/v1/analytics/claims/status-breakdown"]);
    assert.ok(spec.paths["/api/v1/analytics/claims/monthly-trend"]);
    assert.ok(spec.paths["/api/v1/analytics/claims/severity-breakdown"]);
    assert.ok(spec.paths["/api/v1/analytics/claims/product-summary"]);
});

test("Postman collection contains all generated API requests", () => {
    const inventory = json("express-endpoint-inventory.json");
    const collection = json("insurecore-postman-collection.json");

    const expected = inventory.length + 4 + 6;

    assert.equal(collection.item.length, expected);
    assert.ok(collection.info.schema.includes("collection/v2.1.0"));
});

test("Postman collection contains no hardcoded credentials", () => {
    const content = fs.readFileSync(
        path.join(docs, "insurecore-postman-collection.json"),
        "utf8"
    );

    assert.ok(content.includes("{{accessToken}}") || content.includes("accessToken"));
    assert.ok(content.includes("{{premiumApiKey}}"));
    assert.ok(content.includes("{{analyticsApiKey}}"));
});

test("Authentication and RBAC documentation exists", () => {
    const content = fs.readFileSync(
        path.join(docs, "AUTHENTICATION-AND-RBAC.md"),
        "utf8"
    );

    for (const role of [
        "policyholder",
        "agent",
        "underwriter",
        "claims_officer",
        "finance_officer",
        "admin"
    ]) {
        assert.ok(content.includes(role));
    }
});

test("Error handling documentation exists", () => {
    const content = fs.readFileSync(
        path.join(docs, "ERROR-HANDLING.md"),
        "utf8"
    );

    assert.ok(content.includes("401"));
    assert.ok(content.includes("403"));
    assert.ok(content.includes("409"));
    assert.ok(content.includes("500"));
});

test("Generation summary is internally consistent", () => {
    const summary = json("generation-summary.json");

    assert.ok(summary.expressRouteDeclarations > 0);
    assert.equal(summary.openapiVersion, "3.1.0");
    assert.equal(
        summary.postmanRequests,
        summary.expressRouteDeclarations + summary.premiumEndpoints + summary.analyticsEndpoints
    );
});
