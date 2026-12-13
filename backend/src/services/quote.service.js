import { randomUUID } from "node:crypto";
import { products } from "../data/demo-data.js";
import { AppError } from "../middleware/error-handler.js";

export function createQuoteRequest(input) {
  const product = products.find(
    (item) => item.code === input.productCode && item.active
  );

  if (!product) {
    throw new AppError(
      404,
      "PRODUCT_NOT_AVAILABLE",
      "The selected insurance product is not available."
    );
  }

  return {
    quoteRequestId: randomUUID(),
    customerName: input.customerName,
    email: input.email,
    productCode: product.code,
    productName: product.name,
    requestedCoverageAmount: input.coverageAmount,
    currency: "INR",
    status: "received",
    premiumStatus: "not_calculated",
    persistence: "not_persisted",
    message:
      "Quote request validated. Premium calculation and permanent storage are not implemented in this assessment."
  };
}