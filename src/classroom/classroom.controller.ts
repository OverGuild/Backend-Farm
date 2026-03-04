import { Controller, Get, Post, Body } from "@nestjs/common";
import { ApiTags, ApiOperation } from "@nestjs/swagger";
import { Public } from "../auth/decorators/public.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { ClassroomService } from "./classroom.service";
import { ChatDto, CompleteQuestDto, CreateAdminConfigDto } from "./dto";

@ApiTags("classroom")
@Controller("classroom")
export class ClassroomController {
  constructor(private readonly classroomService: ClassroomService) {}

  @Post("chat")
  @ApiOperation({ summary: "Chat with Teacher or Mentor agent" })
  async chat(@CurrentUser("sub") userId: string, @Body() dto: ChatDto) {
    return this.classroomService.chat(userId, dto);
  }

  @Get("lesson")
  @Public()
  @ApiOperation({ summary: "Get the latest AI-generated daily lesson" })
  async getLesson() {
    return this.classroomService.getLesson();
  }

  @Get("quest/active")
  @ApiOperation({
    summary: "Get the active weekly quest and completion status",
  })
  async getActiveQuest(@CurrentUser("sub") userId: string) {
    return this.classroomService.getActiveQuest(userId);
  }

  @Post("quest/complete")
  @ApiOperation({ summary: "Submit proof of quest completion (on-chain tx)" })
  async completeQuest(
    @CurrentUser("sub") userId: string,
    @Body() dto: CompleteQuestDto,
  ) {
    return this.classroomService.completeQuest(userId, dto);
  }

  @Get("skills")
  @ApiOperation({ summary: "Get unlocked skills for current user" })
  async getSkills(@CurrentUser("sub") userId: string) {
    return this.classroomService.getSkills(userId);
  }

  @Post("config")
  @ApiOperation({
    summary: "Create and activate a new weekly quest config (Admin)",
  })
  async setActiveConfig(
    @CurrentUser("walletAddress") walletAddress: string,
    @Body() dto: CreateAdminConfigDto,
  ) {
    return this.classroomService.setActiveConfig(walletAddress, dto);
  }
}
