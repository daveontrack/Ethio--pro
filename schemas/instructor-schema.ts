import { z } from "zod";

export const instructorProfileSchema = z.object({
  title: z.string().max(100).optional().or(z.literal("")),
  headline: z.string().max(200).optional().or(z.literal("")),
  bio: z.string().max(3000).optional().or(z.literal("")),
  experienceYears: z.number().int().min(0).max(80).optional(),
  website: z.string().url().optional().or(z.literal("")),
});