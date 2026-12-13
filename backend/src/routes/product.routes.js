import { Router } from "express";
import { products } from "../data/demo-data.js";

const router = Router();

router.get("/", (req, res) => {
  const activeProducts = products.filter((product) => product.active);

  res.status(200).json({
    success: true,
    data: activeProducts,
    meta: {
      total: activeProducts.length,
      source: "synthetic_demo_fixtures"
    },
    requestId: req.requestId
  });
});

router.get("/:code", (req, res) => {
  const product = products.find(
    (item) => item.code === req.params.code && item.active
  );

  if (!product) {
    return res.status(404).json({
      success: false,
      error: {
        code: "PRODUCT_NOT_FOUND",
        message: "Insurance product was not found."
      },
      requestId: req.requestId
    });
  }

  return res.status(200).json({
    success: true,
    data: product,
    requestId: req.requestId
  });
});

export default router;