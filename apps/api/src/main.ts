/**
 * Điểm khởi động API DAYORA: nạp môi trường, đăng ký bảo mật và mở cổng HTTP.
 */

import 'reflect-metadata';
import 'dotenv/config';

import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureSecurity } from './common/security.js';

/**
 * Khởi tạo NestJS, đặt tiền tố /api và áp dụng cấu hình bảo mật trước khi tiếp nhận yêu cầu.
 */
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule,
    { bodyParser: false },
  );
app.set('trust proxy', 1);
  app.setGlobalPrefix('api');

  configureSecurity(
    app,
    process.env.NODE_ENV === 'production',
    process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  );

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
}

bootstrap().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
