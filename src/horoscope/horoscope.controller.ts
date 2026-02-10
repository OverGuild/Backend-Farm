import { Controller, Post, Body } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { HoroscopeService } from "./horoscope.service";
import { ConsultHoroscopeDto } from "./dto/consult-horoscope.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";

@ApiTags("Horoscope")
@Controller("horoscope")
export class HoroscopeController {
  constructor(private readonly horoscopeService: HoroscopeService) {}

  @Post("consult")
  async consult(@CurrentUser() user: any, @Body() dto: ConsultHoroscopeDto) {
    return this.horoscopeService.consult(user.sub, dto);
  }
}
