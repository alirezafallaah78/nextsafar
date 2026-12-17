import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { MediaFileService } from './media-file.service';
import { CreateFileDto } from './dto/create-file.dto';
import { UpdateFileDto } from './dto/update-file.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('admin/media-files')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class MediaFileController {
  constructor(private readonly service: MediaFileService) {}

  @Post()
  upload(@Req() req: any, @Body() body: { dataUrl: string } & CreateFileDto) {
    const { dataUrl, ...dto } = body;
    return this.service.upload(req, dataUrl, dto);
  }

  @Get()
  findAll(
    @Query('folderId') folderId?: string,
    @Query('mimeType') mimeType?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findAll({
      folderId: folderId === 'null' ? null : folderId,
      mimeType,
      search,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateFileDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  @Post('bulk-delete')
  bulkRemove(@Body() body: { ids: string[] }) {
    return this.service.bulkRemove(body.ids);
  }

  @Post('bulk-move')
  bulkMove(@Body() body: { ids: string[]; folderId: string | null }) {
    return this.service.bulkMove(body.ids, body.folderId);
  }
}
