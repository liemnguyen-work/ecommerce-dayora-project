
import {
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Post,
  Query,
  ValidationPipe,
  UseGuards,
} from '@nestjs/common';
import { IsIn, IsNotEmpty, IsString } from 'class-validator';
import { KitService } from './kit.service';
import { KitAiService } from './kit-ai.service';
import { KitAiRateLimitGuard } from './kit-ai-rate-limit.guard';
import { AdjustKitDto, BuildKitDto, KitAiChatDto, KitAiDto } from './kit.dto';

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
    @Inject(KitAiService) private readonly ai: KitAiService,
  ) {}

  @Post('ai-parse')
  @UseGuards(KitAiRateLimitGuard)
  parse(
    @Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) input: KitAiDto,
    @Headers('rndr-id') requestId?: string,
  ) {
    return this.ai.parse(input.text, requestId);
  }

  @Post('ai-chat')
  @UseGuards(KitAiRateLimitGuard)
  chat(@Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) input: KitAiChatDto) {
    return this.ai.chat(input);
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
