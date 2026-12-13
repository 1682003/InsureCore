import { AppError } from "./error-handler.js";
import { hasPermission } from "../security/roles.js";

export function authorize(...allowedRoles) {
  return function authorizationMiddleware(req, res, next) {
    if (!req.auth) {
      return next(
        new AppError(
          401,
          "AUTHENTICATION_REQUIRED",
          "Authentication is required."
        )
      );
    }

    if (!allowedRoles.includes(req.auth.role)) {
      return next(
        new AppError(
          403,
          "FORBIDDEN",
          "Your role cannot access this resource."
        )
      );
    }

    next();
  };
}

export function requirePermission(permission) {
  return function permissionMiddleware(req, res, next) {
    if (!req.auth) {
      return next(
        new AppError(
          401,
          "AUTHENTICATION_REQUIRED",
          "Authentication is required."
        )
      );
    }

    if (!hasPermission(req.auth.role, permission)) {
      return next(
        new AppError(
          403,
          "INSUFFICIENT_PERMISSION",
          "You do not have permission to perform this action."
        )
      );
    }

    next();
  };
}

export function requireSelfOrRoles(paramName, ...allowedRoles) {
  return function resourceAuthorizationMiddleware(req, res, next) {
    if (!req.auth) {
      return next(
        new AppError(
          401,
          "AUTHENTICATION_REQUIRED",
          "Authentication is required."
        )
      );
    }

    const resourceUserId = req.params[paramName];

    if (
      resourceUserId !== req.auth.userId &&
      !allowedRoles.includes(req.auth.role)
    ) {
      return next(
        new AppError(
          403,
          "RESOURCE_ACCESS_DENIED",
          "You cannot access another user's resource."
        )
      );
    }

    next();
  };
}