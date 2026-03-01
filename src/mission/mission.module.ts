import { Module, forwardRef } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { MissionController } from "./mission.controller";
import { MissionService } from "./mission.service";
import { MissionGateway } from "./mission.gateway";
import { SoulboundTokenModule } from "../soulbound-token/soulbound-token.module";
import { AuthModule } from "../auth/auth.module";
import { InventoryModule } from "../inventory/inventory.module";
import { BlockchainModule } from "../blockchain/blockchain.module";

@Module({
  imports: [
    forwardRef(() => SoulboundTokenModule),
    AuthModule,
    forwardRef(() => InventoryModule),
    BlockchainModule,
  ],
  controllers: [MissionController],
  providers: [MissionService, PrismaClient, MissionGateway],
  exports: [MissionService],
})
export class MissionModule {}
