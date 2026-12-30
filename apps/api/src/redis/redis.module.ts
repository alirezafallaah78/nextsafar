import { Global, Module, Logger } from '@nestjs/common';
import Redis from 'ioredis';

export const REDIS = 'REDIS_CLIENT';

@Global()
@Module({
  providers: [
    {
      provide: REDIS,
      useFactory: () => {
        const r = new Redis({
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6380'),
          maxRetriesPerRequest: 2,
        });
        r.on('error', (e) => Logger.warn('Redis: ' + e.message, 'RedisModule'));
        return r;
      },
    },
  ],
  exports: [REDIS],
})
export class RedisModule {}
