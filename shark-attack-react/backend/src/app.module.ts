import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { RateLimitGuard } from './common/rate-limit.guard.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SharksModule } from './sharks/sharks.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AiModule } from './ai/ai.module.js';

@Module({
  imports: [PrismaModule, AuthModule, SharksModule, AiModule],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
  ],
})
export class AppModule {}
