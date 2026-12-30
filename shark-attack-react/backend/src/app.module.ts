import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { getThrottlerConfig } from './config/env.config.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SharksModule } from './sharks/sharks.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AiModule } from './ai/ai.module.js';

@Module({
  imports: [
    ThrottlerModule.forRoot([getThrottlerConfig()]),
    PrismaModule,
    AuthModule,
    SharksModule,
    AiModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
