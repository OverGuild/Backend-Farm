import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { LandController } from "./land.controller";
import { LandService } from "./land.service";

@Module({
  imports: [PrismaModule],
  controllers: [LandController],
  providers: [LandService],
  exports: [LandService],
})
export class LandModule { }
