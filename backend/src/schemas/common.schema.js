import { z } from "zod";

export const listQuerySchema = z.object({
  body: z.any().optional(),
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    status: z.string().optional()
  }),
  params: z.object({})
});