import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AssignSeedDto } from "./dto/assign-seed.dto";
import { EventEmitter2 } from "@nestjs/event-emitter";

@Injectable()
export class LandService {
  private readonly logger = new Logger(LandService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2
  ) { }

  /**
   * Get user's land by wallet address
   * Creates default land if it doesn't exist
   */
  async getLand(walletAddress: string) {
    const wallet = walletAddress.toLowerCase();

    // Find user by wallet
    const user = await this.prisma.user.findUnique({
      where: { walletAddress: wallet },
      include: {
        lands: {
          include: { plant: true },
          orderBy: { plotIndex: "asc" },
        },
      },
    });

    if (!user) {
      throw new NotFoundException("User not found. Please register first.");
    }

    // Return first land (plot 0) for backward compatibility
    const land = user.lands[0];

    if (!land) {
      throw new NotFoundException("No land found for this user");
    }

    // Transform to legacy format for backward compatibility
    return {
      id: land.id,
      wallet_address: user.walletAddress,
      plot_index: land.plotIndex,
      soil_quality: land.soilQuality,
      seed_type: land.plant?.type || null,
      growth_stage: this.mapPlantStageToGrowthStage(land.plant?.stage),
      growth_points: land.plant?.interactions || 0,
      task_status: {},
      planted_at: land.plant?.plantedAt?.toISOString() || null,
      last_progress_at: land.plant?.lastInteractedAt?.toISOString() || null,
      ready_at: land.plant?.isHarvestable ? new Date().toISOString() : null,
      bounty_claimed_at: null,
      metadata: {},
      created_at: land.createdAt.toISOString(),
      updated_at: land.updatedAt.toISOString(),
    };
  }

  /**
   * Assign seed to land (legacy endpoint - prefer using POST /plant/plant instead)
   * @deprecated Use POST /plant/plant for new features
   */
  async assignSeed(dto: AssignSeedDto) {
    const wallet = dto.walletAddress.toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { walletAddress: wallet },
      include: {
        lands: {
          include: { plant: true },
          orderBy: { plotIndex: "asc" },
          take: 1,
        },
      },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const land = user.lands[0];
    if (!land) {
      throw new NotFoundException("No land found for this user");
    }

    if (land.plant) {
      throw new BadRequestException(
        "Land already has a plant. Harvest it first!",
      );
    }

    // ✅ Only allow new plant types
    const allowedTypes = ["ALGAE", "MUSHROOM", "TREE"];
    if (!allowedTypes.includes(dto.seedType)) {
      throw new BadRequestException(
        `Invalid seed type. Must be one of: ${allowedTypes.join(", ")}`
      );
    }

    const now = new Date();
    const plant = await this.prisma.plant.create({
      data: {
        landId: land.id,
        type: dto.seedType,
        stage: "DIGGING",
        plantedAt: now,
        lastInteractedAt: now,
        diggingStartedAt: now,
        diggingDuration: this.getDiggingDuration(dto.seedType),
        growingDuration: this.getGrowingDuration(dto.seedType),
        diggingCompleted: false,
        interactions: 0,
        waterCount: 0,
        githubCommits: 0,
        isGoldBranch: false,
      },
    });

    this.eventEmitter.emit("land.updated", {
      userId: user.id,
      land: {
        ...land,
        plant: plant,
      }
    });

    return {
      id: land.id,
      wallet_address: user.walletAddress,
      plot_index: land.plotIndex,
      soil_quality: land.soilQuality,
      seed_type: plant.type,
      growth_stage: "seeded",
      growth_points: 0,
      task_status: {},
      planted_at: plant.plantedAt.toISOString(),
      last_progress_at: plant.lastInteractedAt.toISOString(),
      ready_at: null,
      bounty_claimed_at: null,
      metadata: {},
      created_at: land.createdAt.toISOString(),
      updated_at: land.updatedAt.toISOString(),
    };
  }

  private mapPlantStageToGrowthStage(stage?: string): string {
    if (!stage) return "empty";

    const stageMap: Record<string, string> = {
      DIGGING: "seeded",
      GROWING: "sprout",
      MATURE: "fruit",
      HARVESTED: "harvested",
    };

    return stageMap[stage] || "empty";
  }

  private getDiggingDuration(seedType: string): number {
    const durations: Record<string, number> = {
      ALGAE: 1,
      MUSHROOM: 10,
      TREE: 72,
    };
    return durations[seedType] || 1;
  }

  private getGrowingDuration(seedType: string): number {
    const durations: Record<string, number> = {
      ALGAE: 12,
      MUSHROOM: 72,
      TREE: 720,
    };
    return durations[seedType] || 12;
  }
  /**
   * Unlock a specific land slot for a user
   * Centralized logic for land validation and creation
   */
  async unlockLandSlot(userId: string, slotIndex: number, tx?: any) {
    const prisma = tx || this.prisma;

    // Validate plotIndex is not negative
    if (slotIndex < 0) {
      throw new BadRequestException("Invalid plot index");
    }

    // Check if plot already exists
    const existingPlot = await prisma.land.findFirst({
      where: {
        userId,
        plotIndex: slotIndex,
      },
    });

    if (existingPlot) {
      throw new BadRequestException(
        `Land plot ${slotIndex} already owned`
      );
    }

    // Verify sequential purchase (Recommended)
    // Ensure user has the previous plot (slotIndex - 1)
    if (slotIndex > 0) {
      const prevPlot = await prisma.land.findFirst({
        where: { userId, plotIndex: slotIndex - 1 }
      });
      if (!prevPlot) {
        throw new BadRequestException(`You must unlock the previous land slot first (Slot ${slotIndex}).`);
      }
    }

    // Create new land
    const newLand = await prisma.land.create({
      data: {
        userId,
        plotIndex: slotIndex,
        soilQuality: { fertility: 50, hydration: 50 },
      },
    });

    this.logger.log(`Land slot ${slotIndex} unlocked for user ${userId}`);

    // Emit event (only if not in tx or handle appropriately? 
    // Usually services emit events. If we are in tx, we might want to defer, 
    // but EventEmitter is sync usually unless configured async. 
    // For safety, let the caller handle complex event chains involving currency updates, 
    // or just emit here for the land update part.)
    if (!tx) {
      this.eventEmitter.emit("land.updated", {
        userId,
        land: newLand,
      });
    }

    return newLand;
  }
}
