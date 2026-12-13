import express from "express";
import helmet from "helmet";
import cors from "cors";

import { env } from "./config/env.js";
import { requestIdMiddleware } from "./middleware/request-id.js";
import {
  errorHandler,
  notFoundHandler
} from "./middleware/error-handler.js";

import apiRoutes from "./routes/index.js";

export const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(cors({
  origin(origin, callback) {
    if (!origin || env.allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Origin is not allowed by CORS."));
  },
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Request-ID", "Idempotency-Key", "X-Webhook-Timestamp", "X-Webhook-Signature"],
  exposedHeaders: ["X-Request-ID"]
}));

app.use(requestIdMiddleware);

app.use(express.json({
  limit: "100kb",
  strict: true
}));

app.use(express.urlencoded({
  extended: false,
  limit: "100kb"
}));

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    service: "InsureCore Backend",
    message: "Insurance API is running.",
    api: "/api/v1",
    health: "/api/v1/health/live",
    requestId: req.requestId
  });
});

app.use("/api/v1", apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);