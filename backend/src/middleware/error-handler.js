export class AppError extends Error {
  constructor(statusCode, code, message, details = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}

export function notFoundHandler(req, res, next) {
  next(
    new AppError(
      404,
      "ROUTE_NOT_FOUND",
      `Route ${req.method} ${req.originalUrl} was not found.`
    )
  );
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode =
    Number.isInteger(error.statusCode) &&
    error.statusCode >= 400 &&
    error.statusCode <= 599
      ? error.statusCode
      : 500;

  const isProduction = process.env.NODE_ENV === "production";

  const response = {
    success: false,
    error: {
      code: error.code ?? "INTERNAL_SERVER_ERROR",
      message:
        statusCode >= 500 && isProduction
          ? "An unexpected server error occurred."
          : error.message ?? "An unexpected server error occurred."
    },
    requestId: req.requestId
  };

  if (error.details !== undefined && statusCode < 500) {
    response.error.details = error.details;
  }

  if (statusCode >= 500) {
    console.error({
      level: "error",
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      error: error.message,
      stack: error.stack
    });
  }

  return res.status(statusCode).json(response);
}