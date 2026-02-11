import { Controller, Post, Body } from "@nestjs/common";
import { TarotService } from "./tarot.service";
import { DrawTarotDto } from "./dto/draw-tarot.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";

@Controller("tarot")
export class TarotController {
  constructor(private readonly tarotService: TarotService) {}

  @Post("interpret")
  async interpret(@CurrentUser() user: any, @Body() dto: DrawTarotDto) {
    return this.tarotService.interpret(user.sub, dto);
  }
}
