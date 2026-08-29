import { z } from "zod";

export const createQuizSchema = z.object({
  lessonId: z.string().uuid(),
  title: z.string().min(3, "Quiz title must be at least 3 characters"),
  description: z.string().max(2000).optional(),
  passingScore: z.number().int().min(0).max(100).default(70),
  timeLimit: z.number().int().min(1).max(240).optional().nullable(),
  questions: z
    .array(
      z.object({
        text: z.string().min(3, "Question must be at least 3 characters"),
        explanation: z.string().max(1000).optional(),
        answers: z
          .array(
            z.object({
              text: z.string().min(1, "Answer text is required"),
              isCorrect: z.boolean(),
            })
          )
          .min(2, "Each question needs at least 2 answers")
          .max(6, "Maximum 6 answers per question"),
      })
    )
    .min(1, "Quiz needs at least one question"),
});

export const updateQuizSchema = z.object({
  quizId: z.string().uuid(),
  title: z.string().min(3).optional(),
  description: z.string().max(2000).optional(),
  passingScore: z.number().int().min(0).max(100).optional(),
  timeLimit: z.number().int().min(1).max(240).optional().nullable(),
});

export const submitQuizSchema = z.object({
  attemptId: z.string().uuid(),
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        optionId: z.string().uuid(),
      })
    )
    .max(100),
});

export type CreateQuizInput = z.infer<typeof createQuizSchema>;
export type SubmitQuizInput = z.infer<typeof submitQuizSchema>;