import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { validate } from "../middleware/validate.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

import {
  registerSchema,
  loginSchema,
  refreshSchema,
  provisionSchema
} from "../schemas/auth.schema.js";

import {
  registerUser,
  loginUser,
  refreshSession,
  logoutSession,
  provisionUser,
  getCurrentUser
} from "../services/auth.service.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "AUTH_RATE_LIMIT",
      message: "Too many authentication requests. Try again later."
    }
  }
});

router.use(authLimiter);

router.post(
  "/register",
  validate(registerSchema),
  async (req, res, next) => {
    try {
      const result = await registerUser(req.validated.body, req);

      res.status(201).json({
        success: true,
        data: result,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/login",
  validate(loginSchema),
  async (req, res, next) => {
    try {
      const result = await loginUser(req.validated.body, req);

      res.status(200).json({
        success: true,
        data: result,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/refresh",
  validate(refreshSchema),
  async (req, res, next) => {
    try {
      const result = await refreshSession(
        req.validated.body.refreshToken,
        req
      );

      res.status(200).json({
        success: true,
        data: result,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/logout",
  authenticate,
  async (req, res, next) => {
    try {
      await logoutSession(req.auth, req);

      res.status(200).json({
        success: true,
        data: { message: "Session family revoked successfully." },
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/me",
  authenticate,
  async (req, res, next) => {
    try {
      const user = await getCurrentUser(
        req.auth.userId,
        req.auth.tenantId
      );

      res.status(200).json({
        success: true,
        data: user,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/users",
  authenticate,
  authorize("admin"),
  validate(provisionSchema),
  async (req, res, next) => {
    try {
      if (req.validated.body.tenantCode !== req.auth.tenantId) {
        const { pool } = await import("../db/pool.js");

        const tenant = await pool.query(
          "SELECT tenant_code FROM tenants WHERE id = $1",
          [req.auth.tenantId]
        );

        if (
          tenant.rowCount !== 1 ||
          tenant.rows[0].tenant_code !== req.validated.body.tenantCode
        ) {
          const { AppError } = await import("../middleware/error-handler.js");

          throw new AppError(
            403,
            "CROSS_TENANT_PROVISIONING_DENIED",
            "An administrator cannot provision users for another tenant."
          );
        }
      }

      const user = await provisionUser(
        req.validated.body,
        req,
        req.auth
      );

      res.status(201).json({
        success: true,
        data: user,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;