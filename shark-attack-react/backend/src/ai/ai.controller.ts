import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { RateLimit } from '../common/rate-limit.guard.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { ExtractSharkDto } from './dto/extract-shark.dto.js';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('extract-shark')
  @HttpCode(HttpStatus.OK)
  @RateLimit({ limit: 10, ttl: 60000 })
  extractShark(@Body() extractSharkDto: ExtractSharkDto) {
    return this.aiService.extractSharkDraft(extractSharkDto.note);
  }
}
