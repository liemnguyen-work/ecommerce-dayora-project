/**
 * Chuẩn hóa lỗi trả về để không lộ chi tiết nội bộ của máy chủ.
 */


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

  /**
   * Phân loại lỗi HTTP và lỗi phân tích JSON, trả thông báo an toàn thay vì đưa nguyên lỗi hệ thống
   * ra trình duyệt.
   */
  catch(error: unknown, host: ArgumentsHost): void {
    const response = host
      .switchToHttp()
      .getResponse<Response>();

    const parserError = error as {
      type?: string;
    } | null;

    // Xử lý lỗi JSON trực tiếp từ body-parser.
    if (parserError?.type === 'entity.parse.failed') {
      response.status(400).json({
        statusCode: 400,
        message: 'JSON không hợp lệ',
      });

      return;
    }

    if (parserError?.type === 'entity.too.large') {
      response.status(413).json({
        statusCode: 413,
        message: 'Dữ liệu gửi lên quá lớn',
      });

      return;
    }

    if (error instanceof HttpException) {
      const status = error.getStatus();
      const body = error.getResponse();

      const message =
        typeof body === 'string'
          ? body
          : (body as { message?: unknown }).message;

      // NestJS có thể chuyển lỗi phân tích dữ liệu thành
      // BadRequestException trước khi gọi bộ lọc ngoại lệ.
      if (
        status === 400 &&
        typeof message === 'string' &&
        (
          /JSON at position/i.test(message) ||
          /Unexpected end of JSON input/i.test(message) ||
          /is not valid JSON/i.test(message) ||
          /Unexpected token.*JSON/i.test(message) ||
          /Unexpected non-whitespace character after JSON/i.test(message)
        )
      ) {
        response.status(400).json({
          statusCode: 400,
          message: 'JSON không hợp lệ',
        });

        return;
      }

      if (status < 500) {
        response.status(status).json(
          typeof body === 'string'
            ? { statusCode: status, message: body }
            : body,
        );

        return;
      }
    }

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
