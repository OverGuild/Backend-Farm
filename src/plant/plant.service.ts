import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
  Inject,
  forwardRef,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Cron, CronExpression } from "@nestjs/schedule";
import { SeedService } from "../seed/seed.service";
import { MissionService } from "../mission/mission.service";
import { SoulboundTokenService } from "../soulbound-token/soulbound-token.service";
import { InventoryService } from "../inventory/inventory.service";
import { LandRepository } from "../land/land.repository";
import { PlantRepository } from "./plant.repository";
import { UserRepository } from "../user/user.repository";
import {
  PLANT_CONFIGS,
  PLANT_CONSTANTS,
} from "../common/constants/game-config.constant";
import { ITEM_TYPES } from "../inventory/constants/item-types";
import { InventoryLocation } from "../inventory/constants/inventory-locations";
import { EventEmitter2 } from "@nestjs/event-emitter";

@Injectable()
export class PlantService {
  private readonly logger = new Logger(PlantService.name);

  constructor(
    private readonly landRepo: LandRepository,
    private readonly plantRepo: PlantRepository,
    private readonly userRepo: UserRepository,
    private readonly seedService: SeedService,
    @Inject(forwardRef(() => MissionService))
    private readonly missionService: MissionService,
    @Inject(forwardRef(() => SoulboundTokenService))
    private readonly soulboundTokenService: SoulboundTokenService,
    @Inject(forwardRef(() => InventoryService))
    private readonly inventoryService: InventoryService,
    private readonly eventEmitter: EventEmitter2,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Plant a seed - starts in DIGGING phase
   */
  async plantSeed(userId: string, landId: string, seedType: string) {
    const config = PLANT_CONFIGS[seedType];
    if (!config) {
      throw new BadRequestException(
        `Invalid seed type. Must be one of: ALGAE, MUSHROOM, TREE`,
      );
    }

    const land = (await this.landRepo.findLandById(landId, userId, {
      plant: true,
    })) as any;

    if (!land) {
      throw new NotFoundException("Land not found or does not belong to you");
    }

    if (land.plant) {
      throw new BadRequestException(
        "This land already has a plant. Harvest it first!",
      );
    }

    await this.seedService.consumeSeed(userId, seedType);

    const now = new Date();
    // Set lastInteractedAt to (now - cooldown) to bypass first water cooldown
    const initialLastInteracted = new Date(
      now.getTime() - PLANT_CONSTANTS.WATER_COOLDOWN_HOURS * 60 * 60 * 1000,
    );

    const plant = await this.plantRepo.create(
      {
        landId,
        type: seedType,
        stage: "DIGGING",
        plantedAt: now,
        lastInteractedAt: initialLastInteracted,
        diggingStartedAt: now,
        diggingDuration: config.diggingHours,
        growingDuration: config.growingHours,
        diggingCompleted: false,
        interactions: 0,
        waterCount: 0,
        waterBalance: PLANT_CONSTANTS.WILT_HOURS, // Start with full health (48h)
      },
      { land: true },
    );

    this.logger.log(
      `User ${userId} planted ${seedType} on land ${landId}. First water available immediately.`,
    );

    // Fire and forget side effects
    this.soulboundTokenService
      .checkAndIssueBadges(userId)
      .catch((err) => this.logger.error(`Badge check failed: ${err.message}`));

    // REFERRAL BONUS CHECK
    if (seedType === "ALGAE") {
      this.handleReferralBonus(userId).catch((err) =>
        this.logger.error(`Referral bonus failed: ${err.message}`),
      );
    }

    this.eventEmitter.emit("land.updated", {
      userId,
      land: {
        ...land,
        plant: plant,
      },
    });

    return {
      plant: {
        id: plant.id,
        type: plant.type,
        stage: plant.stage,
        plantedAt: plant.plantedAt,
      },
      message: `🌱 Successfully planted ${config.nameVi}! You can water it immediately.`,
      phase: "DIGGING",
      diggingTime: `${config.diggingHours}h`, // Mầm duration
      growingTime: `${config.growingHours}h`, // Remaining growth
      totalTime: `${config.totalHours}h`, // Total time to harvest
      canWaterNow: true,
      note: "💧 Water now to start growth tracking!",
    };
  }

  private async handleReferralBonus(userId: string) {
    const user = (await this.userRepo.findById(userId, {
      id: true,
      createdAt: true,
      referrerId: true,
    })) as any;

    if (user && user.referrerId) {
      const nowMs = new Date().getTime();
      const joinedMs = user.createdAt.getTime();
      const hoursSinceJoin = (nowMs - joinedMs) / (1000 * 60 * 60);

      if (hoursSinceJoin <= 72) {
        await this.inventoryService.addItem(user.referrerId, {
          itemType: ITEM_TYPES.WATER,
          amount: 5,
        });
        this.logger.log(
          `Referral Bonus: User ${userId} planted Algae. Sent 5 Water to referrer ${user.referrerId}`,
        );
      }
    }
  }

  /**
   * Water a plant (Consumes 1 WATER item = +3 Growth Hours)
   */
  async waterPlant(plantId: string, watererId: string) {
    // Transactional Water Plant
    return this.prisma.$transaction(async (tx) => {
      // 1. Fetch Plant (with lock if possible, but standard tx is okay for now)
      // Note: We need to use the tx repo to fetch to ensure we see consistent state if we were doing more complex logic,
      // but here we just need to fetch it to check conditions.
      // Ideally we lock the row: SELECT ... FOR UPDATE. Prisma supports this via raw query or simple transaction isolation.
      // For now, let's rely on atomic update constraints.

      const plant = (await this.plantRepo.findById(
        plantId,
        { land: true },
        tx,
      )) as any;

      if (!plant) {
        throw new NotFoundException("Plant not found");
      }

      const config = PLANT_CONFIGS[plant.type] || PLANT_CONFIGS.ALGAE;

      // Check Maturity / Dead
      if (
        plant.stage === "MATURE" ||
        plant.activeGrowthHours >= config.totalHours
      ) {
        throw new BadRequestException(
          "This plant is fully grown and ready to harvest!",
        );
      }

      if (plant.stage === "DEAD") {
        throw new BadRequestException(
          "This plant has died. You must clear the land to plant again.",
        );
      }

      const WATER_VALUE_HOURS = 3;
      const MAX_WATER_HOURS =
        (config.waterCapacityDrops || 3) * WATER_VALUE_HOURS;

      if (plant.waterBalance + WATER_VALUE_HOURS > MAX_WATER_HOURS) {
        throw new BadRequestException(
          `Plant is fully hydrated! (Max ${config.waterCapacityDrops} drops).`,
        );
      }

      // 2. Remove Water (Atomic Check & Deduct)
      // If user doesn't have water, this throws BadRequestException, rolling back transaction.
      // We pass 'tx' to ensure it's part of this same atomic operation.
      // We REMOVED the redundant 'hasItemAmount' check.
      await this.inventoryService.removeItem(
        watererId,
        {
          itemType: ITEM_TYPES.WATER,
          amount: 1,
          location: InventoryLocation.TOOLS,
        },
        tx,
      );

      // 3. Update Plant (Atomic Increment)
      const newWaterBalance = plant.waterBalance + WATER_VALUE_HOURS;

      const updatedPlant = await this.plantRepo.update(
        plantId,
        {
          waterBalance: { increment: WATER_VALUE_HOURS }, // Atomic increment
          waterCount: { increment: 1 },
          interactions: { increment: 1 },
          witheredAt: null,
          lastInteractedAt: new Date(),
          lastWateredAt: new Date(),
        },
        { land: true },
        tx,
      );

      // 4. Fire side effects (outside transaction or effectively delayed)
      // These are non-blocking usually.
      this.missionService
        .trackPlantWater(watererId)
        .catch((error) =>
          this.logger.error(`Failed to track water mission: ${error.message}`),
        );

      this.logger.log(
        `User ${watererId} watered plant ${plantId} (${plant.type}).`,
      );

      this.eventEmitter.emit("plant.updated", {
        userId: watererId,
        plant: updatedPlant,
      });

      return {
        plant: updatedPlant,
        message: `💧 Added 3 hours of hydration! (Balance: ${newWaterBalance}/${MAX_WATER_HOURS}h)`,
        waterBalance: newWaterBalance,
        withered: false,
      };
    });
  }

  /**
   * Get user's garden with detailed plant info
   */
  async getGarden(userId: string) {
    const lands = (await this.landRepo.findLandsByUserId(userId, {
      plant: true,
    })) as any[];
    const now = new Date();

    return lands.map((land) => {
      if (!land.plant) {
        return {
          landId: land.id,
          plotIndex: land.plotIndex,
          soilQuality: land.soilQuality,
          plant: null,
          status: "EMPTY",
          message: "🌱 This land is ready for planting!",
        };
      }

      const plant = land.plant;
      const config = PLANT_CONFIGS[plant.type] || PLANT_CONFIGS.ALGAE;

      // Hydration Logic:
      // waterBalance IS the hours remaining until death.
      // If waterBalance <= 0, the plant is effectively dead (or will be processed as dead by cron).
      const waterBalance = plant.waterBalance;
      const isDead = plant.stage === "DEAD";
      const hoursToDeath = Math.max(0, waterBalance);
      
      // We no longer use "Withering" buffer. 0 Water = Dead.
      const isWithering = false;

      // Growth Logic (Wall-Clock):
      // Calculate age based on real time elapsed since planting.
      const nowMs = now.getTime();
      const plantedMs = new Date(plant.plantedAt).getTime();
      // If dead, freeze growth at current stored value (or calculated at death time if we tracked it)
      // For now, if dead, use stored activeGrowthHours. If alive, recalculate from wall clock.
      const activeGrowthHours = isDead
        ? plant.activeGrowthHours
        : Math.floor((nowMs - plantedMs) / (1000 * 60 * 60));

      const totalHoursNeeded = config.totalHours;
      const progress = Math.min(
        100,
        Math.floor((activeGrowthHours / totalHoursNeeded) * 100),
      );
      const hoursRemaining = Math.max(0, totalHoursNeeded - activeGrowthHours);
      const currentStageInfo =
        config.stages[plant.stage] || Object.values(config.stages)[0];

      return {
        landId: land.id,
        plotIndex: land.plotIndex,
        soilQuality: land.soilQuality,
        plant: {
          id: plant.id,
          type: plant.type,
          typeName: config.nameVi,
          stage: plant.stage,
          stageName: currentStageInfo ? currentStageInfo.nameVi : plant.stage,
          plantedAt: plant.plantedAt.toISOString(),
          lastWateredAt: plant.lastWateredAt
            ? plant.lastWateredAt.toISOString()
            : null,
          waterBalance: plant.waterBalance,
        },
        hydration: {
          status: isDead ? "DEAD" : "HEALTHY",
          waterBalance: plant.waterBalance,
          message: isDead
            ? "☠️ Plant died."
            : `💧 Hydrated.`,
          isDead,
          isWithering,
          hoursToDeath: isDead ? 0 : hoursToDeath,
        },
        growth: {
          activeGrowthHours,
          totalHoursNeeded,
          progress,
          hoursRemaining,
          currentStage: plant.stage,
        },
        status:
          plant.stage === "MATURE"
            ? "READY_TO_HARVEST"
            : isDead
              ? "DEAD"
              : "GROWING",
      };
    });
  }

  /**
   * Harvest mature plant
   */
  async harvestPlant(plantId: string, userId: string) {
    const plant = (await this.plantRepo.findById(plantId, {
      land: true,
    })) as any;

    if (!plant) {
      throw new NotFoundException("Plant not found");
    }

    if (plant.land.userId !== userId) {
      throw new BadRequestException("You can only harvest your own plants");
    }

    const config = PLANT_CONFIGS[plant.type] || PLANT_CONFIGS.ALGAE;
    const isReady =
      plant.stage === "MATURE" || plant.activeGrowthHours >= config.totalHours;

    if (!isReady) {
      const hoursRemaining = Math.max(
        0,
        config.totalHours - plant.activeGrowthHours,
      );
      throw new BadRequestException(
        `Plant not ready. Needs ~${hoursRemaining} hours.`,
      );
    }

    const baseYield = config.baseYield;
    const bonusYield = Math.floor(plant.interactions / 5);
    const totalYield = baseYield + bonusYield;

    let fruitItemType: string = ITEM_TYPES.FRUIT;
    switch (plant.type) {
      case "ALGAE":
        fruitItemType = ITEM_TYPES.FRUIT_ALGAE;
        break;
      case "MUSHROOM":
        fruitItemType = ITEM_TYPES.FRUIT_MUSHROOM;
        break;
      case "TREE":
        fruitItemType = ITEM_TYPES.FRUIT_TREE;
        break;
      default:
        this.logger.warn(`Unknown plant type ${plant.type}`);
    }

    await this.inventoryService.addItem(userId, {
      itemType: fruitItemType,
      amount: totalYield,
      location: InventoryLocation.BACKPACK,
    });

    await this.plantRepo.delete(plantId);

    // Fire and forget side effects
    this.missionService
      .trackFruitHarvest(userId)
      .catch((err) =>
        this.logger.error(`Track harvest failed: ${err.message}`),
      );
    this.soulboundTokenService
      .checkAndIssueBadges(userId)
      .catch((err) => this.logger.error(`Badge check failed: ${err.message}`));

    this.logger.log(
      `User ${userId} harvested plant ${plantId} (${plant.type}), received ${totalYield} generic fruits`,
    );

    this.eventEmitter.emit("land.updated", {
      userId,
      land: { ...plant.land, plant: null },
    });

    return {
      success: true,
      harvest: {
        fruitYield: totalYield,
        baseYield,
        bonusYield,
        plantType: plant.type,
      },
      message: `🎉 Harvested ${totalYield} ${config.nameVi}!`,
    };
  }

  async getLandById(landId: string, userId: string) {
    const land = (await this.landRepo.findLandById(landId, userId, {
      plant: true,
    })) as any;
    if (!land) throw new NotFoundException("Land not found");
    return land;
  }

  async clearLand(landId: string, userId: string) {
    const land = (await this.landRepo.findLandById(landId, userId, {
      plant: true,
    })) as any;
    if (!land) throw new NotFoundException("Land not found");
    if (!land.plant) throw new BadRequestException("Land is empty");

    await this.plantRepo.delete(land.plant.id);
    this.eventEmitter.emit("land.updated", {
      userId,
      land: { ...land, plant: null },
    });

    return {
      success: true,
      message: `Cleared land.`,
    };
  }

  async getUserLands(userId: string) {
    const lands = (await this.landRepo.findLandsByUserId(userId, {
      plant: true,
    })) as any[];
    return { lands };
  }

  /**
   * Interact with plant (legacy)
   * @deprecated
   */
  async interactPlant(plantId: string, userId: string, action: string) {
    this.logger.warn(`Legacy interactPlant called. Use waterPlant instead.`);
    if (action === "visit" || action === "social") {
      return this.waterPlant(plantId, userId);
    }
    throw new BadRequestException(`Unknown interaction action: ${action}`);
  }

  /**
   * Add new land
   * @deprecated
   */
  async addLand(userId: string) {
    throw new BadRequestException(
      "This method is deprecated. Please use the Shop.",
    );
  }
}
