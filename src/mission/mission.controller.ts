import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { CacheInterceptor, CacheTTL } from "@nestjs/cache-manager";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { MissionService } from "./mission.service";

@ApiTags("missions")
@Controller("missions")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth("JWT-auth")
export class MissionController {
  constructor(private readonly missionService: MissionService) {}

  @Get()
  @ApiOperation({ summary: "Get all missions for current user" })
  @ApiResponse({
    status: 200,
    description: "List of missions with progress and rewards",
    schema: {
      example: [
        {
          id: "uuid",
          missionId: "mission-social-twitter-001",
          type: "social",
          name: "Share on Twitter",
          description: "Share a screenshot...",
          progress: 0,
          target: 1,
          status: "active",
          reward: {
            xp: 50,
            reputation: 10,
            items: [
              { type: "gold", amount: 100 },
              { type: "gem", amount: 5 },
            ],
          },
          resetPeriod: "weekly",
          createdAt: "2026-01-06T...",
          updatedAt: "2026-01-06T...",
        },
      ],
    },
  })
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(300) // 5 minutes
  async getMissions(@CurrentUser("sub") userId: string) {
    return this.missionService.getUserMissions(userId);
  }

  @Post("config")
  @ApiOperation({ summary: "Create a new mission configuration (Admin)" })
  async createMissionConfig(@Body() body: any) {
    return this.missionService.createMissionConfig(body);
  }

  @Get("completed")
  @ApiOperation({ summary: "Get completed and claimed missions" })
  async getCompletedMissions(@CurrentUser("sub") userId: string) {
    return this.missionService.getCompletedMissions(userId);
  }

  @Post(":missionId/claim")
  @ApiOperation({ summary: "Claim rewards for a completed mission" })
  @ApiResponse({
    status: 200,
    description: "Mission rewards claimed successfully",
    schema: {
      example: {
        success: true,
        missionId: "mission-social-twitter-001",
        rewards: {
          xp: 50,
          reputation: 10,
          items: [
            { type: "gold", amount: 100 },
            { type: "gem", amount: 5 },
          ],
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: "Mission not completed or already claimed",
  })
  @ApiResponse({ status: 404, description: "Mission not found" })
  async claimReward(
    @CurrentUser("sub") userId: string,
    @Param("missionId") missionId: string,
  ) {
    return this.missionService.claimReward(userId, missionId);
  }

  @Post(":missionId/proof")
  @ApiOperation({ summary: "Submit proof for a mission" })
  @ApiResponse({
    status: 200,
    description: "Proof submitted successfully",
  })
  @ApiResponse({ status: 404, description: "Mission not found" })
  async submitProof(
    @CurrentUser("sub") userId: string,
    @Param("missionId") missionId: string,
    @Body("proof") proof: string,
  ) {
    return this.missionService.submitProof(userId, missionId, proof);
  }
}
