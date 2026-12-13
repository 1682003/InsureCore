import { randomUUID } from "node:crypto";

const REQUEST_ID_PATTERN = /^[a-zA-Z0-9._-]{1,100}$/;

export function requestIdMiddleware(req, res, next) {
  const suppliedId = req.get("x-request-id");

  const requestId =
    suppliedId && REQUEST_ID_PATTERN.test(suppliedId)
      ? suppliedId
      : randomUUID();

  req.requestId = requestId;
  res.setHeader("X-Request-ID", requestId);

  next();
}