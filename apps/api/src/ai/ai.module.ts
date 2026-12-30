import { Module, forwardRef } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { JwtModule } from '@nestjs/jwt';
import { AiController } from './ai.controller';
import { ChatService } from './chat.service';
import { TripPlannerService } from './trip-planner.service';
import { TripProcessor } from './trip.processor';
import { KeyPoolService } from './key-pool.service';
import { ProviderChainService } from './provider-chain.service';
import { WpContentService } from './wp-content.service';
import { OptionalJwtGuard } from '../common/guards/optional-jwt.guard';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [
    forwardRef(() => SettingsModule),
    BullModule.registerQueue({ name: 'ai-trip' }),
    JwtModule.register({ secret: process.env.JWT_SECRET || 'default-secret-key-for-development' }),
  ],
  controllers: [AiController],
  providers: [ChatService, TripPlannerService, TripProcessor, KeyPoolService, ProviderChainService, WpContentService, OptionalJwtGuard],
  exports: [ChatService, TripPlannerService, WpContentService, KeyPoolService],
})
export class AiModule {}
