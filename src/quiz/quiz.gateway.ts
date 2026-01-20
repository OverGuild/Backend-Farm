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
import { QuizService } from "./quiz.service";
import { JwtService } from "@nestjs/jwt";
import { SubmitAnswerDto } from "./dto/submit-answer.dto";

@WebSocketGateway({
    cors: {
        origin: "*",
    },
    namespace: "quiz",
})
export class QuizGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private readonly logger = new Logger(QuizGateway.name);

    constructor(
        private readonly quizService: QuizService,
        private readonly jwtService: JwtService
    ) { }

    async handleConnection(client: Socket) {
        try {
            const token =
                client.handshake.auth?.token || client.handshake.query?.token;

            if (!token) {
                client.disconnect();
                return;
            }

            const payload = await this.jwtService.verifyAsync(token);
            client.data.user = payload;

            const userRoom = `user:${payload.sub}`;
            await client.join(userRoom);

            this.logger.log(`Client connected to Quiz: ${client.id} (User: ${payload.sub})`);
        } catch (error) {
            this.logger.error(`Quiz Connection unauthorized: ${client.id}`);
            client.disconnect();
        }
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Quiz Client disconnected: ${client.id}`);
    }

    @SubscribeMessage("quiz:start")
    async handleStartQuiz(
        @ConnectedSocket() client: Socket,
        @MessageBody() payload: { quizId: string }
    ) {
        try {
            const userId = client.data.user?.sub;
            if (!userId) return { error: "Unauthorized" };

            const result = await this.quizService.startQuiz(payload.quizId, userId);
            client.emit("quiz:started", result);
            return result;
        } catch (error) {
            // this.logger.error(`Error starting quiz: ${error.message}`);
            return { error: error.message };
        }
    }

    @SubscribeMessage("quiz:submit")
    async handleSubmitQuiz(
        @ConnectedSocket() client: Socket,
        @MessageBody() payload: { quizId: string; answers: SubmitAnswerDto[] }
    ) {
        try {
            const userId = client.data.user?.sub;
            if (!userId) return { error: "Unauthorized" };

            const result = await this.quizService.submitQuiz(payload.quizId, userId, payload.answers);
            client.emit("quiz:result", result);
            return result;
        } catch (error) {
            this.logger.error(`Error submitting quiz: ${error.message}`);
            return { error: error.message };
        }
    }
}
