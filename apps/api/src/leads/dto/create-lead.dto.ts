import { z } from 'zod';

export const LEAD_TYPES = ['FLIGHT_QUERY', 'HOTEL_QUERY', 'TOUR_CUSTOM', 'PRICE_ALERT', 'CONSULT'] as const;

export const createLeadSchema = z
  .object({
    leadType: z.enum(LEAD_TYPES),
    customerName: z.string().trim().min(2).max(80).optional(),
    phone: z.string().regex(/^09\d{9}$/, 'شماره موبایل معتبر نیست').optional(),
    email: z.string().email('ایمیل معتبر نیست').optional(),
    relatedTourId: z.string().uuid().optional(),
    relatedHotelId: z.string().uuid().optional(),
    relatedHotelSlug: z.string().max(120).optional(),
    preferredDate: z.coerce.date().optional(),
    passengerCount: z.coerce.number().int().min(1).max(30).optional(),
    message: z.string().max(1500).optional(),
    payload: z.record(z.string(), z.any()).optional(),
    source: z.string().max(50).optional(),
    website: z.string().optional(), // honeypot — باید خالی بماند
  })
  .superRefine((d, ctx) => {
    const needsPhone = d.leadType === 'FLIGHT_QUERY' || d.leadType === 'HOTEL_QUERY' || d.leadType === 'TOUR_CUSTOM';
    if (needsPhone && !d.phone) {
      ctx.addIssue({ code: 'custom', path: ['phone'], message: 'برای این درخواست شماره موبایل الزامی است' });
    }
    if (!needsPhone && !d.phone && !d.email) {
      ctx.addIssue({ code: 'custom', path: ['phone'], message: 'موبایل یا ایمیل الزامی است' });
    }
  });

export type CreateLeadDto = z.infer<typeof createLeadSchema>;
