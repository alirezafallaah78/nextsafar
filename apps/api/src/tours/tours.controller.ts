import { Controller, Get, Post, Param, Body, Query } from '@nestjs/common';
import { ToursService } from './tours.service';
import { tourQuerySchema, TourQueryDto } from './dto/tour-query.dto';
import { TourLeadDto } from './dto/tour-lead.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('tours')
export class ToursController {
  constructor(private readonly toursService: ToursService) {}

  @Get()
  findAll(@Query(new ZodValidationPipe(tourQuerySchema)) query: TourQueryDto) {
    return this.toursService.findAll(query);
  }

  /* ⚠️ باید قبل از :slug باشند */
  @Get('destinations')
  destinations() { return this.toursService.getDestinationsTree(); }

  @Get('categories')
  categories() { return this.toursService.getCategories(); }

  @Get('taxonomies')
  taxonomies() { return this.toursService.getTaxonomies(); }

  @Get(':slug')
  findOneBySlug(@Param('slug') slug: string) {
    return this.toursService.findOneBySlug(slug);
  }

  @Post(':id/lead')
  createLead(@Param('id') id: string, @Body() dto: TourLeadDto) {
    return this.toursService.createLead(id, dto, 'PUBLIC_FORM');
  }
}