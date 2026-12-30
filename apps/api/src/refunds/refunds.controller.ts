import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { RefundsService } from './services/refunds.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller()
export class RefundsController {
  constructor(private readonly refunds: RefundsService) {}

  @Post('orders/:id/refund')
  @UseGuards(JwtAuthGuard)
  request(@CurrentUser() u: any, @Param('id') id: string, @Body() body: { reason?: string; amount?: number }) {
    return this.refunds.request(id, u.userId, body || {});
  }

  @Get('orders/:id/refund/status')
  @UseGuards(JwtAuthGuard)
  status(@CurrentUser() u: any, @Param('id') id: string) { return this.refunds.statusForOrder(id, u.userId); }

  @Get('admin/refunds')
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin', 'super_admin')
  list(@Query('page') p = '1', @Query('limit') l = '20', @Query('status') s?: string) { return this.refunds.list(+p, +l, s); }

  @Get('admin/refunds/:id')
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin', 'super_admin')
  get(@Param('id') id: string) { return this.refunds.get(id); }

  @Patch('admin/refunds/:id')
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin', 'super_admin')
  review(@CurrentUser() u: any, @Param('id') id: string, @Body() body: { action: string; note?: string; penalty?: number }) {
    return this.refunds.review(id, body?.action, u.userId, body?.note, body?.penalty);
  }

  @Delete('admin/refunds/:id')
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin', 'super_admin')
  remove(@Param('id') id: string) { return this.refunds.remove(id); }
}
