import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { VisaService } from './services/visa.service';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { visaBookingSchema, VisaBookingDto } from './dto/visa-booking.dto';

/* عمومی — بدون احراز هویت */
@Controller('visa/public')
export class VisaPublicController {
  constructor(private readonly visaService: VisaService) {}

  @Get(':slug')
  getVisa(@Param('slug') slug: string) {
    return this.visaService.getPublicVisaBySlug(slug);
  }

  @Post(':slug/book')
  book(@Param('slug') slug: string, @Body(new ZodValidationPipe(visaBookingSchema)) dto: VisaBookingDto) {
    return this.visaService.createBookingRequest(slug, dto);
  }
}
