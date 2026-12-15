import 'reflect-metadata';
import 'dotenv/config';

import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureSecurity } from './common/security.js';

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
