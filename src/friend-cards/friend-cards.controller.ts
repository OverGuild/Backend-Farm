import { Controller, Get, Param, Req, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { FriendCardsService } from "./friend-cards.service";

@ApiTags("Friend Cards")
@Controller("friend-cards")
export class FriendCardsController {
  constructor(private readonly friendCardsService: FriendCardsService) {}

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Get my FriendCard balances",
    description:
      "Fetches the authenticated user's FriendCard NFT balances from the EVM smart contract.",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully fetched current user's card balances on-chain.",
    schema: {
      example: {
        address: "0xd5ff68d3176e0bf698563e694ba5e7133584754c",
        balances: [1, 0, 0, 2, 0, 0, 0],
        cards: [
          { id: 1, name: "ORIGIN_CAT", balance: 1 },
          { id: 2, name: "MYSTIC_CAT", balance: 0 },
          { id: 3, name: "SCHOLAR_CAT", balance: 0 },
          { id: 4, name: "TIME_CAT", balance: 2 },
          { id: 5, name: "NINJA_CAT", balance: 0 },
          { id: 6, name: "SCOUT_CAT", balance: 0 },
          { id: 7, name: "BUILDER_CAT", balance: 0 },
        ],
      },
    },
  })
  @Get()
  getOwn(@Req() req) {
    const address = req.user.walletAddressEvm ?? "";
    return this.friendCardsService.getBalances(address);
  }

  @ApiOperation({
    summary: "Get FriendCard balances by address",
    description:
      "Public endpoint to read card balances of any given EVM wallet address.",
  })
  @ApiParam({
    name: "address",
    description: "The EVM wallet address to lookup",
    example: "0xd5ff68d3176e0bf698563e694ba5e7133584754c",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully fetched the requested address's card balances.",
    schema: {
      example: {
        address: "0xd5ff68d3176e0bf698563e694ba5e7133584754c",
        balances: [0, 0, 1, 0, 0, 0, 0],
        cards: [
          { id: 1, name: "ORIGIN_CAT", balance: 0 },
          { id: 2, name: "MYSTIC_CAT", balance: 0 },
          { id: 3, name: "SCHOLAR_CAT", balance: 1 },
          { id: 4, name: "TIME_CAT", balance: 0 },
          { id: 5, name: "NINJA_CAT", balance: 0 },
          { id: 6, name: "SCOUT_CAT", balance: 0 },
          { id: 7, name: "BUILDER_CAT", balance: 0 },
        ],
      },
    },
  })
  @Get(":address")
  getByAddress(@Param("address") address: string) {
    return this.friendCardsService.getBalances(address);
  }
}
