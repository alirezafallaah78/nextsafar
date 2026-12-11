import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { WordpressSyncController } from './wordpress-sync.controller';
import { AdminWordpressController } from './admin-wordpress.controller';
import { WordpressSyncService } from './wordpress-sync.service';
import { WordpressAdminService } from './wordpress-admin.service';

@Module({
  imports: [PrismaModule],
  controllers: [WordpressSyncController, AdminWordpressController],
  providers: [WordpressSyncService, WordpressAdminService],
  exports: [WordpressSyncService],
})
export class WordpressSyncModule {}