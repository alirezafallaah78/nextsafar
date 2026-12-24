import { Controller, Get, Param } from '@nestjs/common';
import { PagesService } from './pages.service';

@Controller('public/pages')
export class PublicPagesController {
  constructor(private svc: PagesService) {}
  @Get() list() { return this.svc.listPublished(); }
  @Get(':slug') bySlug(@Param('slug') slug: string) { return this.svc.bySlug(slug); }
}
