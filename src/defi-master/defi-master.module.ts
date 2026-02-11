import { Module } from "@nestjs/common";
import { DefiMasterController } from "./defi-master.controller";
import { DefiMasterService } from "./defi-master.service";
import { UserModule } from "../user/user.module";
import { ConfigModule } from "@nestjs/config";

@Module({
  imports: [UserModule, ConfigModule],
  controllers: [DefiMasterController],
  providers: [DefiMasterService],
})
export class DefiMasterModule {}
