import { Module } from '@nestjs/common';
import { AdminToursController } from './admin-tours.controller';
import { AdminToursService } from './services/admin-tours.service';
import { AdminController } from './admin.controller';
import { AdminService } from './services/admin.service';
import { ReportsService } from '../reports/services/reports.service';
import { QueueModule } from '../queue/queue.module';
import { AdminTourCategoriesController, AdminTourDestinationsController } from './admin-tour-taxonomies.controller';
import { TourTaxonomiesService } from './services/tour-taxonomies.service';

@Module({
  imports: [QueueModule],
  controllers: [AdminToursController, AdminController, AdminTourCategoriesController, AdminTourDestinationsController],
  providers: [AdminToursService, AdminService, ReportsService, TourTaxonomiesService],
})
export class AdminModule {}