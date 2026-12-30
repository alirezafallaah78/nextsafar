import { Controller, Get, Post, Param, Body, UseInterceptors, UploadedFiles, Headers } from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import * as crypto from 'crypto';
import { VisaService } from './services/visa.service';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { visaBookingSchema, VisaBookingDto } from './dto/visa-booking.dto';

/* عمومی — بدون احراز هویت */
const visaDocDir = join(process.cwd(), 'uploads', 'visa-docs');
if (!existsSync(visaDocDir)) mkdirSync(visaDocDir, { recursive: true });

@Controller('visa/public')
export class VisaPublicController {
  constructor(private readonly visaService: VisaService) {}

  @Get(':slug')
  getVisa(@Param('slug') slug: string) {
    return this.visaService.getPublicVisaBySlug(slug);
  }

  @Post(':slug/booking')
  @UseInterceptors(AnyFilesInterceptor({
    storage: diskStorage({
      destination: visaDocDir,
      filename: (_req, file, cb) => cb(null, `${crypto.randomBytes(16).toString('hex')}${extname(file.originalname).toLowerCase() || '.bin'}`),
    }),
    limits: { fileSize: 8 * 1024 * 1024, files: 40 },
  }))
  booking(@Param('slug') slug: string, @Body() body: any, @UploadedFiles() files: any[], @Headers('x-ns-session') session: string) {
    return this.visaService.createBookingWithDocuments(slug, body, files || [], session);
  }

  @Post(':slug/book')
  book(@Param('slug') slug: string, @Body(new ZodValidationPipe(visaBookingSchema)) dto: VisaBookingDto) {
    return this.visaService.createBookingRequest(slug, dto);
  }
}
