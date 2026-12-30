import { Module } from '@nestjs/common';
import { MediaFileController } from './media-file.controller';
import { MediaFileService } from './media-file.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [MediaFileController],
  providers: [MediaFileService],
  exports: [MediaFileService],
})
export class MediaFileModule {}
