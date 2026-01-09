import { Module } from "@nestjs/common";
import { ShopService } from "./shop.service";
import { ShopController } from "./shop.controller";
import { InventoryModule } from "../inventory/inventory.module";
import { ProgressionModule } from "../progression/progression.module";
import { LandModule } from "../land/land.module";
import { PrismaClient } from "@prisma/client";

@Module({
  imports: [InventoryModule, ProgressionModule, LandModule],
  controllers: [ShopController],
  providers: [ShopService, PrismaClient],
  exports: [ShopService],
})
export class ShopModule { }
