import { Controller, Post, Get, Param, Body, Query, UseGuards } from '@nestjs/common';
import { PaymentsService } from './services/payments.service';
import { LedgerService } from '../ledger/services/ledger.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PaymentAuthGuard } from './guards/payment-auth.guard';

@Controller()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService, private readonly ledgerService: LedgerService) {}

  @Post('orders/:id/payment/start')
  @UseGuards(PaymentAuthGuard)
  async startPayment(@CurrentUser() user: any, @Param('id') orderId: string, @Body() body: { amount: number }) {
    return this.paymentsService.initiatePayment(orderId, user.userId, body?.amount);
  }

  @Post('payments/mock/start')
  @UseGuards(PaymentAuthGuard)
  async startMock(@CurrentUser() user: any, @Body() body: { amount: number }) {
    return this.paymentsService.startMock(user.userId, body?.amount);
  }

  @Post('payments/zarinpal/verify')
  async verifyZarinpal(@Body() body: { authority: string; status: string }) {
    return this.paymentsService.verifyZarinpal(body?.authority, body?.status);
  }

  @Post('payments/callback')
  async paymentCallback(@Body() body: { paymentId: string; refId: string; success: boolean }) {
    return this.paymentsService.verifyZarinpal(body?.refId, body?.success ? 'OK' : 'NOK');
  }

  @Get('orders/:id/payment/status')
  @UseGuards(PaymentAuthGuard)
  async getPaymentStatus(@Param('id') orderId: string) {
    return this.paymentsService.getPaymentStatus(orderId);
  }

  @Get('users/transactions')
  @UseGuards(PaymentAuthGuard)
  async getUserTransactions(@CurrentUser() user: any, @Query('page') page = '1', @Query('limit') limit = '20') {
    return this.ledgerService.getUserTransactions(user.userId, parseInt(page), parseInt(limit));
  }

  @Get('users/balance')
  @UseGuards(PaymentAuthGuard)
  async getUserBalance(@CurrentUser() user: any) {
    return this.ledgerService.getUserBalance(user.userId);
  }
}
