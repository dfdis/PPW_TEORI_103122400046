import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { SharksService } from './sharks.service.js';
import { SharksController } from './sharks.controller.js';
import { SharksAnalyticsController } from './sharks-analytics.controller.js';

@Module({
  imports: [PrismaModule],
  controllers: [SharksAnalyticsController, SharksController],
  providers: [SharksService],
})
export class SharksModule {}
