import { NestFactory } from "@nestjs/core";
import { AppModule } from "../app.module";
import { PlantService } from "../plant/plant.service";
import { InventoryService } from "../inventory/inventory.service";
import { ITEM_TYPES } from "../inventory/constants/item-types";
import { Logger } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

async function run() {
    const logger = new Logger("VerifyPlantRefactor");
    const app = await NestFactory.createApplicationContext(AppModule);

    const plantService = app.get(PlantService);
    const inventoryService = app.get(InventoryService);
    const prisma = new PrismaClient(); // Use direct prisma for setup/cleanup

    // Test User ID (use existing or create one)
    const TEST_USER_ID = "test-refactor-user";
    const TEST_WALLET = "0xrefactorTester";

    try {
        logger.log("--- Starting Verification ---");

        // 1. Setup User and Land
        logger.log("Setting up User and Land...");
        let user = await prisma.user.findUnique({ where: { id: TEST_USER_ID } });
        if (!user) {
            user = await prisma.user.create({
                data: {
                    id: TEST_USER_ID,
                    walletAddress: TEST_WALLET,
                    username: "RefactorTester",
                },
            });
        }

        let land = await prisma.land.findFirst({ where: { userId: TEST_USER_ID, plotIndex: 0 } });
        if (!land) {
            land = await prisma.land.create({
                data: {
                    userId: TEST_USER_ID,
                    plotIndex: 0,
                    soilQuality: { fertility: 50, hydration: 50 },
                }
            });
        }

        // Clear any existing plant
        if (await prisma.plant.findFirst({ where: { landId: land.id } })) {
            await prisma.plant.deleteMany({ where: { landId: land.id } });
            logger.log("Cleared existing plant.");
        }

        // 2. Give Assets
        logger.log("Adding Seeds and Water...");
        // SeedService expects SEED_ALGAE in STORAGE
        await inventoryService.addItem(TEST_USER_ID, { itemType: "SEED_ALGAE", amount: 1, location: "STORAGE" as any });
        await inventoryService.addItem(TEST_USER_ID, { itemType: ITEM_TYPES.WATER, amount: 5 });

        // 3. Plant Seed
        logger.log("Testing plantSeed...");
        const plantRes = await plantService.plantSeed(TEST_USER_ID, land.id, "ALGAE");
        logger.log(`Plant Result: ${JSON.stringify(plantRes)}`);
        if (!plantRes.plant) throw new Error("Plant creation failed");

        const plantId = plantRes.plant.id;

        // 4. Water Plant
        logger.log("Testing waterPlant...");
        const waterRes = await plantService.waterPlant(plantId, TEST_USER_ID);
        logger.log(`Water Result: ${JSON.stringify(waterRes)}`);
        if (waterRes.waterBalance !== 3) throw new Error("Watering logic failed (expected balance 3)");

        // 5. Get Garden
        logger.log("Testing getGarden...");
        const gardenRes = await plantService.getGarden(TEST_USER_ID);
        logger.log(`Garden Result Land 0 Status: ${gardenRes[0].status}`);
        if (gardenRes[0].status !== "GROWING") throw new Error("Garden status incorrect");

        // 6. Force Mature (Direct DB update to test Harvest)
        logger.log("Forcing Plant Maturity...");
        await prisma.plant.update({
            where: { id: plantId },
            data: { stage: "MATURE", activeGrowthHours: 999 }
        });

        // 7. Harvest
        logger.log("Testing harvestPlant...");
        const harvestRes = await plantService.harvestPlant(plantId, TEST_USER_ID);
        logger.log(`Harvest Result: ${JSON.stringify(harvestRes)}`);
        if (!harvestRes.success) throw new Error("Harvest failed");

        logger.log("--- Verification SUCCESS ---");

    } catch (error) {
        logger.error("Verification FAILED:");
        console.error(error);
    } finally {
        await app.close();
        await prisma.$disconnect();
    }
}

run();
