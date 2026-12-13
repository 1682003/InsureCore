import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const output = path.join(root, "docs", "api");

fs.mkdirSync(output, { recursive: true });

function walk(dir, extensions = [".js", ".mjs", ".py"]) {
    if (!fs.existsSync(dir)) return [];

    return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const full = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            if (["node_modules", ".venv", "__pycache__", ".next"].includes(entry.name)) {
                return [];
            }
            return walk(full, extensions);
        }

        return extensions.includes(path.extname(entry.name)) ? [full] : [];
    });
}

function read(file) {
    return fs.readFileSync(file, "utf8");
}

function normalizePath(value) {
    let result = value.replace(/\\/g, "/");

    if (!result.startsWith("/")) result = "/" + result;

    result = result.replace(/\/+/g, "/");

    if (result.length > 1) result = result.replace(/\/$/, "");

    return result;
}

function joinPath(a, b) {
    return normalizePath(`${a}/${b}`);
}

function toOpenApiPath(route) {
    return route
        .replace(/:([A-Za-z0-9_]+)/g, "{$1}")
        .replace(/\*/g, "{wildcard}");
}

function titleCase(value) {
    return value
        .replace(/\.routes?\.js$/, "")
        .replace(/[-_.]/g, " ")
        .replace(/\b\w/g, c => c.toUpperCase());
}

const routeRoot = path.join(root, "backend", "src", "routes");
const routeFiles = walk(routeRoot, [".js", ".mjs"]);

const routeImports = new Map();
const mountEdges = [];

for (const file of routeFiles) {
    const source = read(file);

    const importRegex =
        /import\s+([A-Za-z_$][\w$]*)\s+from\s+["']([^"']+)["']/g;

    let match;

    while ((match = importRegex.exec(source)) !== null) {
        const variable = match[1];
        const specifier = match[2];

        if (!specifier.startsWith(".")) continue;

        const resolved = path.resolve(path.dirname(file), specifier);

        if (fs.existsSync(resolved)) {
            routeImports.set(variable, resolved);
        }
    }

    const mountRegex =
        /(?:router|app|apiRouter)\.use\s*\(\s*["']([^"']+)["']\s*,\s*([A-Za-z_$][\w$]*)/g;

    while ((match = mountRegex.exec(source)) !== null) {
        const variable = match[2];
        const target = routeImports.get(variable);

        if (target) {
            mountEdges.push({
                from: file,
                to: target,
                prefix: normalizePath(match[1])
            });
        }
    }
}

const appFile = path.join(root, "backend", "src", "app.js");
const routeIndex = path.join(routeRoot, "index.js");

const apiMounts = [];

for (const file of [appFile, routeIndex]) {
    if (!fs.existsSync(file)) continue;

    const source = read(file);

    const imports = new Map();

    const importRegex =
        /import\s+([A-Za-z_$][\w$]*)\s+from\s+["']([^"']+)["']/g;

    let match;

    while ((match = importRegex.exec(source)) !== null) {
        imports.set(match[1], path.resolve(path.dirname(file), match[2]));
    }

    const mountRegex =
        /(?:app|router|apiRouter)\.use\s*\(\s*["']([^"']+)["']\s*,\s*([A-Za-z_$][\w$]*)/g;

    while ((match = mountRegex.exec(source)) !== null) {
        const target = imports.get(match[2]);

        if (target && fs.existsSync(target)) {
            apiMounts.push({
                file: target,
                prefix: normalizePath(match[1])
            });
        }
    }
}

const prefixMap = new Map();

function addPrefix(file, prefix) {
    const key = path.resolve(file);
    const existing = prefixMap.get(key) ?? [];

    if (!existing.includes(prefix)) {
        existing.push(prefix);
        prefixMap.set(key, existing);
    }
}

for (const mount of apiMounts) {
    addPrefix(mount.file, mount.prefix);
}

for (let pass = 0; pass < 8; pass++) {
    for (const edge of mountEdges) {
        const parentPrefixes = prefixMap.get(path.resolve(edge.from)) ?? [];

        for (const parent of parentPrefixes) {
            addPrefix(edge.to, joinPath(parent, edge.prefix));
        }
    }
}

const expressRoutes = [];

for (const file of routeFiles) {
    const source = read(file);

    const routeRegex =
        /\b(?:router|app)\.(get|post|put|patch|delete|options|head)\s*\(\s*["'`]([^"'`]+)["'`]/g;

    let match;

    while ((match = routeRegex.exec(source)) !== null) {
        const method = match[1].toLowerCase();
        const localPath = normalizePath(match[2]);

        const prefixes = prefixMap.get(path.resolve(file)) ?? [];

        const actualPrefixes = prefixes.length ? prefixes : [""];

        for (const prefix of actualPrefixes) {
            const fullPath = prefix
                ? joinPath(prefix, localPath)
                : localPath;

            const relativeFile = path.relative(root, file).replace(/\\/g, "/");

            expressRoutes.push({
                method,
                path: fullPath,
                openapiPath: toOpenApiPath(fullPath),
                source: relativeFile,
                sourceRoute: localPath,
                tag: titleCase(path.basename(file)),
                mountResolved: prefixes.length > 0
            });
        }
    }
}

const uniqueExpress = [
    ...new Map(
        expressRoutes.map(r => [
            `${r.method} ${r.path} ${r.source}`,
            r
        ])
    ).values()
].sort((a, b) =>
    a.path.localeCompare(b.path) || a.method.localeCompare(b.method)
);

if (!uniqueExpress.length) {
    throw new Error("No Express route declarations discovered. Refusing to generate empty API documentation.");
}

const expressPaths = {};

for (const route of uniqueExpress) {
    const p = route.openapiPath;

    expressPaths[p] ??= {};

    const operationId =
        `${route.method}_${p}`
            .replace(/[{}]/g, "")
            .replace(/[^A-Za-z0-9]+/g, "_")
            .replace(/^_|_$/g, "");

    expressPaths[p][route.method] = {
        operationId,
        tags: [route.tag],
        summary: `${route.method.toUpperCase()} ${route.path}`,
        description:
            `Source: ${route.source}. ` +
            `Declared route: ${route.sourceRoute}. ` +
            (route.mountResolved
                ? "Mount prefix resolved from application/router imports."
                : "Mount prefix could not be resolved automatically; verify against application mounting."),
        responses: {
            "200": {
                description: "Successful response. Confirm exact response schema in implementation."
            },
            "400": {
                description: "Invalid request, when applicable."
            },
            "401": {
                description: "Authentication required, when applicable."
            },
            "403": {
                description: "Insufficient permissions, when applicable."
            },
            "404": {
                description: "Resource not found, when applicable."
            },
            "409": {
                description: "Conflict or idempotency conflict, when applicable."
            },
            "422": {
                description: "Validation failure, when applicable."
            },
            "500": {
                description: "Unexpected server error."
            }
        },
        "x-source-file": route.source,
        "x-source-route": route.sourceRoute,
        "x-mount-prefix-resolved": route.mountResolved
    };
}

const expressSpec = {
    openapi: "3.1.0",
    info: {
        title: "InsureCore Insurance REST API",
        version: "1.0.0",
        description:
            "Source-derived API route inventory for the InsureCore synthetic insurance platform. " +
            "Response schemas and route-level authorization must be verified against implementation."
    },
    servers: [
        {
            url: "http://127.0.0.1:14090/api/v1",
            description: "Local Docker deployment. Verify individual paths and mount prefixes."
        },
        {
            url: "http://127.0.0.1:4000/api/v1",
            description: "Local backend development server."
        }
    ],
    tags: [...new Set(uniqueExpress.map(r => r.tag))].map(name => ({
        name,
        description: `${name} API operations`
    })),
    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description: "Use an access token obtained through the authentication API."
            }
        },
        schemas: {
            ApiError: {
                type: "object",
                properties: {
                    success: { type: "boolean", const: false },
                    error: { type: "object" },
                    requestId: { type: "string" }
                }
            },
            Pagination: {
                type: "object",
                properties: {
                    page: { type: "integer", minimum: 1 },
                    limit: { type: "integer", minimum: 1 }
                }
            }
        }
    },
    paths: expressPaths
};

fs.writeFileSync(
    path.join(output, "express-openapi.json"),
    JSON.stringify(expressSpec, null, 2)
);

const expressInventory = uniqueExpress.map((r, index) => ({
    id: index + 1,
    method: r.method.toUpperCase(),
    path: r.path,
    openapiPath: r.openapiPath,
    source: r.source,
    tag: r.tag,
    mountResolved: r.mountResolved
}));

fs.writeFileSync(
    path.join(output, "express-endpoint-inventory.json"),
    JSON.stringify(expressInventory, null, 2)
);

const expressMarkdown = [
    "# InsureCore Express API Inventory",
    "",
    `Generated: ${new Date().toISOString()}`,
    "",
    `Total discovered route declarations: ${expressInventory.length}`,
    "",
    "| # | Method | Path | Source | Mount resolved |",
    "|---:|---|---|---|---|",
    ...expressInventory.map(r =>
        `| ${r.id} | ${r.method} | \`${r.path}\` | \`${r.source}\` | ${r.mountResolved ? "Yes" : "Needs review"} |`
    ),
    "",
    "## Verification notes",
    "",
    "- Inventory is generated from route declarations.",
    "- Mount prefixes are resolved from discovered imports and router.use calls.",
    "- Entries marked Needs review must be checked against app mounting.",
    "- This inventory does not prove route runtime availability.",
    "- It does not infer authentication or role restrictions from route declarations."
].join("\n");

fs.writeFileSync(
    path.join(output, "EXPRESS-ENDPOINT-INVENTORY.md"),
    expressMarkdown
);

const premiumEndpoints = [
    ["GET", "/health", "Health"],
    ["POST", "/api/v1/premium/quote", "Premium quote"],
    ["POST", "/api/v1/eligibility/policy", "Policy eligibility"],
    ["POST", "/api/v1/eligibility/claim", "Claim eligibility"]
];

const analyticsEndpoints = [
    ["GET", "/health", "Health"],
    ["POST", "/api/v1/analytics/claims/summary", "Claims summary"],
    ["POST", "/api/v1/analytics/claims/status-breakdown", "Status breakdown"],
    ["POST", "/api/v1/analytics/claims/monthly-trend", "Monthly trend"],
    ["POST", "/api/v1/analytics/claims/severity-breakdown", "Severity breakdown"],
    ["POST", "/api/v1/analytics/claims/product-summary", "Product summary"]
];

function serviceSpec(title, description, endpoints) {
    const paths = {};

    for (const [method, route, summary] of endpoints) {
        paths[route] ??= {};

        paths[route][method.toLowerCase()] = {
            operationId: `${method.toLowerCase()}_${route.replace(/[^A-Za-z0-9]+/g, "_")}`,
            summary,
            description: "Documented from the previously verified service contract; confirm against current source before external publication.",
            responses: {
                "200": { description: "Successful response" },
                "401": { description: "Missing or invalid API key, where protected" },
                "422": { description: "Request validation error" },
                "500": { description: "Unexpected service error" }
            }
        };

        if (route !== "/health") {
            paths[route][method.toLowerCase()].security = [
                { serviceApiKey: [] }
            ];
        }
    }

    return {
        openapi: "3.1.0",
        info: {
            title,
            version: "1.0.0",
            description
        },
        servers: [
            { url: "http://127.0.0.1:8000", description: "Container/internal service URL; host port depends on deployment." }
        ],
        components: {
            securitySchemes: {
                serviceApiKey: {
                    type: "apiKey",
                    in: "header",
                    name: "X-API-Key"
                }
            }
        },
        paths
    };
}

fs.writeFileSync(
    path.join(output, "premium-engine-openapi.json"),
    JSON.stringify(serviceSpec(
        "InsureCore Premium Engine API",
        "Synthetic premium calculation and eligibility service.",
        premiumEndpoints
    ), null, 2)
);

fs.writeFileSync(
    path.join(output, "claims-analytics-openapi.json"),
    JSON.stringify(serviceSpec(
        "InsureCore Claims Analytics API",
        "Synthetic claims analytics service.",
        analyticsEndpoints
    ), null, 2)
);

const postmanItems = [];

function addPostman(name, method, url, headers = []) {
    postmanItems.push({
        name,
        request: {
            method,
            header: headers,
            url: {
                raw: url,
                host: ["{{baseUrl}}"],
                path: url.replace("{{baseUrl}}/", "").split("/")
            }
        }
    });
}

for (const route of uniqueExpress) {
    addPostman(
        `${route.method.toUpperCase()} ${route.path}`,
        route.method.toUpperCase(),
        `{{baseUrl}}${route.path}`,
        route.method === "post" || route.method === "put" || route.method === "patch"
            ? [{ key: "Content-Type", value: "application/json" }]
            : []
    );
}

for (const [method, route, name] of premiumEndpoints) {
    addPostman(
        `Premium Engine - ${name}`,
        method,
        `{{premiumBaseUrl}}${route}`,
        route === "/health" ? [] : [
            { key: "X-API-Key", value: "{{premiumApiKey}}" },
            { key: "Content-Type", value: "application/json" }
        ]
    );
}

for (const [method, route, name] of analyticsEndpoints) {
    addPostman(
        `Claims Analytics - ${name}`,
        method,
        `{{analyticsBaseUrl}}${route}`,
        route === "/health" ? [] : [
            { key: "X-API-Key", value: "{{analyticsApiKey}}" },
            { key: "Content-Type", value: "application/json" }
        ]
    );
}

const postman = {
    info: {
        name: "InsureCore Insurance API",
        description: "Source-derived Express routes and documented Python service endpoints. Supply local credentials through Postman variables.",
        schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
    },
    variable: [
        { key: "baseUrl", value: "http://127.0.0.1:14090" },
        { key: "premiumBaseUrl", value: "http://127.0.0.1:8001" },
        { key: "analyticsBaseUrl", value: "http://127.0.0.1:8002" },
        { key: "accessToken", value: "" },
        { key: "premiumApiKey", value: "" },
        { key: "analyticsApiKey", value: "" }
    ],
    item: postmanItems
};

fs.writeFileSync(
    path.join(output, "insurecore-postman-collection.json"),
    JSON.stringify(postman, null, 2)
);

const domainMatrix = `# InsureCore API Domain and Authorization Matrix

## Roles

- policyholder
- agent
- underwriter
- claims_officer
- finance_officer
- admin

## Known authorization boundaries

| Domain | Known restriction |
|---|---|
| Authentication | Registration creates policyholder accounts; admin provisioning is privileged |
| Premium quote | policyholder, agent, underwriter, admin |
| Policy eligibility | underwriter, admin |
| Claim eligibility | claims_officer, underwriter, admin |
| Claim intake | policyholder ownership and customer linkage required |
| Claim transitions | claims_officer |
| Settlement | finance_officer |
| Integrations | Role restrictions are enforced by integration routes |
| Analytics | Service API key required at Python service boundary |

## Important limitations

This is a domain-level matrix based on the implemented project contract.
It is not a claim that every endpoint has been individually verified.
For exact endpoint permissions, inspect the route middleware and authorization
checks in the corresponding source file.

Administrators do not automatically receive claim workflow mutation rights
where the workflow implementation explicitly restricts the role.

## Authentication

- Access token: JWT bearer token.
- Refresh token: opaque token stored as a hash in the database.
- Refresh rotation and replay-family revocation are implemented.
- Logout revokes the session.
- Password hashing uses bcrypt.
- Authentication and authorization are separate controls.

## Service credentials

Python service-to-service endpoints use X-API-Key.
Never place service keys in frontend code, Postman shared environments,
public repositories, or committed documentation.
`;

fs.writeFileSync(
    path.join(output, "AUTHENTICATION-AND-RBAC.md"),
    domainMatrix
);

const errors = `# API Error Handling

## General principles

- Clients must inspect HTTP status codes.
- Error bodies must not expose stack traces or secret values.
- Request IDs should be retained for support and diagnostics.
- Validation errors should be corrected before retrying.
- Idempotency conflicts require reconciliation rather than blind retries.

## Common HTTP statuses

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid request |
| 401 | Authentication required or invalid credentials |
| 403 | Authenticated but not authorized |
| 404 | Resource not found |
| 409 | Conflict or idempotency conflict |
| 422 | Schema or business-rule validation error |
| 429 | Rate limit exceeded |
| 500 | Unexpected server failure |

## Request identifiers

Where returned by the backend, retain the request ID when reporting failures.

## Idempotency

For supported mutation operations, send the Idempotency-Key header.
Reusing the same key with different request data must be treated as a conflict.

## Security

Never include passwords, bearer tokens, refresh tokens, API keys, or
webhook secrets in diagnostic messages.
`;

fs.writeFileSync(
    path.join(output, "ERROR-HANDLING.md"),
    errors
);

const readme = `# InsureCore API Documentation

Generated: ${new Date().toISOString()}

## Files

- express-openapi.json
- premium-engine-openapi.json
- claims-analytics-openapi.json
- express-endpoint-inventory.json
- EXPRESS-ENDPOINT-INVENTORY.md
- insurecore-postman-collection.json
- AUTHENTICATION-AND-RBAC.md
- ERROR-HANDLING.md

## Important

The Express inventory is extracted from source route declarations.
Mount resolution is recorded per route.

Generic response descriptions are placeholders, not verified response schemas.
Python service contracts are based on the previously implemented service
interfaces and must be checked against current source.

Do not publish secrets or real customer data in API examples.
`;

fs.writeFileSync(path.join(output, "README.md"), readme);

const summary = {
    generatedAt: new Date().toISOString(),
    expressRouteDeclarations: uniqueExpress.length,
    expressPaths: Object.keys(expressPaths).length,
    resolvedMounts: expressInventory.filter(r => r.mountResolved).length,
    unresolvedMounts: expressInventory.filter(r => !r.mountResolved).length,
    premiumEndpoints: premiumEndpoints.length,
    analyticsEndpoints: analyticsEndpoints.length,
    postmanRequests: postmanItems.length,
    openapiVersion: "3.1.0"
};

fs.writeFileSync(
    path.join(output, "generation-summary.json"),
    JSON.stringify(summary, null, 2)
);

console.log(JSON.stringify(summary, null, 2));
