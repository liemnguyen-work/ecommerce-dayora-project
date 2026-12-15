import { Controller, Get, Inject, Param } from '@nestjs/common';
import { PromotionsService } from './promotions.service.js';

@Controller('promotions')
export class PromotionsController {
  constructor(@Inject(PromotionsService) private readonly promotions: PromotionsService) {}

  @Get(':id')
  detail(@Param('id') id: string) { return this.promotions.detail(id); }

  @Get()
  list() {
    return this.promotions.list();
  }
}
