import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { WordpressAdminService } from './wordpress-admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('admin/wordpress')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class AdminWordpressController {
  constructor(private readonly service: WordpressAdminService) {}

  @Get('status')
  getStatus() {
    return this.service.getStatus();
  }

  @Get('hotels')
  getHotels(
    @Query('page') page = '1',
    @Query('limit') limit = '100',
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(200, Math.max(1, Number(limit) || 100));
    return this.service.getAdminHotels(p, l, search, status);
  }

  @Post('sync')
  syncNow() {
    return this.service.pullFromWordPress();
  }
}