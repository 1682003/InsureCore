import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { policies } from "../data/demo-data.js";
import { parsePagination, paginate } from "../services/pagination.js";

const router = Router();

// Demo fixture endpoints are authenticated.
// They are not yet tenant-filtered database-backed policy records.
router.use(authenticate);

router.get("/", (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const result = paginate(policies, page, limit);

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

router.get("/:policyNumber", (req, res) => {
  const policy = policies.find(
    (item) => item.policyNumber === req.params.policyNumber
  );

  if (!policy) {
    return res.status(404).json({
      success: false,
      error: {
        code: "POLICY_NOT_FOUND",
        message: "Policy was not found."
      },
      requestId: req.requestId
    });
  }

  return res.status(200).json({
    success: true,
    data: policy,
    requestId: req.requestId
  });
});

export default router;