/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */


import {
  Body,
  Controller,
  Get,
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
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(
    @Inject(KitService)
    private readonly kit: KitService,
    @Inject(KitAiService) private readonly ai: KitAiService,
  ) {}

  /**
   * Tiếp nhận yêu cầu: kiểm tra đầu vào và giới hạn tần suất trước khi yêu cầu AI diễn giải chuyến
   * đi.
   */
  @Post('ai-parse')
  @UseGuards(KitAiRateLimitGuard)
  parse(@Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) input: KitAiDto) {
    return this.ai.parse(input.text, input.context);
  }

  /**
   * Tiếp nhận yêu cầu: tiếp nhận lượt trao đổi có ngữ cảnh và chuyển qua bộ xử lý AI.
   */
  @Post('ai-chat')
  @UseGuards(KitAiRateLimitGuard)
  chat(@Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) input: KitAiChatDto) {
    return this.ai.chat(input);
  }
  /**
   * Tiếp nhận yêu cầu: chuyển nhu cầu đã kiểm tra sang dịch vụ xây bộ theo quy tắc.
   */
  @Post('build')
  build(@Body() input: BuildKitDto) {
    return this.kit.build(input);
  }

  /**
   * Tiếp nhận yêu cầu: tính lại bộ từ các lựa chọn điều chỉnh bằng cùng nghiệp vụ xây bộ.
   */
  @Post('adjust')
  adjust(@Body() input: AdjustKitDto) {
    return this.kit.build(input);
  }

  /**
   * Tiếp nhận yêu cầu: lấy các lựa chọn thay thế đúng tình huống và công dụng.
   */
  @Get('options')
  options(@Query() query: KitOptionsDto) {
    return this.kit.options(query.scenario, query.ruleId);
  }
}
