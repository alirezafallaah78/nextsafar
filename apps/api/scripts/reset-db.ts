import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function main() {
  // غیرفعال کردن FK و حذف همه جداول
  const tables: { tablename: string }[] = await prisma.$queryRawUnsafe(
    `SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename NOT IN ('_prisma_migrations')`
  );
  console.log(`🗑️  پاک کردن ${tables.length} جدول...`);
  for (const { tablename } of tables) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE "${tablename}" RESTART IDENTITY CASCADE`);
  }
  console.log('✅ همه جداول خالی شد.');

  // ساخت نقش‌ها + سوپرادمین
  const superAdmin = await prisma.role.create({ data: { name: 'super_admin', displayName: 'سوپر ادمین' } });
  await prisma.role.create({ data: { name: 'admin', displayName: 'ادمین' } });
  const hash = await bcrypt.hash('Admin@1234', 10);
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

  // پاک کردن رسانه‌های آپلودشده
  const uploadDir = path.join(process.cwd(), 'uploads', 'media');
  if (fs.existsSync(uploadDir)) {
    const files = fs.readdirSync(uploadDir);
    for (const f of files) fs.unlinkSync(path.join(uploadDir, f));
    console.log(`🗑️  ${files.length} رسانه پاک شد.`);
  } else {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  console.log('');
  console.log('🎉 ریست کامل موفق بود.');
  console.log('   login mobile: 09120000000');
  console.log('   login password: Admin@1234');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
