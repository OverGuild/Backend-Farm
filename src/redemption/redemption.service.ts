import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { SeedService } from "../seed/seed.service";
import { SoulboundTokenService } from "../soulbound-token/soulbound-token.service";

@Injectable()
export class RedemptionService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly seedService: SeedService,
    private readonly badgeService: SoulboundTokenService,
  ) { }

  /**
   * Generate a new redemption code (Admin)
   */
  async createCode(dto: {
    code?: string;
    type: "SEED" | "BADGE" | "GOLD";
    reward: any;
    maxUses?: number;
    expiresAt?: Date;
  }) {
    const code = dto.code || this.generateRandomCode();

    // Check if code exists
    const existing = await this.prisma.redemptionCode.findUnique({
      where: { code },
    });

    if (existing) {
      throw new BadRequestException("Code already exists");
    }

    return this.prisma.redemptionCode.create({
      data: {
        code,
        type: dto.type,
        reward: dto.reward,
        maxUses: dto.maxUses || 1,
        expiresAt: dto.expiresAt,
      },
    });
  }

  /**
   * Redeem a code
   */
  async redeemCode(userId: string, code: string) {
    const redemption = await this.prisma.redemptionCode.findUnique({
      where: { code },
    });

    if (!redemption) {
      throw new NotFoundException("Invalid redemption code");
    }

    if (redemption.expiresAt && new Date() > redemption.expiresAt) {
      throw new BadRequestException("Code has expired");
    }

    if (redemption.usedCount >= redemption.maxUses) {
      throw new BadRequestException("Code has been fully redeemed");
    }

    // Check if user already claimed this specific code using RedemptionLog
    const existingLog = await this.prisma.redemptionLog.findUnique({
      where: {
        userId_redemptionCodeId: {
          userId,
          redemptionCodeId: redemption.id,
        },
      },
    });

    if (existingLog) {
      throw new BadRequestException("You have already claimed this code");
    }

    let result;
    const reward = redemption.reward as any;

    if (redemption.type === "SEED") {
      result = await this.seedService.addSeed(
        userId,
        reward.type,
        reward.rarity || "COMMON",
      );
    } else if (redemption.type === "BADGE") {
      if (!reward.badgeType) {
        throw new BadRequestException("Invalid badge reward configuration");
      }
      result = await this.badgeService.issueBadge(userId, reward.badgeType);
    } else if (redemption.type === "GOLD") {
      const amount = reward.amount || 0;
      result = await this.prisma.user.update({
        where: { id: userId },
        data: { balanceGold: { increment: amount } },
      });
    } else {
      throw new BadRequestException("Unknown reward type");
    }

    // Transaction to update usage count and create log
    await this.prisma.$transaction([
      this.prisma.redemptionCode.update({
        where: { id: redemption.id },
        data: { usedCount: { increment: 1 } },
      }),
      this.prisma.redemptionLog.create({
        data: {
          userId,
          redemptionCodeId: redemption.id,
          reward: redemption.reward as any,
        },
      }),
    ]);

    return {
      success: true,
      type: redemption.type,
      reward: redemption.reward,
      data: result,
    };
  }

  private generateRandomCode(length = 8): string {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "";
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
}
