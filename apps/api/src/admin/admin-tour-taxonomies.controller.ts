import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { TourTaxonomiesService } from './services/tour-taxonomies.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import {
  CreateTourCategoryDto, UpdateTourCategoryDto,
  CreateTourDestinationDto, UpdateTourDestinationDto,
} from './dto/tour-taxonomy.dto';

@Controller('admin/tour-categories')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class AdminTourCategoriesController {
  constructor(private readonly service: TourTaxonomiesService) {}
  @Get() list() { return this.service.listCategories(); }
  @Post() create(@Body() dto: CreateTourCategoryDto) { return this.service.createCategory(dto); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateTourCategoryDto) { return this.service.updateCategory(id, dto); }
  @Delete(':id') remove(@Param('id') id: string) { return this.service.removeCategory(id); }
}

@Controller('admin/tour-destinations')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class AdminTourDestinationsController {
  constructor(private readonly service: TourTaxonomiesService) {}
  @Get() list() { return this.service.listDestinations(); }
  @Post() create(@Body() dto: CreateTourDestinationDto) { return this.service.createDestination(dto); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateTourDestinationDto) { return this.service.updateDestination(id, dto); }
  @Delete(':id') remove(@Param('id') id: string) { return this.service.removeDestination(id); }
}