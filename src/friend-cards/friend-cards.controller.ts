import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FriendCardsService } from './friend-cards.service';

@Controller('friend-cards')
export class FriendCardsController {
  constructor(private readonly friendCardsService: FriendCardsService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  getOwn(@Req() req) {
    const address = req.user.walletAddressEvm ?? '';
    return this.friendCardsService.getBalances(address);
  }

  @Get(':address')
  getByAddress(@Param('address') address: string) {
    return this.friendCardsService.getBalances(address);
  }
}
