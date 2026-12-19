import { BadRequestException, Controller, Get, Header, Query } from '@nestjs/common';
import { MapsService } from './maps.service';

@Controller('maps')
export class MapsController {
  constructor(private maps: MapsService) {}

  @Get('config')
  @Header('Cache-Control', 'public, max-age=300')
  async config() { return this.maps.config(); }

  @Get('entities')
  async entities(@Query('refs') refs: string) { return this.maps.entities(refs); }

  @Get('plan-entities')
  async planEntities(@Query('plan_id') planId: string) { const n = parseInt(planId); if (!Number.isFinite(n)) throw new BadRequestException('شناسه نامعتبر'); return this.maps.planEntities(n); }

  @Get('coords')
  async coords(@Query('post_type') postType: string, @Query('slug') slug: string) { return this.maps.coords(postType, slug); }

  @Get('nearby')
  async nearby(@Query('lat') lat: string, @Query('lng') lng: string, @Query('radius') radius: string, @Query('types') types: string, @Query('exclude') exclude: string, @Query('limit') limit: string) {
    return this.maps.nearby(parseFloat(lat), parseFloat(lng), parseFloat(radius) || 5, (types || '').split(',').filter(Boolean), parseInt(exclude) || 0, parseInt(limit) || 12);
  }
}
