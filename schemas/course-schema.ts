import { z } from "zod";

export const createCourseSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  shortDescription: z.string().max(200).optional(),
  categoryId: z.string().uuid("Invalid category"),
  price: z.number().min(0, "Price must be at least 0"),
  originalPrice: z.number().min(0).optional().nullable(),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
  whatYouWillLearn: z.array(z.string().max(500)).max(20).optional(),
  requirements: z.array(z.string().max(500)).max(20).optional(),
  published: z.boolean().optional(),
});

export const updateCourseSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(3).optional(),
  description: z.string().min(10).optional(),
  shortDescription: z.string().max(200).optional(),
  categoryId: z.string().uuid().optional(),
  price: z.number().min(0).optional(),
  originalPrice: z.number().min(0).optional().nullable(),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
  whatYouWillLearn: z.array(z.string().max(500)).max(20).optional(),
  requirements: z.array(z.string().max(500)).max(20).optional(),
  published: z.boolean().optional(),
  thumbnail: z.string().optional(),
  featured: z.boolean().optional(),
});

export const courseFilterSchema = z.object({
  search: z.string().optional(),
  categoryId: z.string().uuid().optional(),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
  price: z.enum(["free", "paid"]).optional(),
  sort: z.enum(["newest", "popular", "rating"]).optional(),
  published: z.boolean().optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(50).default(12),
});

export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
export type CourseFilterInput = z.infer<typeof courseFilterSchema>;