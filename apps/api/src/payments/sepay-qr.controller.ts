import { Controller, Inject, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth.guard.js';
import { SepayQrService } from './sepay-qr.service.js';

@Controller('payments/sepay')
export class SepayQrController {
  constructor(@Inject(SepayQrService) private readonly service: SepayQrService) {}

  @Post(':orderId')
  @UseGuards(JwtAuthGuard)
  create(@Req() req: { user: { id: string } }, @Param('orderId') orderId: string) {
    return this.service.create(req.user.id, orderId);
  }
}
