import { Module } from '@nestjs/common';
import { VisaController } from './visa.controller';
import { VisaPublicController } from './visa-public.controller';
import { VisaService } from './services/visa.service';
import { DocumentsService } from '../documents/services/documents.service';
import { ExchangeModule } from '../exchange/exchange.module';

@Module({
  imports: [ExchangeModule],
  controllers: [VisaController, VisaPublicController],
  providers: [VisaService, DocumentsService],
  exports: [VisaService],
})
export class VisaModule {}
