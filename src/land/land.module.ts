import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { UserModule } from "../user/user.module";
import { LandController } from "./land.controller";
import { LandService } from "./land.service";
import { LandRepository } from "./land.repository";
import { PlantRepository } from "../plant/plant.repository";

@Module({
  imports: [PrismaModule, UserModule],
  controllers: [LandController],
  providers: [LandService, LandRepository, PlantRepository],
  exports: [LandService, LandRepository],
})
export class LandModule { }
