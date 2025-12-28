import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    OnGatewayConnection,
    OnGatewayDisconnect,
    ConnectedSocket,
    MessageBody,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { Logger } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { LobbyService } from "./lobby.service";

interface AuthenticatedSocket extends Socket {
    userId?: string;
}

@WebSocketGateway({
    cors: {
        origin: "*",
    },
    namespace: "/lobby",
})
export class LobbyGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private logger = new Logger("LobbyGateway");

    constructor(
        private lobbyService: LobbyService,
        private jwtService: JwtService
    ) { }

    async handleConnection(client: AuthenticatedSocket) {
        try {
            const token =
                client.handshake.auth?.token ||
                client.handshake.headers?.authorization?.replace("Bearer ", "");

            if (!token) {
                // Allow connection for debugging, but they won't have a userId yet
                // In prod, strictly disconnect:
                // client.disconnect();
                // return;
            }

            let userId = "";
            if (token) {
                const payload = this.jwtService.verify(token);
                userId = payload.sub || payload.id;
                client.userId = userId;
            }

            if (userId) {
                const state = await this.lobbyService.joinLobby(userId, client.id);

                // Notify user of successful join + sends current world state (all users)
                const allUsers = this.lobbyService.getAllUsers();
                client.emit("lobby_state", allUsers);

                // Notify others
                client.broadcast.emit("user_joined", state);

                this.logger.log(`User ${userId} connected to Lobby`);
            }
        } catch (error: any) {
            this.logger.error(`Connection error: ${error.message}`);
            client.disconnect();
        }
    }

    handleDisconnect(client: AuthenticatedSocket) {
        const userId = this.lobbyService.leaveLobby(client.id);
        if (userId) {
            this.server.emit("user_left", { userId });
        }
    }

    @SubscribeMessage("move")
    handleMove(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { x: number; y: number; zone?: string }
    ) {
        if (!client.userId) return;

        const updatedState = this.lobbyService.updatePosition(
            client.userId,
            data.x,
            data.y,
            data.zone
        );

        if (updatedState) {
            // Broadcast movement to everyone (simple for MVP)
            // Optimization: broadcast only to nearby or AOI (Area of Interest)
            client.broadcast.emit("user_moved", updatedState);
        }
    }

    @SubscribeMessage("chat_global")
    handleGlobalChat(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { message: string }
    ) {
        this.logger.log(`Global chat from ${client.userId}: ${data.message}`);
        if (!client.userId) {
            this.logger.warn(`Global chat rejected: No userId for ${client.id}`);
            return;
        }

        const user = this.lobbyService.getUserBySocketId(client.id);
        if (user) {
            this.server.emit("lobby_chat", {
                userId: user.userId,
                username: user.username,
                message: data.message,
                scope: 'GLOBAL',
                timestamp: new Date(),
            });
            this.logger.log(`Broadcasted GLOBAL chat from ${user.username}`);
        } else {
            this.logger.warn(`User not found in lobby for socket ${client.id}`);
        }
    }

    @SubscribeMessage("chat_proximity")
    handleProximityChat(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { message: string }
    ) {
        if (!client.userId) return;

        const user = this.lobbyService.getUserBySocketId(client.id);
        if (!user) return;

        // Radius 200 pixels for chat bubble visibility
        const nearbyUsers = this.lobbyService.getNearbyUsers(client.userId, 200);

        // Send to nearby users + sender
        const payload = {
            userId: user.userId,
            username: user.username,
            message: data.message,
            scope: 'PROXIMITY',
            timestamp: new Date(),
        };

        client.emit("lobby_chat", payload); // To self

        nearbyUsers.forEach((nearbyUser) => {
            this.server.to(nearbyUser.socketId).emit("lobby_chat", payload);
        });
    }

    @SubscribeMessage("emote")
    handleEmote(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { emoteId: string }
    ) {
        if (!client.userId) return;

        // Broadcast emote to everyone (or proximity)
        client.broadcast.emit("emote", {
            userId: client.userId,
            emoteId: data.emoteId,
        });
    }

    @SubscribeMessage("interact")
    handleInteraction(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { targetId: string; action: string }
    ) {
        if (!client.userId) return;

        // Handle actions like "WATERING"
        // Ideally this would call a Service method to perform logic (e.g., check cooldowns, update DB)
        // For MVP/Visuals:

        if (data.action === "WATERING") {
            // Just visual confirmation for now, logic handled in HTTP API usually
            this.server.emit("interaction_effect", {
                sourceId: client.userId,
                targetId: data.targetId,
                action: "WATERING",
            });
        }
    }
}
