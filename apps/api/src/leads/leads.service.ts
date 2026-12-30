import { Injectable, Inject, Logger, BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS } from '../redis/redis.module';
import { NotificationsService } from '../notifications/services/notifications.service';
import { CreateLeadDto } from './dto/create-lead.dto';

const TYPE_LABELS: Record<string, string> = {
  FLIGHT_QUERY: 'استعلام پرواز',
  HOTEL_QUERY: 'استعلام هتل',
  TOUR_CUSTOM: 'تور سفارشی',
  PRICE_ALERT: 'هشدار قیمت',
  CONSULT: 'مشاوره',
};

@Injectable()
export class LeadsService {
  private readonly logger = new Logger(LeadsService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(REDIS) private redis: Redis,
    private notifications: NotificationsService,
  ) {}

  async createPublic(dto: CreateLeadDto) {
    // 1) Honeypot: پاسخ موفقِ خاموش به ربات — چیزی ذخیره نمی‌شود
    if ((dto.website ?? '').trim() !== '') {
      return { success: true, data: { id: null, deduped: true } };
    }

    // 2) Rate limit per identity (محدودیت IP در لایهٔ Next.js می‌ماند)
    const identity = dto.phone || dto.email!;
    const rlKey = `rl:leads:${identity}`;
    const hits = await this.redis.incr(rlKey);
    if (hits === 1) await this.redis.expire(rlKey, 3600);
    if (hits > 5) {
      throw new HttpException('تعداد درخواست‌های شما زیاد است؛ کمی بعد دوباره تلاش کنید.', HttpStatus.TOO_MANY_REQUESTS);
    }

    // resolve hotel slug -> Core uuid (فرانت شناسهٔ وردپرسی دارد، نه uuid)
    if (!dto.relatedHotelId && dto.relatedHotelSlug) {
      const h = await this.prisma.hotel.findUnique({
        where: { slug: dto.relatedHotelSlug },
        select: { id: true },
      });
      if (h) dto.relatedHotelId = h.id;
    }

    // 3) اعتبارسنجی روابط — جلوگیری از خطای FK
    if (dto.relatedTourId) {
      const t = await this.prisma.tour.findUnique({ where: { id: dto.relatedTourId }, select: { id: true } });
      if (!t) throw new BadRequestException('تور مرتبط یافت نشد');
    }
    if (dto.relatedHotelId) {
      const h = await this.prisma.hotel.findUnique({ where: { id: dto.relatedHotelId }, select: { id: true } });
      if (!h) throw new BadRequestException('هتل مرتبط یافت نشد');
    }

    // 4) ضدتکرار: همان درخواست در ۲۴ ساعت گذشته → همان لید قبلی
    const dedupeKey = this.buildDedupeKey(dto);
    const since = new Date(Date.now() - 24 * 3600 * 1000);
    const existing = await this.prisma.lead.findFirst({
      where: {
        leadType: dto.leadType,
        createdAt: { gte: since },
        OR: [...(dto.phone ? [{ phone: dto.phone }] : []), ...(dto.email ? [{ email: dto.email }] : [])],
        notes: { path: ['dedupeKey'], equals: dedupeKey },
      },
      select: { id: true },
    });
    if (existing) return { success: true, data: { id: existing.id, deduped: true } };

    // 5) ثبت لید
    const lead = await this.prisma.lead.create({
      data: {
        leadType: dto.leadType,
        customerName: dto.customerName,
        phone: dto.phone,
        email: dto.email,
        relatedTourId: dto.relatedTourId,
        relatedHotelId: dto.relatedHotelId,
        preferredDate: dto.preferredDate,
        passengerCount: dto.passengerCount,
        message: dto.message,
        source: dto.source || 'WEB',
        status: 'NEW',
        notes: { schemaVersion: 1, dedupeKey, payload: dto.payload ?? {} },
      },
      select: { id: true },
    });

    // 6) نوتیفیکیشن ادمین‌ها — هرگز پاسخ کاربر را بلاک نمی‌کند
    this.notifyAdmins(lead.id, dto).catch((e) => this.logger.warn(`admin notify failed: ${e?.message}`));

    this.logger.log(`New lead ${dto.leadType} (${lead.id})`);
    return { success: true, data: { id: lead.id, deduped: false } };
  }

  private buildDedupeKey(dto: CreateLeadDto): string {
    const stable = (v: any): any =>
      Array.isArray(v) ? v.map(stable)
      : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o: any, k) => ((o[k] = stable(v[k])), o), {})
      : v;
    return [
      dto.leadType,
      dto.relatedTourId ?? '',
      dto.relatedHotelId ?? '',
      dto.preferredDate ? dto.preferredDate.toISOString().slice(0, 10) : '',
      JSON.stringify(stable(dto.payload ?? {})),
    ].join('|');
  }

  private async notifyAdmins(leadId: string, dto: CreateLeadDto) {
    const admins = await this.prisma.user.findMany({
      where: { roles: { some: { role: { name: { contains: 'admin', mode: 'insensitive' } } } } },
      select: { id: true, mobile: true },
      take: 10,
    });
    for (const a of admins) {
      await this.notifications.sendNotification({
        userId: a.id,
        channel: 'INTERNAL',
        recipient: a.mobile || a.id,
        subject: `لید جدید: ${TYPE_LABELS[dto.leadType] ?? dto.leadType}`,
        template: 'NEW_LEAD',
        data: { leadId, leadType: dto.leadType, phone: dto.phone ?? null, payload: dto.payload ?? {} },
      });
    }
  }
}
