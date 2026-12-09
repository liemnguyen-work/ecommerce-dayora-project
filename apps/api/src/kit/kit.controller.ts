
import {
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Query,
  ServiceUnavailableException,
  ValidationPipe,
} from '@nestjs/common';
import { IsIn, IsNotEmpty, IsString } from 'class-validator';
import { KitService } from './kit.service';
import { AdjustKitDto, BuildKitDto, KitAiDto } from './kit.dto';

export class KitOptionsDto {
  @IsIn(['PICNIC', 'DATE', 'BEACH'])
  scenario!: string;

  @IsString()
  @IsNotEmpty()
  ruleId!: string;
}

@Controller('kits')
export class KitController {
  constructor(
    @Inject(KitService)
    private readonly kit: KitService,
  ) {}

  @Post('ai-parse')
  parse(@Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) input: KitAiDto) {
    void input;
    throw new ServiceUnavailableException('AI feature is not configured');
  }

  @Post('build')
  build(@Body() input: BuildKitDto) {
    return this.kit.build(input);
  }

  @Post('adjust')
  adjust(@Body() input: AdjustKitDto) {
    return this.kit.build(input);
  }

  @Get('options')
  options(@Query() query: KitOptionsDto) {
    return this.kit.options(query.scenario, query.ruleId);
  }
}
