import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { LedgerService } from '../../ledger/services/ledger.service';
import { SettingsService } from '../../settings/settings.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class PaymentsService {
  constructor(private prisma: PrismaService, private ledger: LedgerService, private settings: SettingsService) {}

  private async cfg(): Promise<any> { return this.settings.getGroup('payment'); }
  private base(s: any): string { return s.zarinpal?.sandbox ? 'https://sandbox.zarinpal.com' : 'https://payment.zarinpal.com'; }
  private web(): string { return process.env.PUBLIC_WEB_URL || 'http://localhost:3002'; }
  private toGatewayAmount(amount: number, orderCur: string, gwCur: string): number {
    const o = orderCur || 'IRR', g = gwCur || 'IRT';
    if (o === g) return Math.round(amount);
    if (o === 'IRR' && g === 'IRT') return Math.round(amount / 10);
    if (o === 'IRT' && g === 'IRR') return Math.round(amount * 10);
    return Math.round(amount);
  }

  async initiatePayment(orderId: string, userId: string, amount: number) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new BadRequestException('Order not found');
    if (order.status !== 'DRAFT' && order.status !== 'PENDING_PAYMENT') throw new BadRequestException('Order cannot be paid');
    const s: any = await this.cfg();
    if (!s.enabled || (s.provider !== 'zarinpal' && s.provider !== 'mock')) throw new BadRequestException('درگاه پرداخت فعال نیست');
    const rawAmount = Number(order.finalAmount ?? order.totalAmount ?? amount);
    const gwCur = s.zarinpal?.currency || 'IRT';
    const amt = this.toGatewayAmount(rawAmount, order.currency, gwCur);
    if (s.min_amount && amt < Number(s.min_amount)) throw new BadRequestException('مبلغ کمتر از حداقل مجاز است');
    if (s.max_amount && amt > Number(s.max_amount)) throw new BadRequestException('مبلغ بیشتر از حداکثر مجاز است');

    if (s.provider === 'mock') {
      const authority = 'MOCK-' + uuidv4();
      const payment = await this.prisma.payment.create({ data: { orderId, amount: amt, currency: gwCur, status: 'PENDING_GATEWAY', gatewayName: 'MOCK', gatewayTrackId: authority, idempotencyKey: uuidv4() } });
      await this.prisma.order.update({ where: { id: orderId }, data: { status: 'PENDING_PAYMENT' } });
      return { success: true, data: { paymentId: payment.id, gatewayUrl: `${this.web()}/payment/mock?authority=${authority}&amount=${amt}`, amount: amt, currency: gwCur, mock: true } };
    }

    const merchant = s.zarinpal?.merchant_id;
    if (!merchant || String(merchant).length < 36) throw new BadRequestException('مرچنت زرین‌پال تنظیم نشده است');
    const callback = s.callback_url || `${this.web()}/payment/callback`;
    const payment = await this.prisma.payment.create({ data: { orderId, amount: amt, currency: gwCur, status: 'INITIATED', gatewayName: 'ZARINPAL', idempotencyKey: uuidv4() } });
    const res = await fetch(`${this.base(s)}/pg/v4/payment/request.json`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchant_id: merchant, amount: amt, currency: gwCur, description: `پرداخت سفارش ${order.orderNumber || orderId}`, callback_url: callback, metadata: { order_id: orderId } }),
      signal: AbortSignal.timeout(15000),
    });
    const data: any = await res.json().catch(() => null);
    if (data?.data?.code !== 100 || !data?.data?.authority) {
      await this.prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', gatewayMessage: String(data?.errors?.message || data?.data?.code || 'request_failed') } });
      throw new BadRequestException('خطا در اتصال به زرین‌پال: ' + (data?.errors?.message || data?.data?.code));
    }
    const authority = data.data.authority;
    await this.prisma.payment.update({ where: { id: payment.id }, data: { gatewayTrackId: authority, status: 'PENDING_GATEWAY', metadata: { authority, fee: data.data.fee } } });
    await this.prisma.order.update({ where: { id: orderId }, data: { status: 'PENDING_PAYMENT' } });
    return { success: true, data: { paymentId: payment.id, gatewayUrl: `${this.base(s)}/pg/StartPay/${authority}`, amount: amt, currency: gwCur } };
  }

  async startMock(userId: string, amount: number) {
    const s: any = await this.cfg();
    if (s.provider !== 'mock') throw new BadRequestException('حالت آزمایشی فعال نیست (provider را mock بگذارید)');
    const amt = Number(amount) || 10000;
    const order = await this.prisma.order.create({ data: { orderNumber: 'TEST-' + Date.now(), userId, status: 'DRAFT', totalAmount: amt, discountAmount: 0, finalAmount: amt, currency: 'IRR', source: 'MOCK_TEST' } });
    return this.initiatePayment(order.id, userId, amt);
  }

  async verifyZarinpal(authority: string, status: string) {
    if (!authority) throw new BadRequestException('Authority missing');
    const payment = await this.prisma.payment.findFirst({ where: { gatewayTrackId: authority }, include: { order: true } });
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status === 'SUCCESSFUL') return { success: true, data: { status: 'SUCCESSFUL', refId: payment.gatewayRefId, already: true } };
    if (status !== 'OK') { await this.fail(payment, 'cancelled'); return { success: false, data: { status: 'FAILED', message: 'پرداخت لغو شد' } }; }
    if (payment.gatewayName === 'MOCK') { const refId = 'MOCK-' + Date.now(); await this.success(payment, refId); return { success: true, data: { status: 'SUCCESSFUL', refId } }; }
    const s: any = await this.cfg();
    const res = await fetch(`${this.base(s)}/pg/v4/payment/verify.json`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchant_id: s.zarinpal?.merchant_id, amount: payment.amount, authority }),
      signal: AbortSignal.timeout(15000),
    });
    const data: any = await res.json().catch(() => null);
    const code = data?.data?.code;
    if (code === 100 || code === 101) { const refId = String(data.data.ref_id); await this.success(payment, refId); return { success: true, data: { status: 'SUCCESSFUL', refId } }; }
    await this.fail(payment, String(data?.errors?.message || code || 'verify_failed'));
    return { success: false, data: { status: 'FAILED', message: data?.errors?.message || 'verify_failed' } };
  }

  private async success(payment: any, refId: string) {
    await this.prisma.payment.update({ where: { id: payment.id }, data: { status: 'SUCCESSFUL', gatewayRefId: refId, paidAt: new Date(), gatewayMessage: 'verified' } });
    await this.prisma.order.update({ where: { id: payment.orderId }, data: { status: 'PAID' } });
    await this.ledger.recordTransaction({ type: 'CREDIT', amount: payment.amount, userId: payment.order.userId, orderId: payment.orderId, paymentId: payment.id, reason: 'Payment received', reference: refId });
  }
  private async fail(payment: any, msg = 'failed') {
    await this.prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', gatewayMessage: msg } });
    await this.prisma.order.update({ where: { id: payment.orderId }, data: { status: 'FAILED' } });
  }

  async getPaymentStatus(orderId: string) {
    const payment = await this.prisma.payment.findFirst({ where: { orderId }, orderBy: { createdAt: 'desc' } });
    return { success: true, data: payment };
  }
}
