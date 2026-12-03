import { z } from "zod";

export const suggestionSchema = z.object({
  title: z.string(),
  detail: z.string(),
  before: z.string().optional(),
  after: z.string().optional(),
});

export const analysisSchema = z.object({
  scores: z.object({
    overall: z.number().min(0).max(100),
    ats: z.number().min(0).max(100),
    content: z.number().min(0).max(100),
    skills: z.number().min(0).max(100),
    formatting: z.number().min(0).max(100),
    impact: z.number().min(0).max(100),
  }),
  strengths: z.array(z.string()).min(3).max(6),
  problems: z.array(z.string()).min(3).max(6),
  suggestions: z.array(suggestionSchema).min(4).max(8),
  skills: z.array(z.string()),
});

export type AnalysisResult = z.infer<typeof analysisSchema>;
