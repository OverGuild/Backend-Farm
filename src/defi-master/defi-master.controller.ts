import { Controller, Post, Body } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { DefiMasterService } from "./defi-master.service";
import { AskDefiMasterDto } from "./dto/ask-defi-master.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";

@ApiTags("DefiMaster")
@Controller("defi-master")
export class DefiMasterController {
  constructor(private readonly defiMasterService: DefiMasterService) {}

  @Post("ask")
  async ask(@CurrentUser() user: any, @Body() dto: AskDefiMasterDto) {
    return this.defiMasterService.ask(user.sub, dto);
  }
}
