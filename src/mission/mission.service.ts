import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { SoulboundTokenService } from "../soulbound-token/soulbound-token.service";

export enum MissionStatus {
  ACTIVE = "active",
  COMPLETED = "completed",
  CLAIMED = "claimed",
  PENDING = "pending",
}

export interface MissionConfig {
  id: string; // e.g., 'mission-daily-water-001'
  type: string; // e.g., 'farming', 'social'
  name: string;
  description: string;
  target: number;
  reward: {
    xp?: number;
    reputation?: number;
    items?: { type: string; amount: number }[];
  };
  resetPeriod?: "daily" | "weekly" | "once" | "never";
}

@Injectable()
export class MissionService {
  private readonly logger = new Logger(MissionService.name);

  // Updated Mock Data
  private readonly MOCK_MISSIONS: MissionConfig[] = [
    {
      id: "mission-social-twitter-001",
      type: "social",
      name: "Share on Twitter",
      description: "Share a screenshot of your farm on Twitter with hashtag #FarmGame and submit the link or image as proof.",
      target: 1,
      reward: {
        xp: 50,
        reputation: 10,
        items: [
          { type: "gold", amount: 100 },
          { type: "gem", amount: 5 }
        ]
      },
      resetPeriod: "weekly",
    },
    {
      id: "mission-social-discord-001",
      type: "social",
      name: "Join Discord",
      description: "Join our Discord server and post your introduction in #welcome channel. Submit screenshot as proof.",
      target: 1,
      reward: {
        xp: 30,
        reputation: 5,
        items: [{ type: "gold", amount: 50 }]
      },
      resetPeriod: "once",
    },
    {
      id: "mission-daily-water-001",
      type: "farming",
      name: "Daily Watering",
      description: "Water 5 plants today",
      target: 5,
      reward: {
        xp: 20,
        items: [{ type: "gold", amount: 30 }]
      },
      resetPeriod: "daily",
    },
    {
      id: "mission-social-completed-001",
      type: "social",
      name: "Follow on Twitter",
      description: "Follow @FarmGame on Twitter",
      target: 1,
      reward: {
        xp: 25,
        items: [{ type: "gem", amount: 3 }]
      },
      resetPeriod: "once",
    },
    {
      id: "mission-claimed-001",
      type: "farming",
      name: "First Harvest",
      description: "Harvest your first plant",
      target: 1,
      reward: {
        xp: 10,
        items: [{ type: "gold", amount: 20 }]
      },
      resetPeriod: "once",
    }
  ];

  constructor(
    private readonly prisma: PrismaClient,
    @Inject(forwardRef(() => SoulboundTokenService))
    private readonly soulboundTokenService: SoulboundTokenService
  ) { }

  /**
   * Helper to find config by ID
   */
  private getMissionConfig(missionId: string): MissionConfig | undefined {
    return this.MOCK_MISSIONS.find((m) => m.id === missionId);
  }

  /**
   * Initialize missions for a user (Daily, Weekly, Once)
   */
  async initializeMissions(userId: string) {
    const activeMissions = this.MOCK_MISSIONS.filter(m => m.resetPeriod !== 'never'); // 'never' not in sample but good practice to keep filter if added later

    for (const config of activeMissions) {
      // Check if mission already exists for this user
      // We use missionType column to store the specific mission ID
      const existing = await this.prisma.mission.findFirst({
        where: {
          userId,
          missionType: config.id, // Store config.id in missionType column
        },
      });

      // Special handling for completed 'once' missions: if it's completed/claimed, don't recreate
      if (existing && config.resetPeriod === 'once' && (existing.status === MissionStatus.COMPLETED || existing.status === MissionStatus.CLAIMED)) {
        continue;
      }

      // If missing or (periodic and claimed/deleted previously which is handled by log logic usually, but here we check existence)
      // Actually, standard logic: if it doesn't exist, create it.
      // If it exists but is 'claimed' and it's daily/weekly, it should have been deleted or reset. 
      // Simplified: Just create if not found.
      if (!existing) {
        await this.prisma.mission.create({
          data: {
            userId,
            missionType: config.id,
            target: config.target,
            progress: 0,
            status: MissionStatus.ACTIVE,
          },
        });
        this.logger.log(`Initialized mission ${config.id} for user ${userId}`);
      }
    }
  }

  /**
   * Get all missions for a user, merged with config
   */
  async getUserMissions(userId: string) {
    await this.initializeMissions(userId);

    const userMissions = await this.prisma.mission.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return userMissions.map((mission) => {
      const config = this.getMissionConfig(mission.missionType);
      if (!config) return null; // Should not happen if data is consistent

      return {
        id: mission.id,        // DB UUID
        missionId: config.id,  // Config ID (e.g. mission-daily-water-001)
        type: config.type,     // Category (e.g. farming, social)
        name: config.name,
        description: config.description,
        progress: mission.progress,
        target: mission.target,
        status: mission.status,
        reward: config.reward,
        resetPeriod: config.resetPeriod,
        createdAt: mission.createdAt,
        updatedAt: mission.updatedAt,
      };
    }).filter(Boolean);
  }

  /**
   * Update mission progress by specific Mission Config ID
   */
  async updateProgress(
    userId: string,
    missionConfigId: string,
    increment: number = 1
  ) {
    const mission = await this.prisma.mission.findFirst({
      where: {
        userId,
        missionType: missionConfigId,
        status: MissionStatus.ACTIVE,
      },
    });

    if (!mission) return null;

    const newProgress = mission.progress + increment;
    const isCompleted = newProgress >= mission.target;

    const updated = await this.prisma.mission.update({
      where: { id: mission.id },
      data: {
        progress: newProgress,
        status: isCompleted ? MissionStatus.COMPLETED : MissionStatus.ACTIVE,
      },
    });

    if (isCompleted) {
      this.logger.log(`Mission ${missionConfigId} completed for user ${userId}`);
    }

    return updated;
  }

  /**
   * Claim mission rewards
   */
  async claimReward(userId: string, missionDbId: string) {
    const mission = await this.prisma.mission.findUnique({
      where: { id: missionDbId },
    });

    if (!mission) throw new NotFoundException("Mission not found");
    if (mission.userId !== userId) throw new BadRequestException("Ownership error");
    if (mission.status !== MissionStatus.COMPLETED) throw new BadRequestException("Mission not completed");

    const config = this.getMissionConfig(mission.missionType);
    if (!config) throw new BadRequestException("Invalid mission config");

    // Distribute Rewards
    await this.prisma.$transaction(async (tx) => {
      // 1. XP & Reputation
      await tx.user.update({
        where: { id: userId },
        data: {
          xp: { increment: config.reward.xp || 0 },
          reputationScore: { increment: config.reward.reputation || 0 },
        },
      });

      // 2. Items
      if (config.reward.items) {
        for (const item of config.reward.items) {
          // Check if item exists in storage
          const existingItem = await tx.inventoryItem.findUnique({
            where: {
              userId_itemType_location: { userId, itemType: item.type, location: "STORAGE" },
            },
          });

          if (existingItem) {
            await tx.inventoryItem.update({
              where: { id: existingItem.id },
              data: { amount: { increment: item.amount } },
            });
          } else {
            await tx.inventoryItem.create({
              data: {
                userId,
                itemType: item.type,
                amount: item.amount,
                location: "STORAGE",
              },
            });
          }
        }
      }

      // 3. Mark Claimed
      await tx.mission.update({
        where: { id: missionDbId },
        data: { status: MissionStatus.CLAIMED },
      });

      // 4. Reset Logic for Daily/Weekly
      if (config.resetPeriod === "daily" || config.resetPeriod === "weekly") {
        await tx.mission.delete({ where: { id: missionDbId } });
      }
    });

    this.logger.log(`User ${userId} claimed mission ${config.id}`);

    return { success: true, missionId: config.id, rewards: config.reward };
  }

  /**
   * Submit proof
   */
  async submitProof(userId: string, missionDbId: string, proof: string) {
    const mission = await this.prisma.mission.findUnique({ where: { id: missionDbId } });
    if (!mission || mission.userId !== userId) throw new NotFoundException("Mission not found");

    // Only allow submission if active or pending (re-submission)
    // if (mission.status !== MissionStatus.ACTIVE && mission.status !== MissionStatus.PENDING) {
    //  throw new BadRequestException("Mission is not active");
    // }

    const updated = await this.prisma.mission.update({
      where: { id: missionDbId },
      data: {
        proof,
        status: MissionStatus.PENDING,
      },
    });

    // Return full enriched object for frontend
    const config = this.getMissionConfig(updated.missionType);
    return {
      ...updated,
      missionId: config?.id,
      name: config?.name,
      description: config?.description,
      reward: config?.reward,
    };
  }

  // --- Tracking Event Wrappers ---

  async trackEventCheckIn(userId: string, _date?: Date) {
    // keeping simple as requested, mapped to potential checkin mission if added later
    // For now, no direct 'check-in' mission in the sample list, but keeping function stub clean
  }

  async trackPlantWater(userId: string) {
    await this.updateProgress(userId, "mission-daily-water-001", 1);
  }

  async trackFruitHarvest(userId: string) {
    await this.updateProgress(userId, "mission-claimed-001", 1); // 'First Harvest' example
  }
}
