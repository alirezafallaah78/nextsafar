import { Controller, Get, Post, Delete, Param, Body, Req, UseGuards } from '@nestjs/common';
import { MediaService } from './media.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('admin/media')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class MediaController {
  constructor(private svc: MediaService) {}
  @Post() upload(@Req() req: any, @Body() body: { dataUrl: string; name?: string }) { return this.svc.upload(req, body.dataUrl, body.name); }
  @Get() list(@Req() req: any) { return this.svc.list(req); }
  @Delete(':key') remove(@Param('key') key: string) { return this.svc.remove(key); }
}
