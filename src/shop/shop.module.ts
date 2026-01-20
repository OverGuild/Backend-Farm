import { Module } from "@nestjs/common";
import { ShopService } from "./shop.service";
import { ShopController } from "./shop.controller";
import { InventoryModule } from "../inventory/inventory.module";
import { ProgressionModule } from "../progression/progression.module";
import { LandModule } from "../land/land.module";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [InventoryModule, ProgressionModule, LandModule, PrismaModule],
  controllers: [ShopController],
  providers: [ShopService],
  exports: [ShopService],
})
export class ShopModule { }
