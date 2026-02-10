import { Module } from "@nestjs/common";
import { TarotController } from "./tarot.controller";
import { TarotService } from "./tarot.service";
import { UserModule } from "../user/user.module";
import { ConfigModule } from "@nestjs/config";

@Module({
  imports: [UserModule, ConfigModule],
  controllers: [TarotController],
  providers: [TarotService],
})
export class TarotModule {}
