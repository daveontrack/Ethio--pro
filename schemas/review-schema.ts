import { z } from "zod";

export const reviewSchema = z.object({
  courseId: z.string().uuid(),
  rating: z.number().int().min(1, "Rating must be at least 1").max(5, "Rating must be at most 5"),
  comment: z.string().max(2000).optional(),
});