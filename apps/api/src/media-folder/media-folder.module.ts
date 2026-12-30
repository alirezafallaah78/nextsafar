import { Module } from '@nestjs/common';
import { MediaFolderController } from './media-folder.controller';
import { MediaFolderService } from './media-folder.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [MediaFolderController],
  providers: [MediaFolderService],
  exports: [MediaFolderService],
})
export class MediaFolderModule {}
