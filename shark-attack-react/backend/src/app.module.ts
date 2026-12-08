import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { SharksModule } from './sharks/sharks.module';

@Module({
  imports: [PrismaModule, SharksModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
