import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const tables: { tablename: string }[] = await prisma.$queryRawUnsafe(
    `SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename <> '_prisma_migrations'`
  );
  for (const { tablename } of tables) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE "${tablename}" RESTART IDENTITY CASCADE`);
  }

  const superAdmin = await prisma.role.create({ data: { name: 'super_admin', displayName: 'سوپر ادمین' } });
  await prisma.role.create({ data: { name: 'admin', displayName: 'ادمین' } });

  const password = 'Admin@1234';
  const hash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      mobile: '09120000000',
      firstName: 'Super',
      lastName: 'Admin',
      passwordHash: hash,
      isActive: true,
      roles: { create: [{ roleId: superAdmin.id }] },
    },
  });

  console.log('✅ DB reset complete (no test data).');
  console.log('   login mobile: 09120000000  password: ' + password);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
