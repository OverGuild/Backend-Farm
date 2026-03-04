import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios, { AxiosInstance } from "axios";

@Injectable()
export class AiTeacherClient {
  private readonly logger = new Logger(AiTeacherClient.name);
  private readonly client: AxiosInstance;

  constructor(private readonly config: ConfigService) {
    const url =
      config.get<string>("AI_TEACHER_SERVICE_URL") ||
      "https://agent.overguild.com";
    this.client = axios.create({
      baseURL: url,
      timeout: 30_000,
      headers: { "Content-Type": "application/json" },
    });
  }

  async chat(params: {
    agentId: "teacher" | "mentor";
    message: string;
    reputationScore: number;
  }): Promise<{ type: string; content: string }> {
    const contextPrefix = `[User Web3 reputation: ${params.reputationScore}/1000]\n`;
    try {
      const { data } = await this.client.post("/api/chat", {
        agentId: params.agentId,
        message: contextPrefix + params.message,
      });
      const content: string =
        data?.response ?? data?.content ?? data?.message ?? "";
      return { type: "message", content };
    } catch (error) {
      this.logger.error("AI teacher call failed", error.message);
      return { type: "message", content: "AI teacher unavailable. Try again." };
    }
  }
}
