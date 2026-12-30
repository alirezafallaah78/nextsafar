import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { ExchangeService } from './exchange.service';
import { ExchangeAdminController } from './exchange-admin.controller';
import { ExchangePublicController } from './exchange-public.controller';

@Module({
  imports: [SettingsModule],
  controllers: [ExchangeAdminController, ExchangePublicController],
  providers: [ExchangeService],
  exports: [ExchangeService],
})
export class ExchangeModule {}
