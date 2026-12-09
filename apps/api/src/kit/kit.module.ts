
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { KitController } from './kit.controller';
import { KitService } from './kit.service';
import { KitAiService } from './kit-ai.service';

@Module({
  imports: [PrismaModule],
  controllers: [KitController],
  providers: [KitService, KitAiService],
  exports: [KitService],
})
export class KitModule {}
