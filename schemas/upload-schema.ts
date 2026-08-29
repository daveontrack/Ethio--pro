import { z } from "zod";

export const uploadRequestSchema = z.object({
  filename: z.string().min(1),
  contentType: z.string().min(1),
  size: z.number().min(1),
  fileType: z.enum(["THUMBNAIL", "VIDEO", "ATTACHMENT", "STUDENT_UPLOAD"]),
  courseId: z.string().uuid().optional(),
  lessonId: z.string().uuid().optional(),
});

export type UploadRequestInput = z.infer<typeof uploadRequestSchema>;
