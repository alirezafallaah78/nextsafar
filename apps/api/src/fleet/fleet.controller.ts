import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { FleetService } from './fleet.service';
import { CreateVehicleDto, UpdateVehicleDto, QueryVehicleDto } from './dto/vehicle.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('admin/fleet')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class FleetController {
  constructor(private readonly fleet: FleetService) {}
  @Get('vehicles') findAll(@Query() q: QueryVehicleDto) { return this.fleet.findAll(q); }
  @Get('vehicles/:id') findOne(@Param('id') id: string) { return this.fleet.findOne(id); }
  @Post('vehicles') create(@Body() dto: CreateVehicleDto) { return this.fleet.create(dto); }
  @Patch('vehicles/:id') update(@Param('id') id: string, @Body() dto: UpdateVehicleDto) { return this.fleet.update(id, dto); }
  @Delete('vehicles/:id') remove(@Param('id') id: string) { return this.fleet.remove(id); }
}

// عمومی — برای صفحات سئوی کشتی/قطار در سایت (بدون احراز هویت، فقط فعال‌ها)
@Controller('fleet')
export class FleetPublicController {
  constructor(private readonly fleet: FleetService) {}
  @Get('vehicles') findAll(@Query() q: QueryVehicleDto) { return this.fleet.findAllPublic(q); }
  @Get('vehicles/:slug') findBySlug(@Param('slug') slug: string) { return this.fleet.findBySlug(slug); }
}
