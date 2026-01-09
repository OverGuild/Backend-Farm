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
        private readonly badgeService: SoulboundTokenService
    ) { }

    /**
     * Generate a new redemption code (Admin)
     */
    async createCode(dto: {
        code?: string;
        type: "SEED" | "BADGE";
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

        // Check if user already claimed this specific code? 
        // Ideally we should track who claimed which code to prevent double dipping on multi-use codes
        // But for simplicity and per requirements, we'll stick to the basic count check for now.
        // However, for BADGE, the badge service prevents duplicate badges.

        let result;

        if (redemption.type === "SEED") {
            const reward = redemption.reward as any;
            result = await this.seedService.addSeed(
                userId,
                reward.type,
                reward.rarity || "COMMON"
            );
        } else if (redemption.type === "BADGE") {
            const reward = redemption.reward as any;
            // Identify badge name from ID or use direct name
            // The badge service uses pre-defined configs, so we expect 'badgeType' in reward
            if (!reward.badgeType) {
                throw new BadRequestException("Invalid badge reward configuration");
            }
            result = await this.badgeService.issueBadge(userId, reward.badgeType);
        } else {
            throw new BadRequestException("Unknown reward type");
        }

        // Increment used count
        await this.prisma.redemptionCode.update({
            where: { id: redemption.id },
            data: { usedCount: { increment: 1 } },
        });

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
