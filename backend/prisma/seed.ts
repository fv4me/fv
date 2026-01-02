import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create users
  const users = [
    { tag: 'abhijit', isAdmin: false, password: 'abhijit123' },
    { tag: 'j', isAdmin: false, password: 'j123' },
    { tag: 'aadi', isAdmin: false, password: 'aadi123' },
    { tag: 'someone', isAdmin: true, password: 'someone123' },
  ];

  for (const user of users) {
    const existingUser = await prisma.user.findUnique({
      where: { tag: user.tag },
    });

    if (!existingUser) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      await prisma.user.create({
        data: {
          tag: user.tag,
          password: hashedPassword,
          isAdmin: user.isAdmin,
        },
      });
      console.log(`✓ Created user: ${user.tag}`);
    } else {
      console.log(`- User already exists: ${user.tag}`);
    }
  }

  console.log('✓ Database seeded successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
