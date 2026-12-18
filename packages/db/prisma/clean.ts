import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

// به ترتیب وابستگی؛ مدل‌هایی که وجود ندارند skip می‌شوند
const MODELS = [
  'payment', 'refund', 'transaction', 'invoice', 'orderItem', 'order',
  'passenger', 'lead', 'coupon', 'notification', 'syncLog', 'auditLog', 'adminActivityLog',
  'visaAppointment', 'visaCaseDocument', 'visaCase', 'visaType', 'visaChecklist', 'visaCountry',
  'tourHotelRelation', 'tourDate', 'tourItinerary', 'tourService', 'tour', 'tourCategory', 'tourDestination',
  'hotelSlug', 'hotelProviderMapping', 'hotel', 'wallet', 'refreshToken',
];

async function main() {
  console.log('🧹 Cleaning ALL business/test data (keeping roles + super admin)...');
  for (const m of MODELS) {
    const delegate = (prisma as any)[m];
    if (!delegate?.deleteMany) { console.log('– skip', m); continue; }
    try { const r = await delegate.deleteMany(); console.log('✓', m, r.count); }
    catch (e) { console.log('✗', m, (e as Error).message.split('\n')[0]); }
  }
  // کاربران نمونه حذف؛ فقط سوپرادمین می‌ماند
  try {
    await prisma.userRole.deleteMany({ where: { user: { mobile: { not: '09120000000' } } } });
    const r = await prisma.user.deleteMany({ where: { mobile: { not: '09120000000' } } });
    console.log('✓ sample users', r.count);
  } catch (e) { console.log('users:', (e as Error).message.split('\n')[0]); }
  console.log('✅ Database is clean.');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());