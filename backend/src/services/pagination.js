import { AppError } from "../middleware/error-handler.js";

export function parsePagination(query) {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);

  if (!Number.isInteger(page) || page < 1) {
    throw new AppError(400, "INVALID_PAGE", "Page must be a positive integer.");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError(
      400,
      "INVALID_LIMIT",
      "Limit must be an integer between 1 and 100."
    );
  }

  return {
    page,
    limit,
    offset: (page - 1) * limit
  };
}

export function paginate(items, page, limit) {
  const total = items.length;
  const totalPages = Math.ceil(total / limit);

  return {
    data: items.slice((page - 1) * limit, page * limit),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1
    }
  };
}