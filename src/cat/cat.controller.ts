import { Body, Controller, Get, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CatService } from './cat.service';
import { ClaimCatDto, UpdateCatDto } from './dto';

@UseGuards(JwtAuthGuard)
@Controller('cat')
export class CatController {
  constructor(private readonly catService: CatService) {}

  @Post('claim')
  claim(@Req() req, @Body() dto: ClaimCatDto) {
    return this.catService.claim(req.user.id, dto);
  }

  @Get()
  get(@Req() req) {
    return this.catService.get(req.user.id, req.user.walletAddressEvm ?? null);
  }

  @Patch()
  update(@Req() req, @Body() dto: UpdateCatDto) {
    return this.catService.update(req.user.id, dto);
  }
}
