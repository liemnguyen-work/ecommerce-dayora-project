import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';

import type { Response } from 'express';

@Catch()
export class SafeExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(
    SafeExceptionFilter.name,
  );

  catch(error: unknown, host: ArgumentsHost): void {
    const response = host
      .switchToHttp()
      .getResponse<Response>();

    if (error instanceof HttpException) {
      const status = error.getStatus();

      if (status < 500) {
        const body = error.getResponse();

        response.status(status).json(
          typeof body === 'string'
            ? { statusCode: status, message: body }
            : body,
        );

        return;
      }
    }

    const parserError = error as {
      type?: string;
    } | null;

    if (parserError?.type === 'entity.too.large') {
      response.status(413).json({
        statusCode: 413,
        message: 'Dữ liệu gửi lên quá lớn',
      });

      return;
    }

    // TODO: Xử lý entity.parse.failed tương tự đoạn trên.
    // Trả status 400, message 'JSON không hợp lệ'.

    this.logger.error(
      error instanceof Error
        ? error.stack
        : String(error),
    );

    response.status(500).json({
      statusCode: 500,
      message: 'Lỗi máy chủ',
    });
  }
}
