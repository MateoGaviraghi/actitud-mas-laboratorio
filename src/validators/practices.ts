import { z } from 'zod';

export const practiceSearchSchema = z.object({
  query: z.string().trim().max(100).optional(),
  limit: z.number().int().min(1).max(500).default(200),
  section: z.string().trim().max(100).optional(),
});

export type PracticeSearchInput = z.infer<typeof practiceSearchSchema>;
