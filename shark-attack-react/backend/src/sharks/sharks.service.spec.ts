import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { SharksService } from './sharks.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const mockShark = {
  id: 1,
  name: 'Great White Shark',
  image: 'https://example.com/great-white.jpg',
  size: 600,
  habitat: 'Temperate ocean',
  food: 'Fish and seals',
  uniqueFact: 'Can detect tiny electrical signals',
  isFavorite: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('SharksService', () => {
  let service: SharksService;
  let prisma: {
    shark: {
      findFirst: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
      aggregate: jest.Mock;
      groupBy: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      shark: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
        aggregate: jest.fn(),
        groupBy: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SharksService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<SharksService>(SharksService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a shark when name is unique', async () => {
    prisma.shark.findFirst.mockResolvedValue(null);
    prisma.shark.create.mockResolvedValue(mockShark);

    const result = await service.create({
      name: mockShark.name,
      image: mockShark.image,
      size: mockShark.size,
      habitat: mockShark.habitat,
      food: mockShark.food,
      uniqueFact: mockShark.uniqueFact,
      isFavorite: mockShark.isFavorite,
    });

    expect(result).toEqual(mockShark);
    expect(prisma.shark.create).toHaveBeenCalledTimes(1);
  });

  it('should throw ConflictException on duplicate shark name', async () => {
    prisma.shark.findFirst.mockResolvedValue(mockShark);

    await expect(
      service.create({
        name: 'great white shark',
        image: mockShark.image,
        size: mockShark.size,
        habitat: mockShark.habitat,
        food: mockShark.food,
        uniqueFact: mockShark.uniqueFact,
        isFavorite: mockShark.isFavorite,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should throw NotFoundException when shark is missing', async () => {
    prisma.shark.findUnique.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('should return shark stats', async () => {
    prisma.shark.count.mockResolvedValueOnce(3).mockResolvedValueOnce(2);
    prisma.shark.aggregate.mockResolvedValue({
      _avg: { size: 500 },
      _min: { size: 300 },
      _max: { size: 700 },
    });
    prisma.shark.groupBy.mockResolvedValue([
      { habitat: 'Ocean', _count: { id: 3 } },
    ]);

    const stats = await service.getStats();

    expect(stats).toEqual({
      totalSharks: 3,
      favoriteSharks: 2,
      nonFavoriteSharks: 1,
      sizeStats: { average: 500, min: 300, max: 700 },
      byHabitat: [{ habitat: 'Ocean', count: 3 }],
    });
  });

  it('should filter sharks using where conditions', async () => {
    prisma.shark.findMany.mockResolvedValue([mockShark]);

    const result = await service.filter({
      habitat: 'temperate',
      isFavorite: 'true',
      minSize: '500',
    });

    expect(result).toEqual([mockShark]);
    expect(prisma.shark.findMany).toHaveBeenCalledWith({
      where: {
        habitat: { contains: 'temperate', mode: 'insensitive' },
        isFavorite: true,
        size: { gte: 500 },
      },
      orderBy: { id: 'asc' },
    });
  });
});
