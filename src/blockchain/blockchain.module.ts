import { Module } from "@nestjs/common";
import { ContractsClient } from "./contracts.client";

@Module({
  providers: [ContractsClient],
  exports: [ContractsClient],
})
export class BlockchainModule {}
