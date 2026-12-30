// NS-FIX-v1
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { GlobalSearchService } from './global-search.service';

@Controller('admin')
export class GlobalSearchController {
  constructor(private readonly svc: GlobalSearchService) {}
  @Get('global-search')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin', 'support', 'tour_agent', 'visa_agent', 'hotel_agent', 'finance', 'content')
  search(@Query('q') q: string) { return this.svc.search(q); }
}
