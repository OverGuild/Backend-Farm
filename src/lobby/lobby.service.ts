import { Injectable, Logger } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

export interface UserLobbyState {
    userId: string;
    socketId: string;
    username: string;
    avatar: string;
    title?: string;
    x: number;
    y: number;
    zone?: string; // "WELL", "NOTICE_BOARD", "PORTAL", etc.
    lastActivity: number;
    characterType: number;
}

@Injectable()
export class LobbyService {
    private readonly logger = new Logger(LobbyService.name);
    private onlineUsers = new Map<string, UserLobbyState>(); // userId -> State
    private socketToUser = new Map<string, string>(); // socketId -> userId

    constructor(private prisma: PrismaClient) { }

    async joinLobby(userId: string, socketId: string) {
        // Determine user details (fetch from DB if needed for first time, or pass from token/gateway)
        // For now, we fetch minimal info to show in lobby
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, username: true, avatar: true, characterType: true },
        });

        if (!user) {
            throw new Error("User not found");
        }

        // Assign default spawn position
        const state: UserLobbyState = {
            userId: user.id,
            socketId,
            username: user.username || "Anonymous", // Fallback
            avatar: user.avatar || "", // Fallback if avatar is null
            title: "Novice Farmer", // TODO: Fetch real title/badge
            x: 0,
            y: 0,
            lastActivity: Date.now(),
            characterType: (user as any).characterType ?? 1,
        };

        this.onlineUsers.set(userId, state);
        this.socketToUser.set(socketId, userId);

        this.logger.log(`User ${user.username} joined lobby at (${state.x}, ${state.y})`);
        return state;
    }

    leaveLobby(socketId: string) {
        const userId = this.socketToUser.get(socketId);
        if (userId) {
            this.onlineUsers.delete(userId);
            this.socketToUser.delete(socketId);
            this.logger.log(`User ${userId} left lobby`);
            return userId;
        }
        return null;
    }

    updatePosition(userId: string, x: number, y: number, zone?: string) {
        const state = this.onlineUsers.get(userId);
        if (state) {
            state.x = x;
            state.y = y;
            state.zone = zone;
            state.lastActivity = Date.now();
            return state;
        }
        return null;
    }

    getAllUsers() {
        return Array.from(this.onlineUsers.values());
    }

    getNearbyUsers(userId: string, range: number = 100) {
        const center = this.onlineUsers.get(userId);
        if (!center) return [];

        const nearby: UserLobbyState[] = [];
        for (const user of this.onlineUsers.values()) {
            if (user.userId === userId) continue;

            const dist = Math.sqrt(
                Math.pow(user.x - center.x, 2) + Math.pow(user.y - center.y, 2)
            );

            if (dist <= range) {
                nearby.push(user);
            }
        }
        return nearby;
    }

    getUserBySocketId(socketId: string) {
        const userId = this.socketToUser.get(socketId);
        return userId ? this.onlineUsers.get(userId) : null;
    }
}
