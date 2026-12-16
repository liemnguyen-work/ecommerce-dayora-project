/**
 * API kiểm tra dịch vụ và nhận diện phiên bản triển khai.
 */

import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  /**
   * Trả trạng thái dịch vụ và SHA triển khai. Endpoint này không tự thực hiện một truy vấn nghiệp
   * vụ.
   */
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'dayora-api',
      sha: process.env.RENDER_GIT_COMMIT?.slice(0, 7) ?? 'local',
    };
  }
}
