import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'dayora-api',
      sha: process.env.RENDER_GIT_COMMIT?.slice(0, 7) ?? 'local',
    };
  }
}
