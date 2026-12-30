import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './bootstrap.js';
import { getHost, getPort } from './config/env.config.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);

  if (process.env.VERCEL) {
    await app.listen(getPort());
  } else {
    await app.listen(getPort(), getHost());
  }
}
void bootstrap();
