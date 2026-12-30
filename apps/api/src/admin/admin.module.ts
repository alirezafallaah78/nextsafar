import { GlobalSearchController } from './global-search.controller';
import { GlobalSearchService } from './global-search.service';
import { Module } from '@nestjs/common';
import { AdminToursController } from './admin-tours.controller';
import { AdminToursService } from './services/admin-tours.service';
import { AdminController } from './admin.controller';
import { AdminService } from './services/admin.service';
import { ReportsService } from '../reports/services/reports.service';
import { QueueModule } from '../queue/queue.module';
import { AdminTourCategoriesController, AdminTourDestinationsController } from './admin-tour-taxonomies.controller';
import { TourTaxonomiesService } from './services/tour-taxonomies.service';
import { PaymentsModule } from '../payments/payments.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [QueueModule, PaymentsModule, NotificationsModule],
  controllers: [GlobalSearchController, AdminToursController, AdminController, AdminTourCategoriesController, AdminTourDestinationsController],
  providers: [GlobalSearchService, AdminToursService, AdminService, ReportsService, TourTaxonomiesService],
})
export class AdminModule {}
