import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { SeedService } from '../seed/seed.service';

@Injectable()
export class PlantService {
  private readonly STAGE_THRESHOLDS = {
    SEED: 0,
    SPROUT: 100,
    BLOOM: 250,
    FRUIT: 500,
  };

  private readonly WILT_HOURS = 72;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly seedService: SeedService,
  ) {}

  async plantSeed(userId: string, landId: string, seedType: string) {
    const land = await this.prisma.land.findFirst({
      where: { id: landId, userId },
      include: { plant: true },
    });

    if (!land) {
      throw new NotFoundException('Land not found');
    }

    if (land.plant) {
      throw new BadRequestException('Land already has a plant');
    }

    await this.seedService.consumeSeed(userId, seedType);

    // Simple plant creation for MVP
    return this.prisma.plant.create({
      data: {
        landId,
        type: seedType,
        stage: 'SEED',
        plantedAt: new Date(),
        lastInteractedAt: new Date(),
        interactions: 0,
        githubCommits: 0,
        isGoldBranch: false,
      },
    });
  }

  async waterPlant(plantId: string, watererId: string) {
    const plant = await this.prisma.plant.findUnique({
      where: { id: plantId },
      include: { land: true },
    });

    if (!plant) {
      throw new NotFoundException('Plant not found');
    }

    if (plant.stage === 'DEAD') {
      throw new BadRequestException('Cannot water dead plant');
    }

    // Simple water logic for MVP
    const updatedPlant = await this.prisma.plant.update({
      where: { id: plantId },
      data: {
        interactions: { increment: 1 },
        lastInteractedAt: new Date(),
      },
    });

    return updatedPlant;
  }

  async interactPlant(plantId: string, userId: string, action: 'visit' | 'social') {
    const plant = await this.prisma.plant.findUnique({
      where: { id: plantId },
      include: { land: true },
    });

    if (!plant || plant.land.userId !== userId) {
      throw new NotFoundException('Plant not found');
    }

    // Simple interaction for MVP
    return this.prisma.plant.update({
      where: { id: plantId },
      data: {
        interactions: { increment: 1 },
        lastInteractedAt: new Date(),
      },
    });
  }

  async harvestPlant(plantId: string, userId: string) {
    // TODO: Implement harvest logic (need to add waterCount, harvestedAt, fruitYield, isHarvestable to schema)
    throw new BadRequestException('Harvest feature not yet implemented');
  }

  async checkWiltStatus() {
    const wiltThreshold = new Date(Date.now() - this.WILT_HOURS * 60 * 60 * 1000);

    // Mark plants as DEAD if not interacted for 72h
    return this.prisma.plant.updateMany({
      where: {
        lastInteractedAt: { lt: wiltThreshold },
        stage: { not: 'DEAD' },
      },
      data: { stage: 'DEAD' },
    });
  }
}