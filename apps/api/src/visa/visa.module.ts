import { Module } from '@nestjs/common';
import { VisaController } from './visa.controller';
import { VisaPublicController } from './visa-public.controller';
import { VisaService } from './services/visa.service';
import { DocumentsService } from '../documents/services/documents.service';
import { ExchangeModule } from '../exchange/exchange.module';
import { OrdersModule } from '../orders/orders.module';
import { PaymentsModule } from '../payments/payments.module';
import { CustomerAuthModule } from '../customer-auth/customer-auth.module';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [ExchangeModule, OrdersModule, PaymentsModule, CustomerAuthModule, SettingsModule],
  controllers: [VisaController, VisaPublicController],
  providers: [VisaService, DocumentsService],
  exports: [VisaService],
})
export class VisaModule {}
