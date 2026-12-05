import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';

import {
  JwtAuthGuard,
  RolesGuard,
  Roles,
  type AuthRequest,
} from '../auth/auth.guard.js';

import {
  CreateRuleSetDto,
  UpdateRuleSetDto,
} from './admin-rulesets.dto.js';

import {
  AdminRuleSetsService,
} from './admin-rulesets.service.js';

@Controller('admin/rulesets')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminRuleSetsController {
  constructor(
    @Inject(AdminRuleSetsService)
    private readonly service: AdminRuleSetsService,
  ) {}

  @Get()
  list() {
    return this.service.list();
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.service.detail(id);
  }

  @Post()
  create(
    @Body() dto: CreateRuleSetDto,
    @Req() req: AuthRequest,
  ) {
    return this.service.create(
      dto,
      this.getActorId(req),
    );
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateRuleSetDto,
    @Req() req: AuthRequest,
  ) {
    return this.service.update(
      id,
      dto,
      this.getActorId(req),
    );
  }

  @Post(':id/publish')
  publish(
    @Param('id') id: string,
    @Req() req: AuthRequest,
  ) {
    return this.service.publish(
      id,
      this.getActorId(req),
    );
  }

  private getActorId(req: AuthRequest): string {
    if (!req.user) {
      throw new UnauthorizedException(
        'Phiên đăng nhập không hợp lệ',
      );
    }

    return req.user.id;
  }
}
