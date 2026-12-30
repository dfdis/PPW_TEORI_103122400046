import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { SharksService } from './sharks.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('sharks')
@UseGuards(JwtAuthGuard)
export class SharksAnalyticsController {
  constructor(private readonly sharksService: SharksService) {}

  // STATISTIK (count, aggregate, groupBy)
  @Get('stats')
  getStats() {
    return this.sharksService.getStats();
  }

  // FILTER DATA (where)
  @Get('filter')
  filter(
    @Query('habitat') habitat?: string,
    @Query('isFavorite') isFavorite?: string,
    @Query('minSize') minSize?: string,
    @Query('search') search?: string,
  ) {
    return this.sharksService.filter({
      habitat,
      isFavorite,
      minSize,
      search,
    });
  }
}
