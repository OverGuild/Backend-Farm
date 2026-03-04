import { Module } from "@nestjs/common";
import { FriendCardsController } from "./friend-cards.controller";
import { FriendCardsService } from "./friend-cards.service";
import { BlockchainModule } from "../blockchain/blockchain.module";

@Module({
  imports: [BlockchainModule],
  controllers: [FriendCardsController],
  providers: [FriendCardsService],
})
export class FriendCardsModule {}
