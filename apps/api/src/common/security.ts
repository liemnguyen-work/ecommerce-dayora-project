/**
 * Cấu hình kiểm tra đầu vào, header bảo mật, CORS và giới hạn dung lượng yêu cầu.
 */

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import {
  json,
  urlencoded,
  type Request,
  type Response,
  type NextFunction,
} from 'express';
import { SafeExceptionFilter } from './safe-exception.filter.js';
/**
 * Áp dụng ValidationPipe, bộ lọc lỗi an toàn và danh sách origin được phép gửi cookie, đồng thời
 * giới hạn phần thân yêu cầu.
 */
export function configureSecurity(
  app: INestApplication,
  production: boolean,
  webOrigin: string,
): void {
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new SafeExceptionFilter());
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
res.setHeader('X-Frame-Options', 'DENY');
res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
    if (production) {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains',
      );
    }

    next();
  });

  const origins = webOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '' && origin !== '*');

  app.enableCors({
    origin: origins,
    credentials: true,
  });

  app.use(json({ limit: '100kb' }));

  app.use(
    urlencoded({
      extended: false,
      limit: '100kb',
    }),
  );
}
