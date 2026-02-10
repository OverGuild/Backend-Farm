import { Controller, Post, Body, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { DefiMasterService } from "./defi-master.service";
import { AskDefiMasterDto } from "./dto/ask-defi-master.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";

@ApiTags("DefiMaster")
@ApiBearerAuth("JWT-auth")
@Controller("defi-master")
@UseGuards(JwtAuthGuard)
export class DefiMasterController {
  constructor(private readonly defiMasterService: DefiMasterService) {}

  @Post("ask")
  async ask(@CurrentUser() user: any, @Body() dto: AskDefiMasterDto) {
    return this.defiMasterService.ask(user.sub, dto);
  }
}
