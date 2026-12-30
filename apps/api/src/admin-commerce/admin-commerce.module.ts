import { Module } from '@nestjs/common';
import { AdminCommerceController } from './admin-commerce.controller';
import { OrdersModule } from '../orders/orders.module';

@Module({ imports: [OrdersModule], controllers: [AdminCommerceController] })
export class AdminCommerceModule {}
