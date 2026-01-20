import {
    Logger,
    UseGuards,
} from "@nestjs/common";
import {
    MessageBody,
    OnGatewayConnection,
    OnGatewayDisconnect,
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer,
    ConnectedSocket,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { MissionService } from "./mission.service";
import { JwtService } from "@nestjs/jwt";

@WebSocketGateway({
    cors: {
        origin: "*",
    },
    namespace: "mission",
})
export class MissionGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private readonly logger = new Logger(MissionGateway.name);

    constructor(
        private readonly missionService: MissionService,
        private readonly jwtService: JwtService
    ) { }

    async handleConnection(client: Socket) {
        try {
            const token =
                client.handshake.auth?.token || client.handshake.query?.token;

            if (!token) {
                // this.logger.warn(`Client ${client.id} tried to connect without token`);
                // Optional: disconnect if strict, or allow but limit functionality
                client.disconnect();
                return;
            }

            const payload = await this.jwtService.verifyAsync(token);
            client.data.user = payload;

            // Join user room for targeted updates
            const userRoom = `user:${payload.sub}`;
            await client.join(userRoom);

            this.logger.log(`Client connected: ${client.id} (User: ${payload.sub})`);
        } catch (error) {
            this.logger.error(`Connection unauthorized: ${client.id}`);
            client.disconnect();
        }
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Client disconnected: ${client.id}`);
    }

    @SubscribeMessage("mission:submit_proof")
    async handleSubmitProof(
        @ConnectedSocket() client: Socket,
        @MessageBody() payload: { missionId: string; proof: string }
    ) {
        try {
            const userId = client.data.user?.sub;
            if (!userId) {
                return { error: "Unauthorized" };
            }

            const result = await this.missionService.submitProof(userId, payload.missionId, payload.proof);

            // Reply to sender
            client.emit("mission:updated", result);

            return result;
        } catch (error) {
            this.logger.error(`Error submitting proof: ${error.message}`);
            return { error: error.message };
        }
    }

    @SubscribeMessage("mission:claim_reward")
    async handleClaimReward(
        @ConnectedSocket() client: Socket,
        @MessageBody() payload: { missionId: string } // This should be the DB ID usually, but service might expect different
    ) {
        try {
            const userId = client.data.user?.sub;
            if (!userId) return { error: "Unauthorized" };

            // Service.claimReward expects (userId, missionDbId)
            const result = await this.missionService.claimReward(userId, payload.missionId);

            client.emit("mission:claimed", result);
            return result;
        } catch (error) {
            this.logger.error(`Error claiming reward: ${error.message}`);
            return { error: error.message };
        }
    }
}
