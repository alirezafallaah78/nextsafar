import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as path from 'path';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  // افزایش محدودیت حجم body برای پشتیبانی از آپلود base64 تصاویر
  // 5MB برای تصاویر پروفایل و سایر آپلودهای کوچک
  app.use(
    require('express').json({ limit: '5mb' }),
  );
  app.use(
    require('express').urlencoded({ limit: '5mb', extended: true }),
  );

  // Global prefix
  app.setGlobalPrefix('api/v1');
  app.useStaticAssets(path.join(process.cwd(), 'uploads'), { prefix: '/uploads' });

  // CORS - تنظیم کامل برای Admin Panel
  // امنیت هدرها + فشرده‌سازی پاسخ (CSP بعداً جداگانه تنظیم شود)
  app.use(require('helmet')({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(require('compression')());

  app.enableCors({
    origin: [
      'http://localhost:3001',
      'http://localhost:8080',
      'http://localhost:8080',
      'http://localhost:3000',
      'http://127.0.0.1:3001',
      'http://localhost:3002',
    ],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    credentials: true,
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // Validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const port = process.env.PORT || 3000;
  
  await app.listen(port);
  console.log(`🚀 Application running on: http://localhost:${port}/api/v1`);
  console.log(`✅ CORS enabled for: http://localhost:3001`);
}

bootstrap();
