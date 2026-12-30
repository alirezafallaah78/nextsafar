import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SettingsService } from './settings.service';
import { KeyPoolService } from '../ai/key-pool.service';
import { SmsService } from '../sms/sms.service';
import { MailService } from '../mail/mail.service';

@Controller('admin/settings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class SettingsController {
  constructor(private settings: SettingsService, private pool: KeyPoolService, private sms: SmsService, private mail: MailService) {}

  @Get('ai/usage')
  async usage() { return this.pool.usageSnapshot(); }

  @Post('ai/keys/:id/test')
  async test(@Param('id') id: string) { return this.settings.testKey(id); }

  @Post('sms/test')
  async testSms(@Body() body: any) { return this.sms.test(body?.to); }

  @Post('email/test')
  async testEmail(@Body() body: any) { return this.mail.test(body?.to); }

  @Post('payment/test')
  async testPayment() { return this.settings.testPayment(); }

  @Get(':group')
  async get(@Param('group') group: string) { return this.settings.getForAdmin(group); }

  @Patch(':group')
  async set(@Param('group') group: string, @Body() body: any, @CurrentUser() user: any, @Req() req: any) {
    return this.settings.setGroup(group, body, user?.userId || 'system', req.headers['x-forwarded-for']?.split(',')[0] || req.ip);
  }
}
