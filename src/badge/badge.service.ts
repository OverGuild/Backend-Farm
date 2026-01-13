import { Injectable, NotFoundException, BadRequestException, Logger, Inject } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export enum BadgeStatus {
    LOCKED = 'LOCKED',
    CAN_CLAIM = 'CAN_CLAIM',
    PENDING = 'PENDING',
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

        if (existing && existing.status === BadgeStatus.PENDING) {
            // Update proof if pending
            return this.prisma.userBadge.update({
                where: { id: existing.id },
                data: { proof, status: BadgeStatus.PENDING },
            });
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
}
