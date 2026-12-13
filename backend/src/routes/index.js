import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "./auth.routes.js";
import productRoutes from "./product.routes.js";
import policyRoutes from "./policy.routes.js";
import claimRoutes from "./claim.routes.js";
import claimWorkflowRoutes from "./claim-workflow.routes.js";
import quoteRoutes from "./quote.routes.js";
import premiumRoutes from "./premium.routes.js";
import integrationRoutes from "./integrations.routes.js";

const router = Router();

router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      name: "InsureCore API",
      version: "1.0.0",
      apiVersion: "v1",
      description: "Digital insurance policy and claims management API foundation.",
      documentation: "Assessment 13 will add the complete OpenAPI specification."
    },
    requestId: req.requestId
  });
});

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/products", productRoutes);
router.use("/policies", policyRoutes);
router.use("/claims/workflow", claimWorkflowRoutes);
router.use("/claims", claimRoutes);
router.use("/quotes", quoteRoutes);
router.use("/premium", premiumRoutes);
router.use("/integrations", integrationRoutes);

export default router;
