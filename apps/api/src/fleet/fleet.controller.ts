import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { FleetService } from './fleet.service';
import { QueryVehicleDto, CabinTypeInputDto } from './dto/vehicle.dto';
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
  @Delete('vehicles/:id') remove(@Param('id') id: string) { return this.fleet.remove(id); }
  @Get('vehicles/:id/cabin-types') listCabins(@Param('id') id: string) { return this.fleet.listCabins(id); }
  @Post('vehicles/:id/cabin-types') createCabin(@Param('id') id: string, @Body() dto: CabinTypeInputDto) { return this.fleet.createCabin(id, dto); }
  @Patch('cabin-types/:cabinId') updateCabin(@Param('cabinId') cabinId: string, @Body() dto: CabinTypeInputDto) { return this.fleet.updateCabin(cabinId, dto); }
  @Delete('cabin-types/:cabinId') removeCabin(@Param('cabinId') cabinId: string) { return this.fleet.removeCabin(cabinId); }
}

@Controller('fleet')
export class FleetPublicController {
  constructor(private readonly fleet: FleetService) {}
  @Get('vehicles') findAll(@Query() q: QueryVehicleDto) { return this.fleet.findAllPublic(q); }
  @Get('vehicles/:slug') findBySlug(@Param('slug') slug: string) { return this.fleet.findBySlug(slug); }
}
