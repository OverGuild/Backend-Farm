import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const walletAddress = '0x4f1520a72afcd84092c23eb115a2aefeac24145b';
  const waterAmount = 9999;

  // Find user
  const user = await prisma.user.findFirst({
    where: { walletAddress: { equals: walletAddress, mode: 'insensitive' } }
  });

  if (!user) {
    console.log('User not found for wallet:', walletAddress);
    return;
  }

  console.log('Found user:', user.id);

  // Check if user already has WATER in inventory
  const existingWater = await prisma.inventoryItem.findFirst({
    where: {
      userId: user.id,
      itemType: 'WATER'
    }
  });

  if (existingWater) {
    // Update existing water amount
    const updated = await prisma.inventoryItem.update({
      where: { id: existingWater.id },
      data: { amount: existingWater.amount + waterAmount }
    });
    console.log('Before:', existingWater.amount);
    console.log('After:', updated.amount);
  } else {
    // Create new water inventory item
    const created = await prisma.inventoryItem.create({
      data: {
        userId: user.id,
        itemType: 'WATER',
        amount: waterAmount,
        location: 'BACKPACK'
      }
    });
    console.log('Created new water inventory:', created.amount);
  }

  console.log(`Success! Added ${waterAmount} water to user`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
