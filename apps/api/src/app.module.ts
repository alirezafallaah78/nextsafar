import { WpIdentityModule } from './wordpress-identity/wp-identity.module';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { HotelsModule } from './hotels/hotels.module';
import { WordpressSyncModule } from './wordpress-sync/wordpress-sync.module';
import { ToursModule } from './tours/tours.module';
import { OrdersModule } from './orders/orders.module';
import { RefundsModule } from './refunds/refunds.module';
import { PaymentsModule } from './payments/payments.module';
import { VisaModule } from './visa/visa.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AdminModule } from './admin/admin.module';
import { UsersModule } from './users/users.module';
import { PassengersModule } from './passengers/passengers.module';
import { FleetModule } from './fleet/fleet.module';
import { MediaModule } from './media/media.module';
import { MediaFolderModule } from './media-folder/media-folder.module';
import { MediaFileModule } from './media-file/media-file.module';
import { RedisModule } from './redis/redis.module';
import { SettingsModule } from './settings/settings.module';
import { AiModule } from './ai/ai.module';
import { MapsModule } from './maps/maps.module';
import { SmsModule } from './sms/sms.module';
import { MailModule } from './mail/mail.module';
import { CustomerAuthModule } from './customer-auth/customer-auth.module';
import { PagesModule } from './pages/pages.module';
import { ExchangeModule } from './exchange/exchange.module';
import { AdminCommerceModule } from './admin-commerce/admin-commerce.module';
import { LeadsModule } from './leads/leads.module';

@Module({
  imports: [WpIdentityModule, 
    FleetModule,
    MediaModule,
    MediaFolderModule,
    MediaFileModule,
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        autoLogging: true,
        transport: process.env.NODE_ENV !== 'production' ? { target: 'pino-pretty' } : undefined,
      },
    }),
    PrismaModule,
    RedisModule,
    AuthModule,
    HotelsModule,
    WordpressSyncModule,
    ToursModule,
    OrdersModule,
    RefundsModule,
    PaymentsModule,
    VisaModule,
    NotificationsModule,
    AdminModule,
    PassengersModule,
    UsersModule,
    SettingsModule,
    AiModule,
    MapsModule,
    SmsModule,
    MailModule,
    CustomerAuthModule,
    PagesModule,
    ExchangeModule,
    AdminCommerceModule,
    LeadsModule,
  ],
})
export class AppModule {}
