import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SharksService } from './sharks.service';
import { SharksController } from './sharks.controller';
import { SharksAnalyticsController } from './sharks-analytics.controller';

@Module({
  imports: [PrismaModule],
  controllers: [SharksAnalyticsController, SharksController],
  providers: [SharksService],
})
export class SharksModule {}
