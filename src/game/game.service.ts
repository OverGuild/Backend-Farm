import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SaveScoreDto } from './dto/save-score.dto';
import { CreateGameDto } from './dto/create-game.dto';

@Injectable()
export class GameService {
    constructor(private readonly prisma: PrismaService) { }

    async createGame(developerId: string, dto: CreateGameDto) {
        return this.prisma.game.create({
            data: {
                name: dto.name,
                description: dto.description,
                developerId,
            },
        });
    }

    /**
     * Save a user's score for a specific game.
     * Only updates if the new score is higher than the existing one.
     */
    async saveScore(userId: string, dto: SaveScoreDto) {
        const existingScore = await this.prisma.gameScore.findUnique({
            where: {
                userId_gameId: {
                    userId,
                    gameId: dto.gameId,
                },
            },
        });

        if (existingScore) {
            if (dto.score > existingScore.score) {
                return this.prisma.gameScore.update({
                    where: { id: existingScore.id },
                    data: {
                        score: dto.score,
                        metadata: (dto.metadata || existingScore.metadata) as any,
                    },
                });
            }
            return existingScore; // Return existing if new score is lower
        }

        return this.prisma.gameScore.create({
            data: {
                userId,
                gameId: dto.gameId,
                score: dto.score,
                metadata: dto.metadata as any,
            },
        });
    }

    /**
     * Get the top X leaderboard for a specific game.
     */
    async getLeaderboard(gameId: string, limit: number = 10) {
        const scores = await this.prisma.gameScore.findMany({
            where: { gameId },
            orderBy: { score: 'desc' },
            take: limit,
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        avatar: true,
                        walletAddress: true,
                    },
                },
            },
        });

        return scores.map((entry, index) => ({
            rank: index + 1,
            userId: entry.userId,
            username: entry.user.username,
            avatar: entry.user.avatar,
            walletAddress: entry.user.walletAddress,
            score: entry.score,
            metadata: entry.metadata,
        }));
    }

    /**
     * Get the rank and score of a specific user in a game.
     */
    async getUserRank(userId: string, gameId: string) {
        const userScore = await this.prisma.gameScore.findUnique({
            where: {
                userId_gameId: { userId, gameId },
            },
        });

        if (!userScore) {
            return null;
        }

        // Count how many people have a higher score
        const rank = await this.prisma.gameScore.count({
            where: {
                gameId,
                score: { gt: userScore.score },
            },
        });

        return {
            rank: rank + 1,
            score: userScore.score,
            metadata: userScore.metadata,
            gameId,
        };
    }
    /**
     * Get list of all games.
     */
    async getGames() {
        const games = await this.prisma.game.findMany({
            include: {
                developer: {
                    select: {
                        id: true,
                        username: true,
                        avatar: true,
                        walletAddress: true,
                    },
                },
                _count: {
                    select: { scores: true },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        return games.map((game) => ({
            ...game,
            isActive: true, // TODO: Add status to Game model in schema
            playersCount: game._count.scores,
        }));
    }
}
