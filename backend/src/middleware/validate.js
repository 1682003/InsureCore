import { AppError } from "./error-handler.js";

export function validate(schema) {
  return function validationMiddleware(req, res, next) {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params
    });

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message
      }));

      return next(
        new AppError(
          400,
          "VALIDATION_ERROR",
          "Request validation failed.",
          details
        )
      );
    }

    req.validated = result.data;
    next();
  };
}