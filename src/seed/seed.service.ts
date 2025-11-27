import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaClient, SeedType, SeedRarity } from '@prisma/client';

@Injectable()
export class SeedService {
  constructor(private readonly prisma: PrismaClient) {}

  async getUserSeeds(userId: string) {
    return this.prisma.seed.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addSeed(userId: string, type: SeedType, rarity: SeedRarity = SeedRarity.COMMON) {
    const existingSeed = await this.prisma.seed.findFirst({
      where: { userId, type, rarity },
    });

    if (existingSeed) {
      return this.prisma.seed.update({
        where: { id: existingSeed.id },
        data: { quantity: { increment: 1 } },
      });
    }

    return this.prisma.seed.create({
      data: { userId, type, rarity, quantity: 1 },
    });
  }

  async consumeSeed(userId: string, type: SeedType) {
    const seed = await this.prisma.seed.findFirst({
      where: { userId, type, quantity: { gt: 0 } },
    });

    if (!seed) {
      throw new NotFoundException(`No ${type} seed available`);
    }

    if (seed.quantity === 1) {
      await this.prisma.seed.delete({ where: { id: seed.id } });
      return null;
    }

    return this.prisma.seed.update({
      where: { id: seed.id },
      data: { quantity: { decrement: 1 } },
    });
  }

  async getSeedInfo(type: SeedType, rarity: SeedRarity) {
    const rarityMultiplier = {
      [SeedRarity.COMMON]: 1,
      [SeedRarity.RARE]: 1.5,
      [SeedRarity.EPIC]: 2,
      [SeedRarity.LEGENDARY]: 3,
    };

    const baseYield = { SOCIAL: 5, TECH: 7, CREATIVE: 6, BUSINESS: 8 };

    return {
      type,
      rarity,
      expectedYield: Math.floor(baseYield[type] * rarityMultiplier[rarity]),
      growthDuration: '24-72h',
      description: `A ${rarity.toLowerCase()} ${type.toLowerCase()} seed`,
    };
  }
}