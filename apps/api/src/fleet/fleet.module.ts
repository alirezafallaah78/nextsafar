import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { FleetController, FleetPublicController } from './fleet.controller';
import { FleetService } from './fleet.service';

@Module({ imports: [PrismaModule], controllers: [FleetController, FleetPublicController], providers: [FleetService], exports: [FleetService] })
export class FleetModule {}
