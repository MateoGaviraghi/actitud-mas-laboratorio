import { z } from 'zod';

export const practiceSearchSchema = z.object({
  query: z.string().trim().min(1).max(100),
  limit: z.number().int().min(1).max(50).default(20),
  section: z.string().trim().max(100).optional(),
});

export type PracticeSearchInput = z.infer<typeof practiceSearchSchema>;
