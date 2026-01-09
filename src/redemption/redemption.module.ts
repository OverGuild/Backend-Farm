import { Module } from "@nestjs/common";
import { RedemptionController } from "./redemption.controller";
import { RedemptionService } from "./redemption.service";
import { SeedModule } from "../seed/seed.module";
import { SoulboundTokenModule } from "../soulbound-token/soulbound-token.module";
import { PrismaService } from "../prisma.service";

@Module({
    imports: [SeedModule, SoulboundTokenModule],
    controllers: [RedemptionController],
    providers: [RedemptionService, PrismaService],
})
export class RedemptionModule { }
