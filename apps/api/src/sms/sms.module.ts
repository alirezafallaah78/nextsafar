import { Global, Module } from '@nestjs/common';
import { SmsService } from './sms.service';
import { SettingsModule } from '../settings/settings.module';

@Global()
@Module({
  imports: [SettingsModule],
  providers: [SmsService],
  exports: [SmsService],
})
export class SmsModule {}
