import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const walletAddress = '0x4f1520a72afcd84092c23eb115a2aefeac24145b';
  const amount = 9999;

  // Items to add
  const itemsToAdd = [
    // Seeds
    'SEED_ALGAE',
    'SEED_MUSHROOM',
    'SEED_TREE',
    // Fruits
    'FRUIT_ALGAE',
    'FRUIT_MUSHROOM',
    'FRUIT_TREE',
  ];

  // Find user
  const user = await prisma.user.findFirst({
    where: { walletAddress: { equals: walletAddress, mode: 'insensitive' } }
  });

  if (!user) {
    console.log('User not found for wallet:', walletAddress);
    return;
  }

  console.log('Found user:', user.id);
  console.log('Adding items to STORAGE location...\n');

  for (const itemType of itemsToAdd) {
    // Check if user already has this item in inventory
    const existingItem = await prisma.inventoryItem.findFirst({
      where: {
        userId: user.id,
        itemType: itemType,
        location: 'STORAGE'
      }
    });

    if (existingItem) {
      // Update existing item amount
      const updated = await prisma.inventoryItem.update({
        where: { id: existingItem.id },
        data: { amount: existingItem.amount + amount }
      });
      console.log(`${itemType}: ${existingItem.amount} -> ${updated.amount}`);
    } else {
      // Create new inventory item
      const created = await prisma.inventoryItem.create({
        data: {
          userId: user.id,
          itemType: itemType,
          amount: amount,
          location: 'STORAGE'
        }
      });
      console.log(`${itemType}: 0 -> ${created.amount} (created)`);
    }
  }

  console.log(`\nSuccess! Added ${amount} of each seed and fruit type to user`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
