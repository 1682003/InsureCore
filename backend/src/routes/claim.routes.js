import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { claims } from "../data/demo-data.js";
import { parsePagination, paginate } from "../services/pagination.js";

const router = Router();

// Demo fixture endpoints are authenticated.
// They are not yet tenant-filtered database-backed claim records.
router.use(authenticate);

router.get("/", (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const result = paginate(claims, page, limit);

  res.status(200).json({
    success: true,
    ...result,
    meta: {
      source: "synthetic_demo_fixtures",
      tenantScope: "single_demo_fixture_dataset"
    },
    requestId: req.requestId
  });
});

router.get("/:claimNumber", (req, res) => {
  const claim = claims.find(
    (item) => item.claimNumber === req.params.claimNumber
  );

  if (!claim) {
    return res.status(404).json({
      success: false,
      error: {
        code: "CLAIM_NOT_FOUND",
        message: "Claim was not found."
      },
      requestId: req.requestId
    });
  }

  return res.status(200).json({
    success: true,
    data: claim,
    requestId: req.requestId
  });
});

export default router;