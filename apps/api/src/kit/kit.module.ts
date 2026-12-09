
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { KitController } from './kit.controller';
import { KitService } from './kit.service';

@Module({
  imports: [PrismaModule],
  controllers: [KitController],
  providers: [KitService],
  exports: [KitService],
})
export class KitModule {}
