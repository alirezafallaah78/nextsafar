import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ExchangeService } from './exchange.service';

/* عمومی — بدون احراز هویت (نرخ‌ها + تبدیل سمت سرور) */
@Controller('exchange')
export class ExchangePublicController {
  constructor(private exchange: ExchangeService) {}

  @Get('rates')
  async rates() { return { success: true, data: await this.exchange.getPublicRates() }; }

  @Get('convert')
  async convert(@Query('amount') amount: string, @Query('currency') currency: string) {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt < 0) throw new BadRequestException('amount نامعتبر است');
    const toman = await this.exchange.convertToToman(amt, currency || '');
    return { success: true, data: { amount: amt, currency: (currency || '').toUpperCase(), toman, rial: toman != null ? toman * 10 : null } };
  }
}
