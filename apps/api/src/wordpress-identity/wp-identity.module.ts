// NS-FIX-v1
import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { WpIdentityController } from './wp-identity.controller';
import { WpIdentityInterceptor } from './wp-identity.interceptor';

@Module({
  controllers: [WpIdentityController],
  providers: [{ provide: APP_INTERCEPTOR, useClass: WpIdentityInterceptor }],
})
export class WpIdentityModule {}
