import { z } from "zod";

export const keywordSchema = z.object({
  keywordMatchScore: z.number().min(0).max(100),
  foundKeywords: z.array(z.string()),
  missingKeywords: z.array(z.string()),
  recommendedKeywords: z.array(
    z.object({
      keyword: z.string(),
      reason: z.string(),
      section: z.string(),
    })
  ),
});

export type KeywordResult = z.infer<typeof keywordSchema>;
