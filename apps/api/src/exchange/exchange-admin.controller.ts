import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SettingsService } from '../settings/settings.service';
import { ExchangeService } from './exchange.service';

@Controller('admin/exchange')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class ExchangeAdminController {
  constructor(private exchange: ExchangeService, private settings: SettingsService) {}

  @Get('providers')
  providers() { return this.exchange.getProviders(); }

  @Get('status')
  status() { return this.exchange.getStatus(); }

  @Get('settings')
  getSettings() { return this.settings.getForAdmin('exchange'); }

  @Patch('settings')
  setSettings(@Body() body: any, @CurrentUser() user: any, @Req() req: any) {
    return this.settings.setGroup('exchange', body, user?.userId || 'system', req.headers['x-forwarded-for']?.split(',')[0] || req.ip);
  }

  @Post('test')
  test(@Body() body: any) { return this.exchange.testConnection(body?.provider, body?.api_key, body?.base_url); }

  @Get('rates')
  rates() { return this.exchange.getAdminRates(); }

  @Post('refresh')
  refresh() { return this.exchange.fetchAndStore(); }

  @Patch('rates/:code')
  patchRate(@Param('code') code: string, @Body() body: any, @CurrentUser() user: any, @Req() req: any) {
    return this.exchange.patchRate(code, body, user?.userId || 'system', req.headers['x-forwarded-for']?.split(',')[0] || req.ip);
  }

  @Delete('rates/:code/manual')
  clearManual(@Param('code') code: string, @CurrentUser() user: any) {
    return this.exchange.patchRate(code, { clear_manual: true }, user?.userId || 'system');
  }

  @Get('logs')
  logs() { return this.exchange.getLogs(); }
}
