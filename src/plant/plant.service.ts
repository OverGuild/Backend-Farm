import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaClient, PlantStage } from '@prisma/client';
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

    await this.seedService.consumeSeed(userId, seedType as any);

    return this.prisma.plant.create({
      data: {
        landId,
        type: seedType,
        stage: PlantStage.SEED,
        plantedAt: new Date(),
        lastInteractedAt: new Date(),
        growthPoints: 0,
        stageThresholds: this.STAGE_THRESHOLDS,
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

    if (plant.stage === PlantStage.WILTED) {
      throw new BadRequestException('Cannot water wilted plant');
    }

    if (plant.wateredBy.includes(watererId)) {
      throw new BadRequestException('Already watered by this user today');
    }

    const growthGain = watererId === plant.land.userId ? 10 : 15;

    const updatedPlant = await this.prisma.plant.update({
      where: { id: plantId },
      data: {
        waterCount: { increment: 1 },
        growthPoints: { increment: growthGain },
        lastWateredAt: new Date(),
        wateredBy: { push: watererId },
        lastInteractedAt: new Date(),
      },
    });

    return this.checkAndUpgradeStage(updatedPlant);
  }

  async interactPlant(plantId: string, userId: string, action: 'visit' | 'social') {
    const plant = await this.prisma.plant.findUnique({
      where: { id: plantId },
      include: { land: true },
    });

    if (!plant || plant.land.userId !== userId) {
      throw new NotFoundException('Plant not found');
    }

    const growthGain = action === 'visit' ? 5 : 8;

    const updated = await this.prisma.plant.update({
      where: { id: plantId },
      data: {
        interactions: { increment: 1 },
        growthPoints: { increment: growthGain },
        lastInteractedAt: new Date(),
      },
    });

    return this.checkAndUpgradeStage(updated);
  }

  private async checkAndUpgradeStage(plant: any) {
    let newStage = plant.stage;

    if (plant.growthPoints >= this.STAGE_THRESHOLDS.FRUIT && plant.stage !== PlantStage.FRUIT) {
      newStage = PlantStage.FRUIT;
    } else if (plant.growthPoints >= this.STAGE_THRESHOLDS.BLOOM && plant.stage === PlantStage.SPROUT) {
      newStage = PlantStage.BLOOM;
    } else if (plant.growthPoints >= this.STAGE_THRESHOLDS.SPROUT && plant.stage === PlantStage.SEED) {
      newStage = PlantStage.SPROUT;
    }

    if (newStage !== plant.stage) {
      return this.prisma.plant.update({
        where: { id: plant.id },
        data: { 
          stage: newStage,
          isHarvestable: newStage === PlantStage.FRUIT,
        },
      });
    }

    return plant;
  }

  async harvestPlant(plantId: string, userId: string) {
    const plant = await this.prisma.plant.findUnique({
      where: { id: plantId },
      include: { land: true },
    });

    if (!plant || plant.land.userId !== userId) {
      throw new NotFoundException('Plant not found');
    }

    if (!plant.isHarvestable || plant.stage !== PlantStage.FRUIT) {
      throw new BadRequestException('Plant is not ready for harvest');
    }

    const fruitYield = Math.floor(3 + plant.waterCount * 0.5);

    await this.prisma.plant.update({
      where: { id: plantId },
      data: {
        harvestedAt: new Date(),
        fruitYield,
        isHarvestable: false,
      },
    });

    await this.prisma.plant.delete({ where: { id: plantId } });

    return { fruitYield, message: 'Harvest successful!' };
  }

  async checkWiltStatus() {
    const wiltThreshold = new Date(Date.now() - this.WILT_HOURS * 60 * 60 * 1000);

    return this.prisma.plant.updateMany({
      where: {
        lastInteractedAt: { lt: wiltThreshold },
        stage: { not: PlantStage.WILTED },
      },
      data: { stage: PlantStage.WILTED },
    });
  }
}