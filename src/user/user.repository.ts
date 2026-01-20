import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Prisma, User } from "@prisma/client";

@Injectable()
export class UserRepository {
    constructor(private readonly prisma: PrismaService) { }

    /**
     * Find user by ID with optional select
     */
    async findById(id: string, select?: Prisma.UserSelect) {
        return this.prisma.user.findUnique({
            where: { id },
            select,
        });
    }

    /**
     * Find user profile with all related data
     */
    async findProfile(id: string) {
        return this.prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                walletAddress: true,
                network: true,
                username: true,
                avatar: true,
                characterType: true,
                bio: true,
                twitter: true,
                github: true,
                discord: true,
                xp: true,
                reputationScore: true,
                balanceGold: true,
                balanceGem: true,
                createdAt: true,
                updatedAt: true,
                lands: {
                    include: {
                        plant: true,
                    },
                },
                inventoryItems: true,
                _count: {
                    select: {
                        lands: true,
                        inventoryItems: true,
                        missionLogs: true,
                        soulboundTokens: true,
                    },
                },
            },
        });
    }

    /**
     * Find user by Wallet Address
     */
    async findByWallet(walletAddress: string, include?: Prisma.UserInclude) {
        return this.prisma.user.findUnique({
            where: { walletAddress: walletAddress.toLowerCase() },
            include,
        });
    }

    /**
     * Update user
     */
    async update(id: string, data: Prisma.UserUpdateInput, select?: Prisma.UserSelect) {
        return this.prisma.user.update({
            where: { id },
            data,
            select,
        });
    }

    /**
     * Get specific field (e.g. Mnemonic)
     */
    async findMnemonic(id: string) {
        const user = await this.prisma.user.findUnique({
            where: { id },
            select: { managedMnemonic: true },
        });
        return user?.managedMnemonic || null;
    }
}
