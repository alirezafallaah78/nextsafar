import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { QueueService } from '../../queue/queue.service';
import { PaymentsService } from '../../payments/services/payments.service';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { randomBytes } from 'crypto';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private queue: QueueService,
    private payments: PaymentsService,
    private notifications: NotificationsService,
  ) {}

  async getDashboardStats() {
    const [
      totalUsers,
      totalOrders,
      totalRevenue,
      pendingOrders,
      activeVisaCases,
      totalHotels,
      totalTours,
      tourBookings,
      visaBookings,
      recentOrders,
      recentLeads,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.order.count(),
      this.prisma.order.aggregate({
        where: { status: 'PAID' },
        _sum: { finalAmount: true },
      }),
      this.prisma.order.count({ where: { status: 'PENDING_PAYMENT' } }),
      this.prisma.visaCase.count({
        where: {
          status: {
            notIn: ['COMPLETED', 'CANCELLED', 'REJECTED'],
          },
        },
      }),
      // «تمام هتل‌ها» — همه هتل‌ها، نه فقط منتشرشده‌ها
      this.prisma.hotel.count(),
      // «تورهای فعال» — منتشرشده + در حال فروش (مطابق تعریف پنل)
      this.prisma.tour.count({ where: { status: { in: ['PUBLISHED', 'SELLING'] } } }),
      // «رزروهای تور» — سفارش‌هایی که آیتم تور دارند
      this.prisma.order.count({ where: { items: { some: { itemType: 'TOUR' } } } }),
      // «رزروهای ویزا» — سفارش‌هایی که آیتم ویزا دارند
      this.prisma.order.count({ where: { items: { some: { itemType: 'VISA' } } } }),
      this.prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { user: true },
      }),
      this.prisma.lead.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      success: true,
      data: {
        overview: {
          totalUsers,
          totalOrders,
          totalRevenue: totalRevenue._sum.finalAmount || 0,
          pendingOrders,
          activeVisaCases,
          totalHotels,
          totalTours,
          tourBookings,
          visaBookings,
        },
        recentOrders,
        recentLeads,
        generatedAt: new Date().toISOString(),
      },
    };
  }

  async getAllUsers(page: number = 1, limit: number = 20, search?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { mobile: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          roles: { include: { role: true } },
          _count: {
            select: {
              orders: true,
              visaCases: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      success: true,
      data: users,
      meta: {
        page,
        per_page: limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  async getAllOrders(page: number = 1, limit: number = 20, status?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (status) where.status = status;

    const [orders, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: true,
          items: true,
          payments: true,
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      success: true,
      data: orders,
      meta: {
        page,
        per_page: limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  async getAllLeads(page: number = 1, limit: number = 20, status?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (status) where.status = status;

    const [leads, total] = await this.prisma.$transaction([
      this.prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.lead.count({ where }),
    ]);

    return {
      success: true,
      data: leads,
      meta: {
        page,
        per_page: limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  /* ═══ رادار تقاضا — از لیدهای واقعی (بدون مهاجرت دیتابیس) ═══ */
  async getDemandReport() {
    const leads = await this.prisma.lead.findMany({ orderBy: { createdAt: 'desc' }, take: 2000 });
    const byType: Record<string, number> = {};
    const byStatus: Record<string, number> = {};
    const flightRoutes: Record<string, number> = {};
    const hotelTargets: Record<string, number> = {};
    let converted = 0;
    for (const l of leads) {
      byType[l.leadType] = (byType[l.leadType] || 0) + 1;
      byStatus[l.status] = (byStatus[l.status] || 0) + 1;
      if (l.status === 'CONVERTED') converted++;
      const n: any = l.notes && typeof l.notes === 'object' && !Array.isArray(l.notes) ? l.notes : {};
      const p = n.payload || {};
      if (l.leadType === 'FLIGHT_QUERY') {
        const k = `${p.origin || p.originCode || '؟'} ← ${p.destination || p.destCode || '؟'}`;
        flightRoutes[k] = (flightRoutes[k] || 0) + 1;
      } else if (l.leadType === 'HOTEL_QUERY') {
        const k = p.hotelName || p.city || '؟';
        hotelTargets[k] = (hotelTargets[k] || 0) + 1;
      }
    }
    const top = (m: Record<string, number>) =>
      Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name, count]) => ({ name, count }));
    return {
      success: true,
      data: {
        total: leads.length,
        converted,
        conversionRate: leads.length ? Math.round((converted / leads.length) * 100) : 0,
        byType: top(byType),
        byStatus: top(byStatus),
        flightRoutes: top(flightRoutes),
        hotelTargets: top(hotelTargets),
      },
    };
  }

  async getAllVisaCases(page: number = 1, limit: number = 20, status?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (status) where.status = status;

    const [cases, total] = await this.prisma.$transaction([
      this.prisma.visaCase.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: true,
          country: true,
          _count: {
            select: {
              documents: true,
              appointments: true,
            },
          },
        },
      }),
      this.prisma.visaCase.count({ where }),
    ]);

    return {
      success: true,
      data: cases,
      meta: {
        page,
        per_page: limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  private readonly LEAD_STATUSES = ['NEW', 'CONTACTED', 'CONVERTED', 'CLOSED'];

  async getLead(id: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: { tour: { select: { id: true, title: true, slug: true } } },
    });
    if (!lead) throw new NotFoundException('Lead not found');
    return { success: true, data: lead };
  }

  async createOrderAdmin(body: any) {
    let userId = body?.userId;
    const mobile = String(body?.customer?.mobile || body?.mobile || '').trim();
    if (!userId) {
      if (!mobile) throw new BadRequestException('mobile یا userId الزامی است');
      const u = await this.prisma.user.findFirst({ where: { mobile } });
      if (!u) throw new BadRequestException('کاربری با این موبایل ثبت نشده است؛ ابتدا کاربر را بسازید');
      userId = u.id;
    }
    const items = Array.isArray(body?.items) && body.items.length ? body.items : [{
      itemType: body?.tourId ? 'TOUR' : 'SERVICE',
      itemId: body?.tourId || 'manual',
      itemName: body?.tourTitle || 'سفارش',
      quantity: 1,
      unitPrice: Number(body?.totalAmount) || 0,
    }];
    const totalAmount = items.reduce((s: number, i: any) => s + Number(i.unitPrice || 0) * Number(i.quantity || 1), 0);
    const discountAmount = Number(body?.discount) || 0;
    const finalAmount = Math.max(0, totalAmount - discountAmount);
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const order = await this.prisma.$transaction(async (tx) => tx.order.create({
      data: {
        orderNumber, userId, status: 'PENDING_PAYMENT', totalAmount, discountAmount, finalAmount,
        currency: body?.currency || 'IRR', source: 'ADMIN', notes: body?.notes || null,
        items: { create: items.map((i: any) => ({ itemType: i.itemType || 'SERVICE', itemId: String(i.itemId || 'manual'), itemName: i.itemName || 'سفارش', quantity: Number(i.quantity) || 1, unitPrice: Number(i.unitPrice) || 0, totalPrice: Number(i.unitPrice || 0) * Number(i.quantity || 1) })) },
        passengers: { create: (body?.passengers || []).map((p: any) => ({ firstName: String(p.name || 'مسافر').split(' ')[0] || 'مسافر', lastName: String(p.name || '').split(' ').slice(1).join(' ') || '-' })) },
        statusHistory: { create: { newStatus: 'PENDING_PAYMENT', reason: 'created by admin' } },
      },
      include: { user: true, items: true, passengers: true, payments: true, refunds: true },
    }));
    return { success: true, data: order };
  }

  /* ═══ حلقه پول: لید → سفارش → لینک پرداخت → پیامک ═══ */
  async createLeadPaymentLink(id: string, body: { amountToman?: number; description?: string }) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new NotFoundException('Lead not found');
    const phone = String(lead.phone || '').trim();
    if (!/^09\d{9}$/.test(phone)) throw new BadRequestException('لید شماره موبایل معتبر ندارد');
    const amountToman = Math.round(Number(body?.amountToman));
    if (!Number.isFinite(amountToman) || amountToman <= 0) throw new BadRequestException('مبلغ (تومان) معتبر وارد کنید');
    const amountIRR = amountToman * 10;

    /* کاربر مهمان: یافتن یا ساخت با موبایل — بعداً با OTP می‌تواند وارد شود */
    let user = await this.prisma.user.findUnique({ where: { mobile: phone } });
    if (!user) {
      const parts = String(lead.customerName || '').trim().split(/\s+/).filter(Boolean);
      user = await this.prisma.user.create({
        data: {
          mobile: phone,
          firstName: parts[0] || null,
          lastName: parts.slice(1).join(' ') || null,
          passwordHash: randomBytes(24).toString('hex'),
        },
      });
    }

    const notes: any = lead.notes && typeof lead.notes === 'object' && !Array.isArray(lead.notes) ? lead.notes : {};
    const prev = notes.payment;

    /* همان مبلغ و سفارش هنوز قابل پرداخت → همان لینک قبلی */
    if (prev?.orderId && prev?.amountIRR === amountIRR && prev?.gatewayUrl) {
      const o = await this.prisma.order.findUnique({ where: { id: prev.orderId } });
      if (o?.status === 'PAID') throw new BadRequestException('این لید قبلاً پرداخت شده است');
      if (o && (o.status === 'PENDING_PAYMENT' || o.status === 'DRAFT')) {
        return { success: true, data: { ...prev, reused: true } };
      }
    }

    /* مبلغ عوض شده یا سفارش قبلی ناموفق → سفارش قبلی را لغو کن */
    if (prev?.orderId) {
      const o = await this.prisma.order.findUnique({ where: { id: prev.orderId } });
      if (o && o.status !== 'PAID' && o.status !== 'CANCELLED') {
        await this.prisma.payment.updateMany({
          where: { orderId: o.id, status: { in: ['INITIATED', 'PENDING_GATEWAY'] } },
          data: { status: 'CANCELLED', gatewayMessage: 'superseded by new payment link' },
        });
        await this.prisma.order.update({ where: { id: o.id }, data: { status: 'CANCELLED' } });
        await this.prisma.orderStatusHistory.create({ data: { orderId: o.id, oldStatus: o.status, newStatus: 'CANCELLED', reason: 'superseded by new payment link' } });
      }
    }

    const payload = notes.payload || {};
    const itemType = lead.leadType === 'FLIGHT_QUERY' ? 'FLIGHT' : lead.leadType === 'HOTEL_QUERY' ? 'HOTEL' : 'SERVICE';
    const defaultName =
      lead.leadType === 'FLIGHT_QUERY'
        ? `بلیط پرواز ${payload.origin || payload.originCode || ''} ← ${payload.destination || payload.destCode || ''}`.trim()
        : lead.leadType === 'HOTEL_QUERY'
          ? `رزرو هتل ${payload.hotelName || ''}`.trim()
          : 'خدمات سفر';
    const itemName = String(body?.description || '').trim() || defaultName;

    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const order = await this.prisma.order.create({
      data: {
        orderNumber, userId: user.id, status: 'PENDING_PAYMENT',
        totalAmount: amountIRR, discountAmount: 0, finalAmount: amountIRR,
        currency: 'IRR', source: 'LEAD_PAYMENT_LINK', notes: `lead:${lead.id}`,
        items: { create: [{ itemType, itemId: lead.id, itemName, quantity: 1, unitPrice: amountIRR, totalPrice: amountIRR }] },
        statusHistory: { create: { newStatus: 'PENDING_PAYMENT', reason: 'payment link from lead' } },
      },
    });

    let init: any;
    try {
      init = await this.payments.initiatePayment(order.id, user.id, amountIRR);
    } catch (e: any) {
      await this.prisma.order.update({ where: { id: order.id }, data: { status: 'FAILED' } });
      throw new BadRequestException(e?.message || 'ساخت لینک پرداخت ناموفق بود');
    }
    const gatewayUrl = init?.data?.gatewayUrl;
    if (!gatewayUrl) {
      await this.prisma.order.update({ where: { id: order.id }, data: { status: 'FAILED' } });
      throw new BadRequestException('ساخت لینک پرداخت ناموفق بود');
    }

    const payment = {
      orderId: order.id, orderNumber, paymentId: init.data.paymentId,
      gatewayUrl, amountIRR, amountToman,
      gatewayAmount: init.data.amount, gatewayCurrency: init.data.currency,
      mock: Boolean(init.data.mock), description: itemName,
      createdAt: new Date().toISOString(),
    };
    const followup = {
      id: `n-${Date.now()}`,
      text: `لینک پرداخت ساخته شد — ${amountToman.toLocaleString('en-US')} تومان`,
      author: 'سیستم',
      createdAt: new Date().toLocaleString('fa-IR'),
    };
    await this.prisma.lead.update({
      where: { id },
      data: {
        status: 'CONVERTED',
        notes: { ...notes, payment, followups: [...(Array.isArray(notes.followups) ? notes.followups : []), followup] },
      },
    });

    /* پیامک به مشتری — غیرمسدودکننده؛ در dev بدون پروایدر، در لاگ ثبت می‌شود */
    const smsText = `سفر بعدی\n${itemName}\nمبلغ: ${amountToman.toLocaleString('en-US')} تومان\nپرداخت امن: ${gatewayUrl}`;
    this.notifications
      .sendNotification({ userId: user.id, channel: 'SMS', recipient: phone, subject: 'لینک پرداخت سفر بعدی', template: smsText, data: {} })
      .catch(() => undefined);

    return { success: true, data: { ...payment, reused: false } };
  }

  async getOrder(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { user: true, items: true, passengers: true, payments: true, refunds: true, statusHistory: { orderBy: { createdAt: 'desc' } } },
    });
    if (!order) throw new NotFoundException('Order not found');
    return { success: true, data: order };
  }

  async setOrderStatus(id: string, status: string, changedBy?: string, reason?: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');
    if (!status) throw new BadRequestException('status is required');
    const updated = await this.prisma.$transaction(async (tx) => {
      const u = await tx.order.update({ where: { id }, data: { status: status as any } });
      await tx.orderStatusHistory.create({ data: { orderId: id, oldStatus: order.status, newStatus: status, changedBy, reason } });
      return u;
    });
    return { success: true, data: updated };
  }

  async getAllPayments(page = 1, limit = 20, status?: string) {
    const where: any = status ? { status } : {};
    const [data, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' }, include: { order: { include: { user: true } } } }),
      this.prisma.payment.count({ where }),
    ]);
    return { success: true, data, meta: { page, per_page: limit, total, total_pages: Math.ceil(total / limit) } };
  }

  async getPayment(id: string) {
    const p = await this.prisma.payment.findUnique({ where: { id }, include: { order: { include: { user: true } }, transactions: true } });
    if (!p) throw new NotFoundException('Payment not found');
    return { success: true, data: p };
  }

  async updatePayment(id: string, body: { status?: string; gatewayRefId?: string }) {
    const p = await this.prisma.payment.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('Payment not found');
    const data: any = {};
    if (body.status) data.status = body.status;
    if (body.gatewayRefId !== undefined) data.gatewayRefId = body.gatewayRefId;
    return { success: true, data: await this.prisma.payment.update({ where: { id }, data }) };
  }

  async deletePayment(id: string) {
    const p = await this.prisma.payment.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('Payment not found');
    await this.prisma.$transaction([
      this.prisma.transaction.deleteMany({ where: { paymentId: id } }),
      this.prisma.payment.delete({ where: { id } }),
    ]);
    return { success: true, data: { id, deleted: true } };
  }

  async deleteLead(id: string) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new NotFoundException('Lead not found');
    await this.prisma.lead.delete({ where: { id } });
    return { success: true, data: { id, deleted: true } };
  }

  async deleteOrder(id: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');
    await this.prisma.$transaction([
      this.prisma.orderItem.deleteMany({ where: { orderId: id } }),
      this.prisma.orderPassenger.deleteMany({ where: { orderId: id } }),
      this.prisma.orderStatusHistory.deleteMany({ where: { orderId: id } }),
      this.prisma.payment.deleteMany({ where: { orderId: id } }),
      this.prisma.order.delete({ where: { id } }),
    ]);
    return { success: true, data: { id, deleted: true } };
  }

  async updateLead(id: string, body: { status?: string; notes?: any }) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new NotFoundException('Lead not found');
    const data: any = {};
    if (body.status !== undefined) {
      const status = String(body.status).toUpperCase();
      if (!this.LEAD_STATUSES.includes(status)) throw new BadRequestException('Invalid lead status');
      data.status = status;
    }
    if (body.notes !== undefined) {
      if (!Array.isArray(body.notes)) throw new BadRequestException('notes must be an array');
      data.notes = body.notes;
    }
    const updated = await this.prisma.lead.update({ where: { id }, data });
    return { success: true, data: updated };
  }

  async logAdminActivity(
    adminId: string,
    action: string,
    entityType?: string,
    entityId?: string,
    metadata?: any,
    ip?: string,
    userAgent?: string,
  ) {
    await this.queue.addAuditLog({
      adminId,
      action,
      entityType,
      entityId,
      metadata,
      ip,
      userAgent,
    });
  }

  async getAdminActivityLogs(page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;

    const [logs, total] = await this.prisma.$transaction([
      this.prisma.adminActivityLog.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.adminActivityLog.count(),
    ]);

    return {
      success: true,
      data: logs,
      meta: {
        page,
        per_page: limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }
}
