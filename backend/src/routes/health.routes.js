import { Router } from "express";

const router = Router();

router.get("/live", (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: "alive",
      service: "insurecore-backend",
      timestamp: new Date().toISOString()
    },
    requestId: req.requestId
  });
});

router.get("/ready", (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: "ready",
      checks: {
        application: "ok",
        database: "not_configured",
        redis: "not_configured"
      },
      note: "Infrastructure dependency checks will be implemented in later assessments."
    },
    requestId: req.requestId
  });
});

export default router;