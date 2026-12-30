import { z } from 'zod';
export const visaBookingSchema = z.object({
  variantId: z.string().uuid(),
  count: z.number().int().min(1).max(20),
  customerName: z.string().min(2).max(120),
  phone: z.string().min(8).max(20),
  email: z.string().email().optional().or(z.literal('')),
  message: z.string().max(1000).optional(),
  idempotencyKey: z.string().uuid().optional(),
});
export type VisaBookingDto = z.infer<typeof visaBookingSchema>;
