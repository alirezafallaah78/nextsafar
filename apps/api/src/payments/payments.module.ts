import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './services/payments.service';
import { LedgerModule } from '../ledger/ledger.module';
import { SettingsModule } from '../settings/settings.module';
import { CustomerAuthModule } from '../customer-auth/customer-auth.module';
import { PaymentAuthGuard } from './guards/payment-auth.guard';

@Module({
  imports: [
    LedgerModule, SettingsModule, CustomerAuthModule,
    JwtModule.register({ secret: process.env.JWT_SECRET || 'default-secret-key-for-development' }),
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService, PaymentAuthGuard],
  exports: [PaymentsService],
})
export class PaymentsModule {}
