import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const walletAddress = '0xc8950dd7be71804c50d009f01ef06b94bc86bd22';
  const gemAmount = 99999;

  console.log(`Searching for user with wallet: ${walletAddress}`);

  // Find user
  const user = await prisma.user.findFirst({
    where: { walletAddress: { equals: walletAddress, mode: 'insensitive' } }
  });

  if (!user) {
    console.log('User not found for wallet:', walletAddress);
    return;
  }

  console.log('Found user:', user.id);
  console.log('Current gems:', user.balanceGem);

  // Update gems
  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: { balanceGem: user.balanceGem + gemAmount }
  });

  console.log('Updated gems:', updatedUser.balanceGem);
  console.log(`Success! Added ${gemAmount} gems to user`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
