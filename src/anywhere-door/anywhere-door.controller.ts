import { Controller, Post, Get, Body, Param, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { AnywhereDoorService } from "./anywhere-door.service";
import { TriggerBridgeDto } from "./dto";

@ApiTags("anywhere-door")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("anywhere-door")
export class AnywhereDoorController {
  constructor(private readonly anywhereDoorService: AnywhereDoorService) {}

  @Post("bridge")
  @ApiOperation({ summary: "Trigger a cross-chain bridge via CRE workflow" })
  async triggerBridge(@Body() dto: TriggerBridgeDto) {
    return this.anywhereDoorService.triggerBridge(dto);
  }

  @Get("status/:address")
  @ApiOperation({ summary: "Get latest bridge report for a user" })
  async getBridgeStatus(@Param("address") address: string) {
    return this.anywhereDoorService.getBridgeStatus(address);
  }
}
