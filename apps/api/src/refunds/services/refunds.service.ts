import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

const OPEN = ['SUBMITTED', 'REVIEWING', 'APPROVED', 'REFUNDING'];

@Injectable()
export class RefundsService {
  constructor(private prisma: PrismaService) {}

  /* کاربر: ثبت درخواست استرداد */
  async request(orderId: string, userId: string, dto: { reason?: string; amount?: number }) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, userId }, include: { payments: true } });
    if (!order) throw new NotFoundException('Order not found');
    if (!['PAID', 'ISSUED', 'BOOKING_REQUESTED'].includes(order.status)) throw new BadRequestException('این سفارش قابل استرداد نیست');
    const open = await this.prisma.refund.findFirst({ where: { orderId, status: { in: OPEN as any } } });
    if (open) throw new BadRequestException('یک درخواست استرداد باز برای این سفارش وجود دارد');
    const paid = order.payments.filter((p) => p.status === 'SUCCESSFUL').reduce((s, p) => s + p.amount, 0);
    const amount = Math.min(Number(dto.amount) || paid || order.finalAmount, paid || order.finalAmount);
    if (!(amount > 0)) throw new BadRequestException('مبلغ قابل استرداد وجود ندارد');
    const refund = await this.prisma.refund.create({
      data: { orderId, userId, amount, currency: order.currency, reason: dto.reason || null, paymentId: order.payments.find((p) => p.status === 'SUCCESSFUL')?.id || null },
    });
    await this.prisma.order.update({ where: { id: orderId }, data: { status: 'REFUND_REQUESTED' } });
    await this.prisma.orderStatusHistory.create({ data: { orderId, oldStatus: order.status, newStatus: 'REFUND_REQUESTED', changedBy: userId, reason: 'refund requested' } });
    return { success: true, data: refund };
  }

  async statusForOrder(orderId: string, userId: string) {
    const rows = await this.prisma.refund.findMany({ where: { orderId, userId }, orderBy: { createdAt: 'desc' } });
    return { success: true, data: rows };
  }

  /* ادمین */
  async list(page = 1, limit = 20, status?: string) {
    const where: any = status ? { status } : {};
    const [data, total] = await this.prisma.$transaction([
      this.prisma.refund.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' }, include: { order: { include: { user: true } } } }),
      this.prisma.refund.count({ where }),
    ]);
    return { success: true, data, meta: { page, per_page: limit, total, total_pages: Math.ceil(total / limit) } };
  }

  async get(id: string) {
    const r = await this.prisma.refund.findUnique({ where: { id }, include: { order: { include: { user: true, payments: true } } } });
    if (!r) throw new NotFoundException('Refund not found');
    return { success: true, data: r };
  }

  async review(id: string, action: string, adminId: string, note?: string, penalty?: number) {
    const r = await this.prisma.refund.findUnique({ where: { id }, include: { order: true } });
    if (!r) throw new NotFoundException('Refund not found');
    const map: Record<string, string> = { review: 'REVIEWING', approve: 'APPROVED', reject: 'REJECTED', processing: 'REFUNDING', cancel: 'CANCELLED', complete: 'REFUNDED' };
    const next = map[action];
    if (!next) throw new BadRequestException('Invalid action');

    if (next === 'REFUNDED') {
      if (r.status === 'REFUNDED') return { success: true, data: r, meta: { message: 'already refunded' } };
      const pen = Number(penalty ?? r.penaltyAmount) || 0;
      const net = Math.max(0, r.amount - pen);
      const updated = await this.prisma.$transaction(async (tx) => {
        const u = await tx.refund.update({ where: { id }, data: { status: 'REFUNDED', penaltyAmount: pen, refundedAt: new Date(), reviewedBy: adminId, reviewedAt: new Date() } });
        await tx.transaction.create({ data: { type: 'REFUND', amount: net, currency: r.currency, userId: r.userId, orderId: r.orderId, paymentId: r.paymentId, reason: note || 'refund', reference: r.gatewayRefId || r.id, reconciliationStatus: 'PENDING' } });
        await tx.order.update({ where: { id: r.orderId }, data: { status: 'REFUNDED' } });
        await tx.orderStatusHistory.create({ data: { orderId: r.orderId, oldStatus: r.order.status, newStatus: 'REFUNDED', changedBy: adminId, reason: note || 'refund completed' } });
        return u;
      });
      return { success: true, data: updated };
    }

    const updated = await this.prisma.refund.update({ where: { id }, data: { status: next as any, reviewedBy: adminId, reviewedAt: new Date(), ...(penalty !== undefined ? { penaltyAmount: Number(penalty) || 0 } : {}) } });
    if (next === 'REJECTED' || next === 'CANCELLED') {
      await this.prisma.order.update({ where: { id: r.orderId }, data: { status: 'PAID' } }).catch(() => undefined);
    }
    return { success: true, data: updated };
  }

  async remove(id: string) {
    const r = await this.prisma.refund.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Refund not found');
    await this.prisma.refund.delete({ where: { id } });
    return { success: true, data: { id, deleted: true } };
  }
}
