import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  premiumQuoteSchema,
  policyEligibilitySchema,
  claimEligibilitySchema
} from "../schemas/premium.schema.js";
import { callPremiumEngine } from "../services/premium-engine.client.js";

const router = Router();

router.use(authenticate);

router.post(
  "/quote",
  authorize("policyholder", "agent", "underwriter", "admin"),
  validate(premiumQuoteSchema),
  async (req, res, next) => {
    try {
      const data = await callPremiumEngine(
        "/api/v1/premium/quote",
        req.validated.body,
        req.requestId
      );

      return res.status(200).json({
        success: true,
        data,
        meta: {
          source: "premium_engine",
          synthetic_calculation: true,
          decision_status: "illustrative_quote_only"
        },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

router.post(
  "/eligibility/policy",
  authorize("underwriter", "admin"),
  validate(policyEligibilitySchema),
  async (req, res, next) => {
    try {
      const data = await callPremiumEngine(
        "/api/v1/eligibility/policy",
        req.validated.body,
        req.requestId
      );

      return res.status(200).json({
        success: true,
        data,
        meta: {
          source: "premium_engine",
          decision_status: "preliminary_eligibility_check"
        },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

router.post(
  "/eligibility/claim",
  authorize("claims_officer", "underwriter", "admin"),
  validate(claimEligibilitySchema),
  async (req, res, next) => {
    try {
      const data = await callPremiumEngine(
        "/api/v1/eligibility/claim",
        req.validated.body,
        req.requestId
      );

      return res.status(200).json({
        success: true,
        data,
        meta: {
          source: "premium_engine",
          decision_status: "preliminary_claim_screening_only"
        },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;