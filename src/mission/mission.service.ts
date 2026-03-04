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
import { ContractsClient } from "../blockchain/contracts.client";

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
import { InventoryService } from "../inventory/inventory.service";

@Injectable()
export class MissionService {
  private readonly logger = new Logger(MissionService.name);

  constructor(
    private readonly prisma: PrismaClient,
    @Inject(forwardRef(() => SoulboundTokenService))
    private readonly soulboundTokenService: SoulboundTokenService,
    @Inject(forwardRef(() => InventoryService))
    private readonly inventoryService: InventoryService,
    private readonly contractsClient: ContractsClient,
  ) {}

  /**
   * Create a new Mission Config
   */
  async createMissionConfig(data: {
    code: string;
    type: string;
    name: string;
    description: string;
    target: number;
    reward: any;
    resetPeriod: "daily" | "weekly" | "once" | "never";
  }) {
    // Check if exists
    const existing = await this.prisma.missionConfig.findUnique({
      where: { code: data.code },
    });

    if (existing) {
      throw new BadRequestException(`Mission code ${data.code} already exists`);
    }

    const config = await this.prisma.missionConfig.create({
      data: {
        code: data.code,
        type: data.type,
        name: data.name,
        description: data.description,
        target: data.target,
        reward: data.reward,
        resetPeriod: data.resetPeriod,
      },
    });

    this.logger.log(`Created new mission config: ${config.code}`);
    return config;
  }

  /**
   * Helper to find config by Code (was ID)
   */
  private async getMissionConfig(missionCode: string) {
    return this.prisma.missionConfig.findUnique({
      where: { code: missionCode },
    });
  }

  /**
   * Initialize missions for a user (Daily, Weekly, Once)
   */
  async initializeMissions(userId: string) {
    const activeMissions = await this.prisma.missionConfig.findMany({
      where: { resetPeriod: { not: "never" } },
    });

    for (const config of activeMissions) {
      const existing = await this.prisma.mission.findFirst({
        where: {
          userId,
          missionType: config.code,
        },
      });

      // Special handling: if 'once' and completed/claimed => skip
      if (
        existing &&
        config.resetPeriod === "once" &&
        (existing.status === MissionStatus.COMPLETED ||
          existing.status === MissionStatus.CLAIMED)
      ) {
        continue;
      }

      if (!existing) {
        await this.prisma.mission.create({
          data: {
            userId,
            missionType: config.code,
            target: config.target,
            progress: 0,
            status: MissionStatus.ACTIVE,
          },
        });
        // this.logger.log(`Initialized mission ${config.code} for user ${userId}`);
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

    // Bulk fetch configs optimization could be done here, but mapping one by one for now
    const missionCodes = userMissions.map((m) => m.missionType);
    const configs = await this.prisma.missionConfig.findMany({
      where: { code: { in: missionCodes } },
    });
    const configMap = new Map(configs.map((c) => [c.code, c]));

    return userMissions
      .map((mission) => {
        const config = configMap.get(mission.missionType);
        if (!config) return null;

        return {
          id: mission.id, // DB UUID
          missionId: config.code,
          type: config.type,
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
      })
      .filter(Boolean);
  }

  /**
   * Get list of completed missions for user
   */
  async getCompletedMissions(userId: string) {
    const completedMissions = await this.prisma.mission.findMany({
      where: {
        userId,
        status: { in: [MissionStatus.COMPLETED, MissionStatus.CLAIMED] },
      },
      orderBy: { updatedAt: "desc" },
    });

    const missionCodes = completedMissions.map((m) => m.missionType);
    const configs = await this.prisma.missionConfig.findMany({
      where: { code: { in: missionCodes } },
    });
    const configMap = new Map(configs.map((c) => [c.code, c]));

    return completedMissions
      .map((mission) => {
        const config = configMap.get(mission.missionType);
        if (!config) return null;

        return {
          ...mission,
          name: config.name,
          description: config.description,
          reward: config.reward,
          claimed: mission.status === MissionStatus.CLAIMED,
        };
      })
      .filter(Boolean);
  }

  /**
   * Update mission progress by specific Mission Config ID/Code
   */
  async updateProgress(
    userId: string,
    missionCode: string,
    increment: number = 1,
  ) {
    const mission = await this.prisma.mission.findFirst({
      where: {
        userId,
        missionType: missionCode,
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
      this.logger.log(`Mission ${missionCode} completed for user ${userId}`);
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
    if (mission.userId !== userId)
      throw new BadRequestException("Ownership error");
    if (mission.status !== MissionStatus.COMPLETED)
      throw new BadRequestException("Mission not completed");

    // Dynamic config fetch
    const config = await this.prisma.missionConfig.findUnique({
      where: { code: mission.missionType },
    });

    if (!config) throw new BadRequestException("Invalid mission config");

    const reward: any = config.reward;

    // Distribute Rewards
    await this.prisma.$transaction(async (tx) => {
      // 1. XP & Reputation
      await tx.user.update({
        where: { id: userId },
        data: {
          xp: { increment: reward.xp || 0 },
          reputationScore: { increment: reward.reputation || 0 },
        },
      });

      // 2. Items
      if (reward.items) {
        for (const item of reward.items) {
          await this.inventoryService.addRewardItem(
            userId,
            item.type,
            item.amount,
          );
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

    this.logger.log(`User ${userId} claimed mission ${config.code}`);

    // Non-blocking: record quest completion on-chain
    this.prisma.user
      .findUnique({ where: { id: userId }, select: { walletAddressEvm: true } })
      .then((user) => {
        if (user?.walletAddressEvm) {
          this.contractsClient
            .recordQuestCompletion(
              user.walletAddressEvm,
              `${userId}:${config.code}`,
            )
            .catch(() => {});
        }
      })
      .catch(() => {});

    return { success: true, missionId: config.code, rewards: reward };
  }

  /**
   * Submit proof
   */
  async submitProof(userId: string, missionDbId: string, proof: string) {
    const mission = await this.prisma.mission.findUnique({
      where: { id: missionDbId },
    });
    if (!mission || mission.userId !== userId)
      throw new NotFoundException("Mission not found");

    const updated = await this.prisma.mission.update({
      where: { id: missionDbId },
      data: {
        proof,
        status: MissionStatus.PENDING,
      },
    });

    const config = await this.getMissionConfig(updated.missionType);
    return {
      ...updated,
      missionId: config?.code,
      name: config?.name,
      description: config?.description,
      reward: config?.reward,
    };
  }

  // --- Tracking Event Wrappers ---

  async trackEventCheckIn(userId: string, _date?: Date) {
    // keeping function stub clean
  }

  async trackPlantWater(userId: string) {
    await this.updateProgress(userId, "mission-daily-water-001", 1);
  }

  async trackFruitHarvest(userId: string) {
    await this.updateProgress(userId, "mission-claimed-001", 1);
  }
}
