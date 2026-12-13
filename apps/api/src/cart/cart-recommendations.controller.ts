import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth.guard.js';
import { CatalogService } from '../catalog/catalog.service.js';

@Controller('cart/recommendations')
@UseGuards(JwtAuthGuard)
export class CartRecommendationsController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  get(@Req() req: { user: { id: string } }) {
    return this.catalog.recommendationsForCart(req.user.id);
  }
}
