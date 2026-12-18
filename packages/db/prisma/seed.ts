import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Minimal seed: roles + super admin only');

  const roles = await Promise.all(
    [
      { name: 'user', displayName: 'کاربر' },
      { name: 'support', displayName: 'پشتیبانی' },
      { name: 'admin', displayName: 'مدیر' },
      { name: 'super_admin', displayName: 'سوپر ادمین' },
    ].map((r) => prisma.role.upsert({ where: { name: r.name }, update: {}, create: r })),
  );

  const passwordHash = await bcrypt.hash('Admin@12345', 10);
  const admin = await prisma.user.upsert({
    where: { mobile: '09120000000' },
    update: {},
    create: {
      mobile: '09120000000',
      firstName: 'Super',
      lastName: 'Admin',
      email: 'admin@nextsafar.ir',
      passwordHash,
    },
  });

  const superRole = roles.find((r) => r.name === 'super_admin')!;
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: superRole.id } },
    update: {},
    create: { userId: admin.id, roleId: superRole.id },
  });

  console.log('✅ Done. Login: 09120000000 / Admin@12345 (رمز را عوض کن)');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());