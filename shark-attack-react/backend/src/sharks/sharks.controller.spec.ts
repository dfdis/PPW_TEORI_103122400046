import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { SharksController } from './sharks.controller';
import { SharksService } from './sharks.service';
import { PrismaService } from '../prisma/prisma.service';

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
