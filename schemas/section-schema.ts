import { z } from "zod";

export const createSectionSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  courseId: z.string().uuid("Invalid course"),
  order: z.number().min(0),
});

export const updateSectionSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(2).optional(),
  order: z.number().min(0).optional(),
});

export const reorderSectionsSchema = z.object({
  sections: z.array(
    z.object({
      id: z.string().uuid(),
      order: z.number().min(0),
    })
  ),
});

export type CreateSectionInput = z.infer<typeof createSectionSchema>;
export type UpdateSectionInput = z.infer<typeof updateSectionSchema>;
export type ReorderSectionsInput = z.infer<typeof reorderSectionsSchema>;
