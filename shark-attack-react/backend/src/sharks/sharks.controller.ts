import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';

import { SharksService } from './sharks.service.js';
import { CreateSharkDto } from './dto/create-shark.dto.js';
import { UpdateSharkDto } from './dto/update-shark.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('sharks')
@UseGuards(JwtAuthGuard)
export class SharksController {
  constructor(private readonly sharksService: SharksService) {}

  // CREATE
  @Post()
  create(@Body() createSharkDto: CreateSharkDto) {
    return this.sharksService.create(createSharkDto);
  }

  // READ ALL
  @Get()
  findAll() {
    return this.sharksService.findAll();
  }

  // READ ONE
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.sharksService.findOne(Number(id));
  }

  // UPDATE
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateSharkDto: UpdateSharkDto) {
    return this.sharksService.update(Number(id), updateSharkDto);
  }

  // DELETE
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.sharksService.remove(Number(id));
  }
}
