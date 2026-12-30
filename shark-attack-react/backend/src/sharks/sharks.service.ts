import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSharkDto } from './dto/create-shark.dto.js';
import { UpdateSharkDto } from './dto/update-shark.dto.js';

export interface FilterSharksParams {
  habitat?: string;
  isFavorite?: string;
  minSize?: string;
  search?: string;
}

@Injectable()
export class SharksService {
  constructor(private readonly prisma: PrismaService) {}

  // CREATE
  async create(createSharkDto: CreateSharkDto) {
    const duplicate = await this.prisma.shark.findFirst({
      where: {
        name: {
          equals: createSharkDto.name,
          mode: 'insensitive',
        },
      },
    });

    if (duplicate) {
      throw new ConflictException('Shark already exists');
    }

    return this.prisma.shark.create({
      data: createSharkDto,
    });
  }

  // READ ALL
  async findAll() {
    return this.prisma.shark.findMany({
      orderBy: { id: 'asc' },
    });
  }

  // READ ONE
  async findOne(id: number) {
    if (!Number.isInteger(id)) {
      throw new NotFoundException(`Shark with ID ${id} not found`);
    }

    const shark = await this.prisma.shark.findUnique({
      where: { id },
    });

    if (!shark) {
      throw new NotFoundException(`Shark with ID ${id} not found`);
    }

    return shark;
  }

  // UPDATE
  async update(id: number, updateSharkDto: UpdateSharkDto) {
    await this.findOne(id);

    const newName = updateSharkDto.name;

    if (newName !== undefined) {
      const duplicate = await this.prisma.shark.findFirst({
        where: {
          id: { not: id },
          name: {
            equals: newName,
            mode: 'insensitive',
          },
        },
      });

      if (duplicate) {
        throw new ConflictException('Shark name already exists');
      }
    }

    return this.prisma.shark.update({
      where: { id },
      data: updateSharkDto,
    });
  }

  // DELETE
  async remove(id: number) {
    const existingShark = await this.findOne(id);

    const deletedShark = await this.prisma.shark.delete({
      where: { id: existingShark.id },
    });

    return {
      message: 'Shark successfully deleted',
      data: deletedShark,
    };
  }

  // ADVANCED QUERY: FILTER (where)
  async filter(params: FilterSharksParams) {
    const where: Prisma.SharkWhereInput = {};

    if (params.habitat) {
      where.habitat = {
        contains: params.habitat,
        mode: 'insensitive',
      };
    }

    if (params.isFavorite === 'true') {
      where.isFavorite = true;
    } else if (params.isFavorite === 'false') {
      where.isFavorite = false;
    }

    if (params.minSize !== undefined && params.minSize !== '') {
      const parsedMinSize = Number(params.minSize);
      if (!Number.isNaN(parsedMinSize)) {
        where.size = { gte: parsedMinSize };
      }
    }

    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { habitat: { contains: params.search, mode: 'insensitive' } },
        { uniqueFact: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.shark.findMany({
      where,
      orderBy: { id: 'asc' },
    });
  }

  // ADVANCED QUERY: STATS (count, aggregate, groupBy)
  async getStats() {
    const [totalSharks, favoriteSharks, sizeAgg, byHabitat] =
      await Promise.all([
        this.prisma.shark.count(),
        this.prisma.shark.count({ where: { isFavorite: true } }),
        this.prisma.shark.aggregate({
          _avg: { size: true },
          _min: { size: true },
          _max: { size: true },
        }),
        this.prisma.shark.groupBy({
          by: ['habitat'],
          _count: { id: true },
          orderBy: { habitat: 'asc' },
        }),
      ]);

    return {
      totalSharks,
      favoriteSharks,
      nonFavoriteSharks: totalSharks - favoriteSharks,
      sizeStats: {
        average: sizeAgg._avg.size,
        min: sizeAgg._min.size,
        max: sizeAgg._max.size,
      },
      byHabitat: byHabitat.map((item) => ({
        habitat: item.habitat,
        count: item._count.id,
      })),
    };
  }
}
