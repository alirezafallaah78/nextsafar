/* یک‌بار اجرا پس از دیپلوی:
   pnpm --filter @nextsafar/db exec tsx prisma/backfill-fixed-primary-rates.ts
   نرخ‌های قدیمیِ ارز اصلیِ واحدها را حذف و TourDateهای تورهای دارای نرخ ثابت را بازمحاسبه می‌کند. */
import { PrismaClient, TourRateType } from '@prisma/client';
const prisma = new PrismaClient();

const RATE_FIELD: Record<TourRateType, string> = { DOUBLE: 'doublePrice', SINGLE: 'singlePrice', EXTRA_BED: 'extraBedPrice', CHILD_NO_BED: 'childNoBedPrice', INFANT: 'infantPrice' };
const RATE_KEY: Record<TourRateType, string> = { DOUBLE: 'double', SINGLE: 'single', EXTRA_BED: 'extraBed', CHILD_NO_BED: 'childNoBed', INFANT: 'infant' };
const ALL = Object.keys(RATE_FIELD) as TourRateType[];
const num = (v: any) => Number(v) || 0;

async function main() {
  const tours = await prisma.tour.findMany({
    include: {
      dates: { include: { adjustments: true } },
      hotelRelations: { include: { prices: true } },
      hotelPackages: { include: { prices: true } },
      cabinCategories: { include: { prices: true } },
      cruiseSegments: { include: { prices: true } },
    },
  });
  for (const t of tours) {
    const fixed: any = t.fixedPrimaryRates;
    if (!fixed || !Object.values(fixed).some((v) => num(v) > 0)) continue;
    const primary = t.primaryCurrency;
    const currencies = t.secondaryCurrency ? [primary, t.secondaryCurrency] : [primary];

    // ۱) حذف نرخ‌های قدیمیِ ارز اصلیِ واحدها (منبع یکتا از این به بعد = fixedPrimaryRates)
    const d1 = await prisma.tourHotelPrice.deleteMany({ where: { currency: primary, relation: { tourId: t.id } } });
    const d2 = await prisma.tourHotelPackagePrice.deleteMany({ where: { currency: primary, package: { tourId: t.id } } });
    const d3 = await prisma.tourCabinPrice.deleteMany({ where: { currency: primary, cabin: { tourId: t.id } } });

    // ۲) بازسازی واحدها/بخش‌ها از ردیف‌های باقی‌مانده
    const units: any[] = t.tourKind === 'COMBINED' ? t.hotelPackages : (t.tourKind === 'CRUISE' || t.tourKind === 'TRAIN') ? t.cabinCategories : t.hotelRelations;
    const unitPrices = units.map((u) => ({ id: u.id, prices: Object.fromEntries((u as any).prices.map((p: any) => [p.currency, p])) }));
    const segments = t.cruiseSegments.map((s) => ({ id: s.id, prices: Object.fromEntries(s.prices.map((p) => [p.currency, p])) }));
    const discounts = (t.discounts ?? {}) as Record<string, number>;

    // ۳) بازمحاسبهٔ هر تاریخ — دقیقاً مطابق منطق جدید computeDatePrices
    for (const d of t.dates) {
      const computed: Record<string, Record<string, number>> = {};
      for (const cur of currencies) {
        const isFixed = cur === primary;
        const segSum: Record<string, number> = {}; const segDelta: Record<string, number> = {};
        for (const r of ALL) {
          segSum[RATE_KEY[r]] = segments.reduce((s, sg) => s + num((sg.prices as any)[cur]?.[RATE_FIELD[r]]), 0) + (isFixed ? num(fixed[RATE_FIELD[r]]) : 0);
          segDelta[RATE_KEY[r]] = d.adjustments.filter((a) => a.segmentId && a.currency === cur && a.rateType === r).reduce((s, a) => s + a.delta, 0);
        }
        const withCur = isFixed ? unitPrices : unitPrices.filter((u) => (u.prices as any)[cur]);
        computed[cur] = {};
        for (const r of ALL) {
          const common = segSum[RATE_KEY[r]] + segDelta[RATE_KEY[r]];
          if (!withCur.length) { computed[cur][RATE_KEY[r]] = Math.max(0, Math.round(common)); continue; }
          let min = Infinity;
          for (const u of withCur) {
            const base = isFixed ? 0 : num((u.prices as any)[cur]?.[RATE_FIELD[r]]);
            const adj = d.adjustments.find((a) => a.currency === cur && a.rateType === r && ((a.relationId && a.relationId === u.id) || (a.packageId && a.packageId === u.id) || (a.cabinId && a.cabinId === u.id)));
            min = Math.min(min, base + common + (adj?.delta ?? 0));
          }
          computed[cur][RATE_KEY[r]] = Number.isFinite(min) ? Math.max(0, Math.round(min)) : Math.max(0, Math.round(common));
        }
      }
      const disc = num(discounts[primary]); const p = computed[primary]; const aft = (v: number) => Math.round(v * (1 - disc / 100));
      await prisma.tourDate.update({ where: { id: d.id }, data: { computedPrices: computed, adultPrice: aft(p.double), singlePrice: aft(p.single), childPrice: aft(p.childNoBed), infantPrice: aft(p.infant) } });
    }
    console.log(`OK ${t.title} — حذف ${d1.count + d2.count + d3.count} نرخ قدیمی ${primary}، بازمحاسبهٔ ${t.dates.length} تاریخ`);
  }
  console.log('تمام شد.');
}
main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
