import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    console.log("🛠️  Fixing migration history to avoid reset...");

    // 1. Rename the reordered migration in the history table
    const oldNamePrefix = "20251204095059";
    const newName = "20251204150000_fix_schema_ids";

    console.log(`> Renaming migration ${oldNamePrefix}* to ${newName}`);

    // Note: migration_name in _prisma_migrations is the full name. 
    // We use LIKE to match the prefix just in case the suffix differs slightly in DB, 
    // but usually it's "timestamp_name".
    const valid = await prisma.$queryRaw<any[]>`SELECT * FROM "_prisma_migrations" WHERE migration_name LIKE ${oldNamePrefix + '%'}`;

    if (valid.length > 0) {
        const updated = await prisma.$executeRaw`
        UPDATE "_prisma_migrations" 
        SET migration_name = ${newName} 
        WHERE migration_name LIKE ${oldNamePrefix + '%'}
    `;
        console.log(`✅ Updated migration name: ${updated} row(s) affected.`);
    } else {
        console.log(`⚠️  Migration ${oldNamePrefix} not found in DB history. Skipping rename.`);
    }

    // 2. Remove the missing migration record (phantom migration 20251204142000)
    // This prevents Prisma from asking for a reset due to "migrations applied locally but missing".
    const missingMigration = "20251204142000_fix_schema_types";
    console.log(`> Removing phantom migration record: ${missingMigration}`);

    const deleted = await prisma.$executeRaw`
    DELETE FROM "_prisma_migrations"
    WHERE migration_name = ${missingMigration}
  `;

    if (deleted > 0) {
        console.log(`✅ Removed phantom migration: ${deleted} row(s) affected.`);
    } else {
        console.log(`ℹ️  Phantom migration not found in DB.`);
    }

    console.log("🎉 History fix complete. Now run 'pnpm prisma migrate dev' to verify.");
}

main()
    .catch((e) => {
        console.error("❌ Error fixing migrations:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
