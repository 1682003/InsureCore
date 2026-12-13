import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { createQuoteSchema } from "../schemas/quote.schema.js";
import { createQuoteRequest } from "../services/quote.service.js";

const router = Router();

router.post("/", validate(createQuoteSchema), (req, res) => {
  const result = createQuoteRequest(req.validated.body);

  res.status(202).json({
    success: true,
    data: result,
    requestId: req.requestId
  });
});

export default router;