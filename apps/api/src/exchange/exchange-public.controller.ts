import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ExchangeService } from './exchange.service';
import { rialTo, unitLabel } from '../common/money';

/* عمومی — نرخ‌ها + تبدیل سمت سرور (نمایش در لبه) */
@Controller('exchange')
export class ExchangePublicController {
  constructor(private exchange: ExchangeService) {}

  @Get('rates')
  async rates() {
    const data: any = await this.exchange.getPublicRates();
    const du = await this.exchange.getDisplayUnit();
    data.display_unit = du;
    data.display_label = unitLabel(du);
    data.rates = (data.rates || []).map((r: any) => ({ ...r, price_display: Math.round(rialTo(Number(r.price_rial) || 0, du)) }));
    return { success: true, data };
  }

  @Get('convert')
  async convert(@Query('amount') amount: string, @Query('currency') currency: string) {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt < 0) throw new BadRequestException('amount نامعتبر است');
    const d = await this.exchange.convertForDisplay(amt, currency || '');
    return { success: true, data: { amount: amt, currency: (currency || '').toUpperCase(), rial: d.amount_rial, toman: d.amount_rial != null ? Math.round(d.amount_rial / 10) : null, display: d.amount, display_unit: d.display_unit, display_label: d.display_label } };
  }
}
