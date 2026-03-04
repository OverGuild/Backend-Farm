import { Module } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { FriendService } from "./friend.service";
import { FriendController } from "./friend.controller";
import { BlockchainModule } from "../blockchain/blockchain.module";

@Module({
  imports: [BlockchainModule],
  providers: [FriendService, PrismaClient],
  controllers: [FriendController],
  exports: [FriendService],
})
export class FriendModule {}
