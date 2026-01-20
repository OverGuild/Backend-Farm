import { Module } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { RedemptionController } from "./redemption.controller";
import { RedemptionService } from "./redemption.service";
import { SeedModule } from "../seed/seed.module";
import { SoulboundTokenModule } from "../soulbound-token/soulbound-token.module";

@Module({
    imports: [SeedModule, SoulboundTokenModule],
    controllers: [RedemptionController],
    providers: [
        RedemptionService,
        { provide: PrismaClient, useValue: new PrismaClient() }
    ],
})
export class RedemptionModule { }
