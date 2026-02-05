import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { HoroscopeService } from './horoscope.service';
import { ConsultHoroscopeDto } from './dto/consult-horoscope.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Horoscope')
@ApiBearerAuth('JWT-auth')
@Controller('horoscope')
@UseGuards(JwtAuthGuard)
export class HoroscopeController {
  constructor(private readonly horoscopeService: HoroscopeService) {}

  @Post('consult')
  async consult(@CurrentUser() user: any, @Body() dto: ConsultHoroscopeDto) {
    return this.horoscopeService.consult(user.sub, dto);
  }
}
