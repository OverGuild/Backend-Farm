import { Process, Processor } from "@nestjs/bull";
import { Logger } from "@nestjs/common";
import type { Job } from "bull";
import { PrismaService } from "../../prisma/prisma.service";
import { EventEmitter2 } from "@nestjs/event-emitter";
import {
  PLANT_QUEUE,
  PlantJobType,
  type PlantJobData,
  type UpdatePlantStagesJobData,
  type UpdateSoilQualityJobData,
} from "./plant.queue.constants";
import { PlantEventType } from "../events/plant.events";
import {
  PLANT_CONFIGS,
  PLANT_CONSTANTS,
} from "../../common/constants/game-config.constant";

@Processor(PLANT_QUEUE)
export class PlantProcessor {
  private readonly logger = new Logger(PlantProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Process(PlantJobType.PROCESS_PLANT_CREATED)
  async handlePlantCreated(job: Job<PlantJobData>) {
    this.logger.log(`Processing plant created: ${job.data.plantId}`);

    try {
      const plant = await this.prisma.plant.findUnique({
        where: { id: job.data.plantId },
      });

      if (!plant) {
        throw new Error(`Plant ${job.data.plantId} not found`);
      }

      // Initialize plant timers
      await this.prisma.plant.update({
        where: { id: plant.id },
        data: {
          diggingStartedAt: new Date(),
          lastInteractedAt: new Date(),
        },
      });

      this.logger.log(`Plant ${job.data.plantId} initialized successfully`);
      return { success: true, plantId: job.data.plantId };
    } catch (error) {
      this.logger.error(`Failed to process plant created: ${error.message}`);
      throw error;
    }
  }

  @Process(PlantJobType.PROCESS_PLANT_WATERED)
  async handlePlantWatered(job: Job<PlantJobData>) {
    this.logger.log(`Processing plant watered: ${job.data.plantId}`);

    try {
      const plant = await this.prisma.plant.findUnique({
        where: { id: job.data.plantId },
        include: { land: true },
      });

      if (!plant) {
        throw new Error(`Plant ${job.data.plantId} not found`);
      }

      // Update soil hydration
      const currentSoil = plant.land.soilQuality as any;
      const newHydration = Math.min(100, (currentSoil.hydration || 50) + 10);

      await this.prisma.land.update({
        where: { id: plant.landId },
        data: {
          soilQuality: {
            ...currentSoil,
            hydration: newHydration,
          },
        },
      });

      this.logger.log(
        `Plant ${job.data.plantId} watered, hydration: ${newHydration}`,
      );
      return {
        success: true,
        plantId: job.data.plantId,
        hydration: newHydration,
      };
    } catch (error) {
      this.logger.error(`Failed to process plant watered: ${error.message}`);
      throw error;
    }
  }

  @Process(PlantJobType.UPDATE_PLANT_STAGES)
  async handleUpdatePlantStages(job: Job<UpdatePlantStagesJobData>) {
    this.logger.log(
      "Processing plant stage updates... (DEPRECATED: Now handled by Hourly Growth)",
    );

    // NOTE: This job is deprecated as we moved all stage transitions to handleHourlyGrowth
    // to ensure stage progression is tied to active growth (hydration) rather than wall-clock time.
    return { success: true, updatedCount: 0 };
  }

  @Process(PlantJobType.UPDATE_SINGLE_PLANT_STAGE)
  async handleUpdateSinglePlantStage(job: Job<PlantJobData>) {
    this.logger.log(
      `Processing single plant stage update: ${job.data.plantId}`,
    );

    try {
      const plant = await this.prisma.plant.findUnique({
        where: { id: job.data.plantId },
      });

      if (!plant) {
        throw new Error(`Plant ${job.data.plantId} not found`);
      }

      const now = new Date();
      const updated = false;
      const oldStage = plant.stage;
      const newStage = plant.stage;

      // NOTE: This logic is DEPRECATED. Stage transitions are now handled by handleHourlyGrowth.
      // We explicitly skip this legacy check to prevent premature jumps to GROWING.
      /*
      if (
        plant.stage === "DIGGING" &&
        !plant.diggingCompleted &&
        plant.diggingStartedAt
      ) {
        const elapsedMs = now.getTime() - plant.diggingStartedAt.getTime();
        const elapsedSeconds = Math.floor(elapsedMs / 1000);

        // Fix: diggingDuration is in hours, convert to seconds
        if (elapsedSeconds >= plant.diggingDuration * 3600) {
          this.logger.log(
             `Updating plant ${plant.id} to GROWING. Elapsed: ${elapsedSeconds}s, Required: ${plant.diggingDuration * 3600}s`
          );
          await this.prisma.plant.update({
            where: { id: plant.id },
            data: {
              stage: "GROWING",
              diggingCompleted: true,
              growingStartedAt: now,
            },
          });
          newStage = "GROWING";
          updated = true;
        }
      }
      */

      // Note: GROWING -> HARVESTABLE is handled by PlantService (Hydration)
      // We skip it here.

      if (updated) {
        this.eventEmitter.emit(PlantEventType.PLANT_STAGE_UPDATED, {
          plantId: plant.id,
          oldStage,
          newStage,
          timestamp: now,
        });
      }

      return { success: true, updated, oldStage, newStage };
    } catch (error) {
      this.logger.error(
        `Failed to update single plant stage: ${error.message}`,
      );
      throw error;
    }
  }

  @Process(PlantJobType.UPDATE_SOIL_QUALITY)
  async handleUpdateSoilQuality(job: Job<UpdateSoilQualityJobData>) {
    this.logger.log(
      `Processing soil quality update for land: ${job.data.landId}`,
    );

    try {
      const land = await this.prisma.land.findUnique({
        where: { id: job.data.landId },
      });

      if (!land) {
        throw new Error(`Land ${job.data.landId} not found`);
      }

      const currentSoil = land.soilQuality as any;
      const newSoil = {
        fertility: currentSoil.fertility || 50,
        hydration: currentSoil.hydration || 50,
      };

      if (job.data.changes.fertility !== undefined) {
        newSoil.fertility = Math.max(
          0,
          Math.min(100, newSoil.fertility + job.data.changes.fertility),
        );
      }

      if (job.data.changes.hydration !== undefined) {
        newSoil.hydration = Math.max(
          0,
          Math.min(100, newSoil.hydration + job.data.changes.hydration),
        );
      }

      await this.prisma.land.update({
        where: { id: job.data.landId },
        data: { soilQuality: newSoil },
      });

      this.logger.log(`Soil quality updated for land ${job.data.landId}`);
      return { success: true, landId: job.data.landId, soilQuality: newSoil };
    } catch (error) {
      this.logger.error(`Failed to update soil quality: ${error.message}`);
      throw error;
    }
  }

  @Process(PlantJobType.PROCESS_HOURLY_GROWTH)
  async handleHourlyGrowth(job: Job<any>) {
    this.logger.log("Processing hourly growth for ALL plants...");

    try {
      // Pagination could be added here for scalability
      const plants = await this.prisma.plant.findMany({
        where: { stage: { notIn: ["DEAD", "MATURE"] } },
        include: { land: true },
      });

      const now = new Date();
      let updatedCount = 0;

      for (const plant of plants) {
        let { waterBalance, activeGrowthHours, stage, plantedAt } = plant;
        const updates: any = {};
        let stateChanged = false;
        const nowMs = now.getTime();
        const plantedMs = new Date(plantedAt).getTime();

        // 1. Water Logic (Health Bar)
        // Decrement water balance. If it hits 0, the plant dies.
        if (waterBalance > 0) {
          waterBalance -= 1;
          updates.waterBalance = waterBalance;
          stateChanged = true;
        }

        if (waterBalance <= 0 && stage !== "DEAD") {
          updates.stage = "DEAD";
          updates.fruitYield = 0;
          stateChanged = true;
          this.logger.log(`Plant ${plant.id} died due to lack of water.`);
        }

        // 2. Growth Logic (Wall-Clock Time)
        // Growth is calculated from plantedAt time, maintained in real-time.
        // Only calculate growth if plant is NOT dead (and didn't just die).
        if (
          updates.stage !== "DEAD" &&
          stage !== "DEAD" &&
          stage !== "MATURE"
        ) {
          // Calculate age in hours from planting time
          const ageHours = Math.floor((nowMs - plantedMs) / (1000 * 60 * 60));

          // Update activeGrowthHours to match wall-clock age (for frontend consistency)
          if (activeGrowthHours !== ageHours) {
            updates.activeGrowthHours = ageHours;
            stateChanged = true;
          }

          // Check for stage updates based on Wall-Clock Age
          const config = PLANT_CONFIGS[plant.type] || PLANT_CONFIGS.ALGAE;
          const sortedStages = Object.entries(config.stages)
            .map(([key, info]: [string, any]) => ({ key, ...info }))
            .sort((a, b) => b.duration - a.duration);

          let newStage = null;
          for (const stageInfo of sortedStages) {
            if (ageHours >= stageInfo.duration) {
              newStage = stageInfo.key;
              break;
            }
          }
          if (!newStage) newStage = sortedStages[sortedStages.length - 1].key;

          if (newStage && newStage !== stage) {
            updates.stage = newStage;
            if (newStage === "MATURE") updates.isHarvestable = true;
            stateChanged = true;
          }
        }

        if (stateChanged) {
          await this.prisma.plant.update({
            where: { id: plant.id },
            data: updates,
          });
          updatedCount++;
          this.eventEmitter.emit("plant.updated", {
            userId: plant.land.userId,
            plant: { ...plant, ...updates },
          });
        }
      }
      this.logger.log(
        `Processed hourly growth for ${plants.length} plants. Updated ${updatedCount}.`,
      );
      return { success: true, processed: plants.length, updated: updatedCount };
    } catch (error) {
      this.logger.error(`Failed to process hourly growth: ${error.message}`);
      throw error;
    }
  }
}
