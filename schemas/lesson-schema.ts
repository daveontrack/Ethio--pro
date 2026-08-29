import { z } from "zod";

export const createLessonSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  sectionId: z.string().uuid("Invalid section"),
  content: z.string().optional(),
  videoUrl: z.string().url().optional().or(z.literal("")),
  duration: z.number().min(0).default(0),
  order: z.number().min(0),
  published: z.boolean().default(false),
});

export const updateLessonSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(2).optional(),
  content: z.string().optional(),
  videoUrl: z.string().optional(),
  duration: z.number().min(0).optional(),
  order: z.number().min(0).optional(),
  published: z.boolean().optional(),
});

export const reorderLessonsSchema = z.object({
  lessons: z.array(
    z.object({
      id: z.string().uuid(),
      order: z.number().min(0),
    })
  ),
});

export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;
export type ReorderLessonsInput = z.infer<typeof reorderLessonsSchema>;
