import { Module } from '@nestjs/common';
import { MapsController } from './maps.controller';
import { MapsService } from './maps.service';
import { SettingsModule } from '../settings/settings.module';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [SettingsModule, AiModule],
  controllers: [MapsController],
  providers: [MapsService],
})
export class MapsModule {}
