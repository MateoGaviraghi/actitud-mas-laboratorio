import { z } from 'zod';

export const labConfigUpdateSchema = z.object({
  legalName: z.string().trim().min(2).max(200),
  cuit: z
    .string()
    .trim()
    .regex(/^\d{2}-?\d{8}-?\d$/, 'CUIT inválido (formato XX-XXXXXXXX-X)'),
  streetAddress: z.string().trim().min(2).max(200),
  city: z.string().trim().min(1).max(100),
  province: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  email: z.string().trim().email().max(120).optional().or(z.literal('')),
  signingProfessionalName: z.string().trim().min(2).max(200),
  signingProfessionalMp: z.string().trim().min(1).max(50),
});

export type LabConfigUpdateInput = z.infer<typeof labConfigUpdateSchema>;
