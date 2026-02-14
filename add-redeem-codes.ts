import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const codesToAdd: string[] = [];
  for (let i = 1; i <= 10; i++) {
    codesToAdd.push(`testcode${i}`);
  }

  console.log(`Adding ${codesToAdd.length} redemption codes...`);

  for (const code of codesToAdd) {
    try {
      const existing = await prisma.redemptionCode.findUnique({
        where: { code }
      });

      if (existing) {
        console.log(`Code ${code} already exists, updating...`);
        await prisma.redemptionCode.update({
          where: { code },
          data: {
            type: 'GOLD',
            reward: { amount: 100 },
            maxUses: 10000, // High limit for friends
            expiresAt: null // No expiration
          }
        });
      } else {
        console.log(`Creating code ${code}...`);
        await prisma.redemptionCode.create({
          data: {
            code,
            type: 'GOLD',
            reward: { amount: 100 },
            maxUses: 10000,
            expiresAt: null
          }
        });
      }
    } catch (error) {
      console.error(`Error processing code ${code}:`, error);
    }
  }

  console.log('Finished adding redemption codes.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
