import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
  Inject,
  forwardRef,
} from "@nestjs/common";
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
    private readonly eventEmitter: EventEmitter2
  ) { }

  /**
   * Plant a seed - starts in DIGGING phase
   */
  async plantSeed(userId: string, landId: string, seedType: string) {
    const config = PLANT_CONFIGS[seedType];
    if (!config) {
      throw new BadRequestException(
        `Invalid seed type. Must be one of: ALGAE, MUSHROOM, TREE`
      );
    }

    const land = (await this.landRepo.findLandById(landId, userId, { plant: true })) as any;

    if (!land) {
      throw new NotFoundException("Land not found or does not belong to you");
    }

    if (land.plant) {
      throw new BadRequestException(
        "This land already has a plant. Harvest it first!"
      );
    }

    await this.seedService.consumeSeed(userId, seedType);

    const now = new Date();
    // Set lastInteractedAt to (now - cooldown) to bypass first water cooldown
    const initialLastInteracted = new Date(
      now.getTime() - PLANT_CONSTANTS.WATER_COOLDOWN_HOURS * 60 * 60 * 1000
    );

    const plant = await this.plantRepo.create({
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
    }, { land: true });

    this.logger.log(
      `User ${userId} planted ${seedType} on land ${landId}. First water available immediately.`
    );

    try {
      await this.soulboundTokenService.checkAndIssueBadges(userId);

      // REFERRAL BONUS CHECK
      if (seedType === "ALGAE") {
        const user = (await this.userRepo.findById(userId, {
          id: true,
          createdAt: true,
          referrerId: true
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
              `Referral Bonus: User ${userId} planted Algae. Sent 5 Water to referrer ${user.referrerId}`
            );
          }
        }
      }
    } catch (error) {
      this.logger.error(
        `Failed to process side effects (badges/referrals): ${error.message}`
      );
    }

    this.eventEmitter.emit("land.updated", {
      userId,
      land: {
        ...land,
        plant: plant,
      }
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
      diggingTime: `${config.diggingHours}h`,
      growingTime: `${config.growingHours}h`,
      totalTime: `${config.totalHours}h`,
      canWaterNow: true,
      note: "💧 Water now to start growth tracking!",
    };
  }

  /**
   * Water a plant (Consumes 1 WATER item = +3 Growth Hours)
   */
  async waterPlant(plantId: string, watererId: string) {
    const plant = (await this.plantRepo.findById(plantId, { land: true })) as any;

    if (!plant) {
      throw new NotFoundException("Plant not found");
    }

    const config = PLANT_CONFIGS[plant.type] || PLANT_CONFIGS.ALGAE;

    // Check Maturity
    if (plant.stage === "MATURE" || (plant.activeGrowthHours >= config.totalHours)) {
      throw new BadRequestException("This plant is fully grown and ready to harvest!");
    }

    if (plant.stage === "DEAD") {
      throw new BadRequestException("This plant has died. You must clear the land to plant again.");
    }

    const WATER_VALUE_HOURS = 3;
    const MAX_WATER_HOURS = (config.waterCapacityDrops || 3) * WATER_VALUE_HOURS;

    if (plant.waterBalance + WATER_VALUE_HOURS > MAX_WATER_HOURS) {
      throw new BadRequestException(`Plant is fully hydrated! (Max ${config.waterCapacityDrops} drops). Wait for it to absorb water.`);
    }

    // Check ownership
    // if (plant.land.userId !== watererId) { }

    const hasWater = await this.inventoryService.hasItemAmount(
      watererId,
      ITEM_TYPES.WATER,
      1
    );
    if (!hasWater) {
      throw new BadRequestException(
        "You don't have any Water Drops! Get more from The Well."
      );
    }

    await this.inventoryService.removeItem(watererId, {
      itemType: ITEM_TYPES.WATER,
      amount: 1,
    });

    const newWaterBalance = plant.waterBalance + WATER_VALUE_HOURS;
    const newWaterCount = plant.waterCount + 1;
    const newInteractions = plant.interactions + 1;

    const updatedPlant = await this.plantRepo.update(plantId, {
      waterBalance: newWaterBalance,
      witheredAt: null,
      waterCount: newWaterCount,
      interactions: newInteractions,
      lastInteractedAt: new Date(),
      lastWateredAt: new Date(),
    }, { land: true });

    try {
      await this.missionService.trackPlantWater(watererId);
    } catch (error) {
      this.logger.error(`Failed to track water mission: ${error.message}`);
    }

    this.logger.log(
      `User ${watererId} watered plant ${plantId} (${plant.type}). Balance: ${newWaterBalance}/${MAX_WATER_HOURS}h.`,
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
  }

  /**
   * Get user's garden with detailed plant info
   */
  async getGarden(userId: string) {
    const lands = (await this.landRepo.findLandsByUserId(userId, { plant: true })) as any[];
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

      const waterBalance = plant.waterBalance;
      const isWithering = waterBalance <= 0;
      const witheredAt = plant.witheredAt;
      let hoursToDeath = 0;
      let isDead = plant.stage === "DEAD";

      if (isDead) {
        hoursToDeath = 0;
      } else if (isWithering && witheredAt) {
        const deathTime = new Date(witheredAt.getTime() + 72 * 60 * 60 * 1000);
        const msToDeath = deathTime.getTime() - now.getTime();
        hoursToDeath = Math.max(0, Math.floor(msToDeath / (1000 * 60 * 60)));
        if (msToDeath <= 0) isDead = true;
      } else {
        hoursToDeath = 72;
      }

      const activeGrowthHours = plant.activeGrowthHours;
      const totalHoursNeeded = config.totalHours;
      const progress = Math.min(100, Math.floor((activeGrowthHours / totalHoursNeeded) * 100));
      const hoursRemaining = Math.max(0, totalHoursNeeded - activeGrowthHours);
      const currentStageInfo = config.stages[plant.stage] || Object.values(config.stages)[0];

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
          lastWateredAt: plant.lastWateredAt ? plant.lastWateredAt.toISOString() : null,
          waterBalance: plant.waterBalance,
        },
        hydration: {
          status: isDead ? "DEAD" : isWithering ? "WITHERING" : "HEALTHY",
          waterBalance: plant.waterBalance,
          message: isDead ? "☠️ Plant died." : isWithering ? `⚠️ Withering!` : `💧 Hydrated.`,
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
        status: plant.stage === "MATURE" ? "READY_TO_HARVEST" : isDead ? "DEAD" : "GROWING",
      };
    });
  }

  /**
   * Harvest mature plant
   */
  async harvestPlant(plantId: string, userId: string) {
    const plant = (await this.plantRepo.findById(plantId, { land: true })) as any;

    if (!plant) {
      throw new NotFoundException("Plant not found");
    }

    if (plant.land.userId !== userId) {
      throw new BadRequestException("You can only harvest your own plants");
    }

    const config = PLANT_CONFIGS[plant.type] || PLANT_CONFIGS.ALGAE;
    const isReady = plant.stage === "MATURE" || plant.activeGrowthHours >= config.totalHours;

    if (!isReady) {
      const hoursRemaining = Math.max(0, config.totalHours - plant.activeGrowthHours);
      throw new BadRequestException(`Plant not ready. Needs ~${hoursRemaining} hours.`);
    }

    const baseYield = config.baseYield;
    const bonusYield = Math.floor(plant.interactions / 5);
    const totalYield = baseYield + bonusYield;

    let fruitItemType: string = ITEM_TYPES.FRUIT;
    switch (plant.type) {
      case "ALGAE": fruitItemType = ITEM_TYPES.FRUIT_ALGAE; break;
      case "MUSHROOM": fruitItemType = ITEM_TYPES.FRUIT_MUSHROOM; break;
      case "TREE": fruitItemType = ITEM_TYPES.FRUIT_TREE; break;
      default: this.logger.warn(`Unknown plant type ${plant.type}`);
    }

    await this.inventoryService.addItem(userId, {
      itemType: fruitItemType,
      amount: totalYield,
      location: InventoryLocation.BACKPACK,
    });

    await this.plantRepo.delete(plantId);

    try {
      await this.missionService.trackFruitHarvest(userId);
      await this.soulboundTokenService.checkAndIssueBadges(userId);
    } catch (error) {
      this.logger.error(`Side effects failed: ${error.message}`);
    }

    this.logger.log(`User ${userId} harvested plant ${plantId} (${plant.type}), received ${totalYield} generic fruits`);

    this.eventEmitter.emit("land.updated", {
      userId,
      land: { ...plant.land, plant: null }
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

  /**
   * Cron job: Auto-progress plants (Hourly)
   */
  @Cron(CronExpression.EVERY_HOUR)
  async autoProgressPlants() {
    const plants = (await this.plantRepo.findMany({
      where: { stage: { notIn: ["DEAD", "MATURE"] } },
      include: { land: true },
    })) as any[];

    const now = new Date();
    let updatedCount = 0;

    for (const plant of plants) {
      let { waterBalance, activeGrowthHours, witheredAt, stage } = plant;
      let updates: any = {};
      let stateChanged = false;

      if (waterBalance > 0) {
        waterBalance -= 1;
        activeGrowthHours += 1;
        updates.waterBalance = waterBalance;
        updates.activeGrowthHours = activeGrowthHours;
        stateChanged = true;

        if (witheredAt) {
          updates.witheredAt = null;
          witheredAt = null;
        }

        const newStage = this.calculateStageFromHours(activeGrowthHours, plant.type);
        if (newStage && newStage !== stage) {
          updates.stage = newStage;
          if (newStage === "MATURE") updates.isHarvestable = true;
        }
      } else {
        if (!witheredAt) {
          updates.witheredAt = now;
          witheredAt = now;
          stateChanged = true;
        } else {
          const deathTime = new Date(witheredAt.getTime() + 72 * 60 * 60 * 1000);
          if (now > deathTime) {
            updates.stage = "DEAD";
            updates.fruitYield = 0;
            stateChanged = true;
            this.logger.log(`Plant ${plant.id} died due to lack of water.`);
          }
        }
      }

      if (stateChanged) {
        await this.plantRepo.update(plant.id, updates);
        updatedCount++;
        this.eventEmitter.emit("plant.updated", {
          userId: plant.land.userId,
          plant: { ...plant, ...updates }
        });
      }
    }
    this.logger.log(`Auto-progressed ${updatedCount} plants`);
  }

  private calculateStageFromHours(hours: number, plantType: string): string | null {
    const config = PLANT_CONFIGS[plantType] || PLANT_CONFIGS.ALGAE;
    const sortedStages = Object.entries(config.stages)
      .map(([key, info]: [string, any]) => ({ key, ...info }))
      .sort((a, b) => b.duration - a.duration);

    for (const stage of sortedStages) {
      if (hours >= stage.duration) return stage.key;
    }
    return sortedStages[sortedStages.length - 1].key;
  }

  async getLandById(landId: string, userId: string) {
    const land = (await this.landRepo.findLandById(landId, userId, { plant: true })) as any;
    if (!land) throw new NotFoundException("Land not found");
    return land;
  }

  async clearLand(landId: string, userId: string) {
    const land = (await this.landRepo.findLandById(landId, userId, { plant: true })) as any;
    if (!land) throw new NotFoundException("Land not found");
    if (!land.plant) throw new BadRequestException("Land is empty");

    await this.plantRepo.delete(land.plant.id);
    this.eventEmitter.emit("land.updated", { userId, land: { ...land, plant: null } });

    return {
      success: true,
      message: `Cleared land.`,
    };
  }

  async getUserLands(userId: string) {
    const lands = (await this.landRepo.findLandsByUserId(userId, { plant: true })) as any[];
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
    throw new BadRequestException("This method is deprecated. Please use the Shop.");
  }
}
