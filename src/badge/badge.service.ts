import { Injectable, NotFoundException, BadRequestException, Logger, Inject } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export enum BadgeStatus {
    LOCKED = 'LOCKED',
    CAN_CLAIM = 'CAN_CLAIM',
    PENDING = 'PENDING',
    COMPLETED = 'COMPLETED',
    CLAIMED = 'CLAIMED',
}

@Injectable()
export class BadgeService {
    private readonly logger = new Logger(BadgeService.name);

    constructor(@Inject(PrismaService) private readonly prisma: PrismaService) { }

    async createBadge(data: {
        slug: string;
        name: string;
        description: string;
        imageUrl?: string;
        requirements?: any;
    }) {
        const existing = await this.prisma.badge.findUnique({
            where: { slug: data.slug },
        });

        if (existing) {
            throw new BadRequestException(`Badge with slug ${data.slug} already exists`);
        }

        return this.prisma.badge.create({
            data: {
                ...data,
                isActive: true,
            },
        });
    }

    async getBadges(userId: string) {
        // Get all active badges
        const badges = await this.prisma.badge.findMany({
            where: { isActive: true },
            orderBy: { createdAt: 'desc' },
        });

        // Get user's badge progress
        const userBadges = await this.prisma.userBadge.findMany({
            where: { userId },
        });

        const userBadgeMap = new Map(userBadges.map(ub => [ub.badgeId, ub]));

        return badges.map(badge => {
            const userBadge = userBadgeMap.get(badge.id);
            return {
                ...badge,
                status: userBadge?.status || BadgeStatus.LOCKED,
                claimedAt: userBadge?.claimedAt,
                proof: userBadge?.proof,
            };
        });
    }

    async submitProof(userId: string, badgeId: string, proof: string) {
        // Validate proof format
        if (!proof || typeof proof !== 'string' || proof.length < 5) {
            throw new BadRequestException('Proof must be a valid link or hash string');
        }

        // Basic URL or Hash check (simple heuristic)
        const isUrl = proof.startsWith('http');
        const isHash = /^[a-fA-F0-9]{10,}$/.test(proof); // e.g., tx hash

        if (!isUrl && !isHash) {
            throw new BadRequestException('Proof must be a valid URL or Transaction Hash');
        }

        const badge = await this.prisma.badge.findUnique({
            where: { id: badgeId },
        });

        if (!badge) {
            throw new NotFoundException('Badge not found');
        }

        // Check existing
        const existing = await this.prisma.userBadge.findUnique({
            where: {
                userId_badgeId: {
                    userId,
                    badgeId,
                },
            },
        });

        if (existing && existing.status === BadgeStatus.CLAIMED) {
            throw new BadRequestException('Badge already claimed');
        }

        // Create or Update
        if (existing) {
            return this.prisma.userBadge.update({
                where: { id: existing.id },
                data: { proof, status: BadgeStatus.PENDING },
            });
        } else {
            return this.prisma.userBadge.create({
                data: {
                    userId,
                    badgeId,
                    proof,
                    status: BadgeStatus.PENDING,
                },
            });
        }
    }

    /**
     * Admin/System verifies the proof
     */
    async verifyProof(userId: string, badgeId: string, isValid: boolean) {
        const userBadge = await this.prisma.userBadge.findUnique({
            where: { userId_badgeId: { userId, badgeId } },
        });

        if (!userBadge) {
            throw new NotFoundException('User badge record not found');
        }

        if (userBadge.status !== BadgeStatus.PENDING) {
            throw new BadRequestException(`Badge status is ${userBadge.status}, cannot verify`);
        }

        if (isValid) {
            return this.prisma.userBadge.update({
                where: { id: userBadge.id },
                data: {
                    status: BadgeStatus.COMPLETED, // Mark as completed (ready to likely claim or just owned) - Request says "verify... to mark completed"
                    updatedAt: new Date(),
                },
            });
        } else {
            // Reject proof
            return this.prisma.userBadge.update({
                where: { id: userBadge.id },
                data: {
                    status: BadgeStatus.LOCKED, // Reset to locked or specific REJECTED status if we had one. LOCKED implies try again.
                    proof: null, // Clear invalid proof or keep it? Keeping it history wise is better but for simple logic clearing it allows re-submit logic to flow naturally.
                },
            });
        }
    }
}
