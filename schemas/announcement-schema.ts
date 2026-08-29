import { z } from "zod";

export const announcementSchema = z.object({
  courseId: z.string().uuid(),
  title: z.string().min(3, "Title must be at least 3 characters"),
  content: z.string().min(10, "Announcement must be at least 10 characters").max(10000),
});