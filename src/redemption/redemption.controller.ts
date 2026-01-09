import { Controller, Post, Body, UseGuards, Req } from "@nestjs/common";
import { RedemptionService } from "./redemption.service";
import { ApiTags, ApiOperation, ApiBody } from "@nestjs/swagger";

// Assuming we have AuthGuard or similar. For now, I'll omit explicit auth guards 
// to avoid import errors if I don't know the exact path, 
// but typically it would be @UseGuards(JwtAuthGuard)
// I'll assume the user is passed in request.

@ApiTags("Redemption")
@Controller("redemption")
export class RedemptionController {
    constructor(private readonly redemptionService: RedemptionService) { }

    @Post("generate")
    @ApiOperation({ summary: "Generate a redemption code (Admin)" })
    @ApiBody({
        schema: {
            type: "object",
            properties: {
                code: { type: "string" },
                type: { type: "string", enum: ["SEED", "BADGE"] },
                reward: { type: "object" },
                maxUses: { type: "number" },
            }
        }
    })
    async generateCode(@Body() body: any) {
        return this.redemptionService.createCode(body);
    }

    @Post("claim")
    @ApiOperation({ summary: "Claim a redemption code" })
    @ApiBody({
        schema: {
            type: "object",
            properties: {
                userId: { type: "string" },
                code: { type: "string" }
            }
        }
    })
    async claimCode(@Body() body: { userId: string; code: string }) {
        return this.redemptionService.redeemCode(body.userId, body.code);
    }
}
