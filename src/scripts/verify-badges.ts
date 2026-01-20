import { PrismaClient } from "@prisma/client";
import { SoulboundTokenService } from "../soulbound-token/soulbound-token.service";

async function main() {
    const prisma = new PrismaClient();
    const service = new SoulboundTokenService(prisma);

    // Use the same user from previous steps
    const userWallet = "0x28df6d086baf8deba8b3a0e0c851c7b65c9ddf58";
    const user = await prisma.user.findFirst({ where: { walletAddress: userWallet } });

    if (!user) {
        console.error("User not found!");
        process.exit(1);
    }

    console.log(`👤 User: ${user.walletAddress} (${user.id})`);

    // 1. Get Badge Configs (with ownership)
    console.log("\n📋 Checking Badge List (getBadgeConfigs)...");
    const badges = await service.getBadgeConfigs(user.id);

    const owned = badges.filter(b => b.isOwned);
    const available = badges.filter(b => !b.isOwned);

    console.log(`✅ Total Badges Defined: ${badges.length}`);
    console.log(`✅ Owned Badges: ${owned.length}`);
    owned.forEach(b => console.log(`   - [OWNED] ${b.name} (${b.type})`));

    console.log(`✅ Available Badges: ${available.length}`);
    // available.forEach(b => console.log(`   - [AVAILABLE] ${b.name} (${b.type})`));

    // 2. Simulate checking badges (checkAndIssueBadges)
    console.log("\n🔄 Running Auto-Check (checkAndIssueBadges)...");
    const result = await service.checkAndIssueBadges(user.id);
    console.log(result.message);

    // 3. Re-check list
    if (result.issued.length > 0) {
        console.log("\n📋 Re-checking Badge List...");
        const updatedBadges = await service.getBadgeConfigs(user.id);
        const newOwned = updatedBadges.filter(b => b.isOwned);
        console.log(`✅ Owned Badges Now: ${newOwned.length}`);
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        const prisma = new PrismaClient();
        await prisma.$disconnect();
    });
