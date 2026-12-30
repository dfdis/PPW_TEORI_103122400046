import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { SharksController } from './sharks.controller.js';
import { SharksService } from './sharks.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('SharksController', () => {
  let controller: SharksController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SharksController],
      providers: [
        SharksService,
        { provide: PrismaService, useValue: {} },
        { provide: JwtService, useValue: { verifyAsync: jest.fn() } },
      ],
    }).compile();

    controller = module.get<SharksController>(SharksController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
