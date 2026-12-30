import { z } from 'zod';

export const tourQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  destination: z.string().optional(),
  category: z.string().optional(),
  search: z.string().optional(),
  minPrice: z.coerce.number().positive().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  startDateFrom: z.coerce.date().optional(),
  startDateTo: z.coerce.date().optional(),
  passengers: z.coerce.number().int().min(1).max(20).optional(),
});

export type TourQueryDto = z.infer<typeof tourQuerySchema>;
