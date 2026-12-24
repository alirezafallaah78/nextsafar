import { Module } from '@nestjs/common';
import { ToursService } from './tours.service';
import { ToursController } from './tours.controller';
import { ToursStatsController } from './tours-stats.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ToursController, ToursStatsController],
  providers: [ToursService],
  exports: [ToursService],
})
export class ToursModule {}
