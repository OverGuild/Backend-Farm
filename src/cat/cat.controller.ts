import { Body, Controller, Get, Patch, Post, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { CatService } from "./cat.service";
import { ClaimCatDto, UpdateCatDto } from "./dto";

@ApiTags("Cyber Cat")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("cat")
export class CatController {
  constructor(private readonly catService: CatService) {}

  @Post("claim")
  @ApiOperation({
    summary: "Claim a new Cyber Cat",
    description:
      "Claim one of the 7 types of Cyber Cats. Can only be done once per user.",
  })
  @ApiResponse({
    status: 201,
    description: "Cyber Cat successfully claimed",
    schema: {
      example: {
        cat: {
          id: "50be25d9-48k2-bc17-8e6c-7f51197779b2",
          userId: "user-uuid-1234",
          catType: 1,
          name: null,
          level: 1,
          xp: 0,
          mood: "happy",
        },
        contractAddress: "0x4748FEB6Fb3335476154df7da978A48769509eF1",
        chainId: 421614,
      },
    },
  })
  @ApiResponse({ status: 409, description: "CyberCat already claimed" })
  claim(@CurrentUser() user: { sub: string }, @Body() dto: ClaimCatDto) {
    return this.catService.claim(user.sub, dto);
  }

  @Get()
  @ApiOperation({
    summary: "Get Cyber Cat data",
    description:
      "Returns the user current Cyber Cat and its mapped on-chain balance levels from the FriendCards contract.",
  })
  @ApiResponse({
    status: 200,
    description: "Cyber Cat retrieved successfully",
    schema: {
      example: {
        cat: {
          id: "50be25d9-48k2-bc17-8e6c-7f51197779b2",
          userId: "user-uuid-1234",
          catType: 1,
          level: 1,
          xp: 0,
          mood: "happy",
        },
        onChain: {
          catType: 1,
          balances: [1, 0, 0, 0, 0, 0, 0],
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: "No CyberCat found — claim one first",
  })
  get(@CurrentUser() user: { sub: string; walletAddressEvm?: string }) {
    return this.catService.get(user.sub, user.walletAddressEvm ?? null);
  }

  @Patch()
  @ApiOperation({
    summary: "Update Cyber Cat stats",
    description:
      "Update the off-chain properties of the cyber cat including name, mood, feed time, and current stats.",
  })
  @ApiResponse({
    status: 200,
    description: "Cyber Cat updated successfully",
  })
  @ApiResponse({ status: 404, description: "No CyberCat found" })
  update(@CurrentUser() user: { sub: string }, @Body() dto: UpdateCatDto) {
    return this.catService.update(user.sub, dto);
  }
}
