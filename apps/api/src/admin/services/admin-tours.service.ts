import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, TourStatus, TourCurrency, TourRateType } from '@prisma/client';
import { CreateAdminTourDto, UpdateAdminTourDto, AdminTourQueryDto, AdminTourStatus } from '../dto/admin-tour.dto';

type Rates = { doublePrice: number; singlePrice: number; extraBedPrice: number; childNoBedPrice: number; infantPrice: number };
type NormalHotel = { hotelId: string; nights: number; priority: number; prices: Partial<Record<TourCurrency, Rates>> };

const RATE_FIELD: Record<TourRateType, keyof Rates> = {
  DOUBLE: 'doublePrice', SINGLE: 'singlePrice', EXTRA_BED: 'extraBedPrice',
  CHILD_NO_BED: 'childNoBedPrice', INFANT: 'infantPrice',
};
const RATE_KEY: Record<TourRateType, string> = {
  DOUBLE: 'double', SINGLE: 'single', EXTRA_BED: 'extraBed', CHILD_NO_BED: 'childNoBed', INFANT: 'infant',
};
const ALL_RATES = Object.keys(RATE_FIELD) as TourRateType[];

const HOTEL_CARD_SELECT = {
  id: true, slug: true, name: true, nameEn: true, city: true, country: true,
  stars: true, rating: true, reviewsCount: true, featuredImage: true,
  galleryImages: true, shortDescription: true, publishStatus: true,
} as const;

@Injectable()
export class AdminToursService {
  constructor(private prisma: PrismaService) {}

  /* ═══ لیست ادمین ═══ */
  async findAll(query: AdminTourQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const where: Prisma.TourWhereInput = {};

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { slug: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.status) where.status = query.status as TourStatus;
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.destinationId) {
      const node = await this.prisma.tourDestination.findUnique({
        where: { id: query.destinationId }, include: { children: { select: { id: true } } },
      });
      where.destinationId = node ? { in: [node.id, ...node.children.map((c) => c.id)] } : query.destinationId;
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.tour.findMany({
        where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' },
        include: {
          category: true,
          destination: { include: { parent: { select: { id: true, name: true, slug: true } } } },
          dates: { where: { status: 'ACTIVE' }, orderBy: { startDate: 'asc' }, take: 3 },
          hotelRelations: { orderBy: { priority: 'asc' }, include: { hotel: { select: HOTEL_CARD_SELECT }, prices: true } },
          _count: { select: { dates: true, hotelRelations: true } },
        },
      }),
      this.prisma.tour.count({ where }),
    ]);
    return { success: true, data, meta: { page, per_page: limit, total, total_pages: Math.ceil(total / limit) } };
  }

  /* ═══ جزئیات کامل ═══ */
  async findOne(id: string) {
    const tour = await this.prisma.tour.findUnique({
      where: { id },
      include: {
        category: true,
        destination: { include: { parent: true } },
        dates: { orderBy: { startDate: 'asc' }, include: { adjustments: true } },
        itineraries: { orderBy: { dayNumber: 'asc' } },
        services: true,
        hotelRelations: { orderBy: { priority: 'asc' }, include: { hotel: { select: HOTEL_CARD_SELECT }, prices: true } },
      },
    });
    if (!tour) throw new NotFoundException('Tour not found');
    return { success: true, data: tour };
  }

  /* ═══ ساخت ═══ */
  async create(dto: CreateAdminTourDto) {
    const norm = await this.validateAndNormalize(dto);
    const slugTaken = await this.prisma.tour.findUnique({ where: { slug: norm.slug } });
    if (slugTaken) throw new ConflictException('این slug قبلاً استفاده شده است');

    const tour = await this.prisma.$transaction(async (tx) => {
      const created = await tx.tour.create({ data: this.tourScalarData(norm) });
      await this.writeChildren(tx, created.id, norm);
      return created;
    });
    return { success: true, data: await this.findOneRaw(tour.id) };
  }

  /* ═══ ویرایش (بازسازی کامل فرزندان) ═══ */
  async update(id: string, dto: UpdateAdminTourDto) {
    const existing = await this.prisma.tour.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Tour not found');
    const norm = await this.validateAndNormalize(dto);

    const slugTaken = await this.prisma.tour.findFirst({ where: { slug: norm.slug, id: { not: id } } });
    if (slugTaken) throw new ConflictException('این slug قبلاً استفاده شده است');

    await this.prisma.$transaction(async (tx) => {
      await tx.tour.update({ where: { id }, data: this.tourScalarData(norm) });
      await tx.tourDateHotelAdjustment.deleteMany({
        where: { OR: [{ tourDate: { tourId: id } }, { relation: { tourId: id } }] },
      });
      await tx.tourHotelRelation.deleteMany({ where: { tourId: id } });
      await tx.tourDate.deleteMany({ where: { tourId: id } });
      await tx.tourItinerary.deleteMany({ where: { tourId: id } });
      await tx.tourService.deleteMany({ where: { tourId: id } });
      await this.writeChildren(tx, id, norm);
    });
    return { success: true, data: await this.findOneRaw(id) };
  }

  async remove(id: string) {
    const existing = await this.prisma.tour.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Tour not found');
    await this.prisma.tour.delete({ where: { id } });
    return { success: true, message: 'Tour deleted' };
  }

  async changeStatus(id: string, status: AdminTourStatus) {
    const existing = await this.prisma.tour.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Tour not found');
    const tour = await this.prisma.tour.update({ where: { id }, data: { status: status as TourStatus } });
    return { success: true, data: tour };
  }

  /* ═══════════ داخلی ═══════════ */

  private findOneRaw(id: string) {
    return this.prisma.tour.findUnique({
      where: { id },
      include: {
        category: true, destination: { include: { parent: true } },
        dates: { orderBy: { startDate: 'asc' }, include: { adjustments: true } },
        itineraries: { orderBy: { dayNumber: 'asc' } }, services: true,
        hotelRelations: { orderBy: { priority: 'asc' }, include: { hotel: { select: HOTEL_CARD_SELECT }, prices: true } },
      },
    });
  }

  private async validateAndNormalize(dto: CreateAdminTourDto) {
    const primary = (dto.primaryCurrency ?? 'IRR') as TourCurrency;
    const secondary = (dto.secondaryCurrency ?? null) as TourCurrency | null;
    if (secondary && secondary === primary) throw new BadRequestException('ارز دوم باید با ارز اصلی متفاوت باشد');
    const currencies: TourCurrency[] = secondary ? [primary, secondary] : [primary];

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(dto.slug)) throw new BadRequestException('slug باید لاتین و kebab-case باشد');

    // تخفیف‌ها
    const discounts: Record<string, number> = {};
    for (const [cur, val] of Object.entries(dto.discounts ?? {})) {
      if (!currencies.includes(cur as TourCurrency)) throw new BadRequestException(`تخفیف برای ارز غیرفعال: ${cur}`);
      const n = Number(val);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw new BadRequestException('درصد تخفیف باید بین ۰ تا ۱۰۰ باشد');
      discounts[cur] = n;
    }

    // مقصد/دسته
    if (dto.destinationId) {
      const dest = await this.prisma.tourDestination.findUnique({ where: { id: dto.destinationId } });
      if (!dest) throw new BadRequestException('مقصد نامعتبر است');
    }
    if (dto.categoryId) {
      const cat = await this.prisma.tourCategory.findUnique({ where: { id: dto.categoryId } });
      if (!cat) throw new BadRequestException('دسته‌بندی نامعتبر است');
    }

    // هتل‌ها
    const hotels: NormalHotel[] = [];
    const inputHotels = dto.hotels ?? [];
    if (inputHotels.length) {
      const ids = inputHotels.map((h) => h.hotelId);
      if (new Set(ids).size !== ids.length) throw new BadRequestException('هتل تکراری در لیست تور');
      const found = await this.prisma.hotel.findMany({ where: { id: { in: ids } }, select: { id: true } });
      if (found.length !== ids.length) throw new BadRequestException('یک یا چند هتل در سیستم وجود ندارند');

      inputHotels.forEach((h, i) => {
        const prices: Partial<Record<TourCurrency, Rates>> = {};
        for (const cur of currencies) {
          const raw = (h.prices ?? {})[cur];
          if (!raw) continue;
          const r: Rates = {
            doublePrice: Number(raw.doublePrice) || 0, singlePrice: Number(raw.singlePrice) || 0,
            extraBedPrice: Number(raw.extraBedPrice) || 0, childNoBedPrice: Number(raw.childNoBedPrice) || 0,
            infantPrice: Number(raw.infantPrice) || 0,
          };
          if (r.doublePrice <= 0) throw new BadRequestException(`نرخ دبل هتل ${i + 1} در ارز ${cur} الزامی است`);
          prices[cur] = r;
        }
        if (!prices[primary]) throw new BadRequestException(`نرخ‌های ارز اصلی برای هتل ${i + 1} وارد نشده است`);
        hotels.push({ hotelId: h.hotelId, nights: h.nights ?? 0, priority: h.priority ?? i + 1, prices });
      });
    }

    // تاریخ‌ها + تعدیل‌ها
    const dates = (dto.dates ?? []).map((d, i) => {
      const start = new Date(d.startDate); const end = new Date(d.endDate);
      if (isNaN(start.getTime()) || isNaN(end.getTime())) throw new BadRequestException(`تاریخ ردیف ${i + 1} نامعتبر است (ISO میلادی بفرست)`);
      if (end < start) throw new BadRequestException(`تاریخ پایان ردیف ${i + 1} قبل از شروع است`);
      const adjustments = (d.adjustments ?? []).map((a) => {
        if (!hotels.some((h) => h.hotelId === a.hotelId)) throw new BadRequestException('تعدیل برای هتلی خارج از لیست تور');
        if (!currencies.includes(a.currency as TourCurrency)) throw new BadRequestException('تعدیل برای ارز غیرفعال');
        if (!ALL_RATES.includes(a.rateType as TourRateType)) throw new BadRequestException('نوع نرخ نامعتبر');
        if (!Number.isFinite(Number(a.delta))) throw new BadRequestException('مقدار تعدیل نامعتبر');
        return { hotelId: a.hotelId, currency: a.currency as TourCurrency, rateType: a.rateType as TourRateType, delta: Number(a.delta) };
      });
      return {
        startDate: start, endDate: end,
        totalCapacity: Number(d.totalCapacity) || 1,
        remainingCapacity: d.remainingCapacity != null ? Number(d.remainingCapacity) : Number(d.totalCapacity) || 1,
        status: d.status || 'ACTIVE', adjustments,
      };
    });

    return {
      slug: dto.slug, title: dto.title, description: dto.description ?? null,
      shortDescription: dto.shortDescription ?? null,
      categoryId: dto.categoryId ?? null, destinationId: dto.destinationId ?? null,
      status: (dto.status ?? 'DRAFT') as TourStatus,
      durationDays: dto.durationDays ?? null, durationNights: dto.durationNights ?? null,
      transportType: dto.transportType ?? null, images: dto.images ?? null,
      primary, secondary, discounts, hotels, dates,
      itineraries: dto.itineraries ?? [], services: dto.services ?? [],
    };
  }

  private tourScalarData(n: Awaited<ReturnType<AdminToursService['validateAndNormalize']>>): Prisma.TourUncheckedCreateInput {
    return {
      title: n.title, slug: n.slug, description: n.description, shortDescription: n.shortDescription,
      categoryId: n.categoryId, destinationId: n.destinationId, status: n.status,
      durationDays: n.durationDays, durationNights: n.durationNights, transportType: n.transportType,
      images: n.images ?? Prisma.JsonNull,
      primaryCurrency: n.primary, secondaryCurrency: n.secondary, discounts: n.discounts,
    } as any;
  }

  /* نوشتن فرزندان + محاسبه قیمت‌ها (داخل transaction) */
  private async writeChildren(tx: Prisma.TransactionClient, tourId: string, n: Awaited<ReturnType<AdminToursService['validateAndNormalize']>>) {
    // هتل‌ها + نرخ‌ها
    const relationByHotel = new Map<string, string>();
    for (const h of n.hotels) {
      const rel = await tx.tourHotelRelation.create({
        data: { tourId, hotelId: h.hotelId, nights: h.nights, priority: h.priority, relationType: 'MAIN' },
      });
      relationByHotel.set(h.hotelId, rel.id);
      for (const [cur, rates] of Object.entries(h.prices)) {
        await tx.tourHotelPrice.create({ data: { relationId: rel.id, currency: cur as TourCurrency, ...rates } });
      }
    }

    // تاریخ‌ها + تعدیل‌ها + قیمت محاسبه‌شده
    const currencies: TourCurrency[] = n.secondary ? [n.primary, n.secondary] : [n.primary];
    for (const d of n.dates) {
      const computed = this.computeDatePrices(n.hotels, d.adjustments, currencies);
      const disc = n.discounts[n.primary] ?? 0;
      const p = computed[n.primary] ?? { double: 0, single: 0, extraBed: 0, childNoBed: 0, infant: 0 };
      const afterDisc = (v: number) => Math.round(v * (1 - disc / 100));

      const date = await tx.tourDate.create({
        data: {
          tourId, startDate: d.startDate, endDate: d.endDate,
          totalCapacity: d.totalCapacity, remainingCapacity: d.remainingCapacity, status: d.status,
          computedPrices: computed,
          adultPrice: afterDisc(p.double), singlePrice: afterDisc(p.single),
          childPrice: afterDisc(p.childNoBed), infantPrice: afterDisc(p.infant),
        },
      });
      for (const a of d.adjustments) {
        const relationId = relationByHotel.get(a.hotelId);
        if (!relationId) continue;
        await tx.tourDateHotelAdjustment.create({
          data: { tourDateId: date.id, relationId, currency: a.currency, rateType: a.rateType, delta: a.delta },
        });
      }
    }

    for (const it of n.itineraries) {
      await tx.tourItinerary.create({
        data: { tourId, dayNumber: Number(it.dayNumber), title: it.title, description: it.description ?? '', order: Number(it.order ?? it.dayNumber) },
      });
    }
    for (const s of n.services) {
      await tx.tourService.create({ data: { tourId, name: s.name, description: s.description ?? '', isIncluded: s.isIncluded ?? true } });
    }
  }

  /* min per ارز/نرخ پس از تعدیل، قبل از تخفیف */
  private computeDatePrices(
    hotels: NormalHotel[],
    adjustments: { hotelId: string; currency: TourCurrency; rateType: TourRateType; delta: number }[],
    currencies: TourCurrency[],
  ): Record<string, Record<string, number>> {
    const out: Record<string, Record<string, number>> = {};
    for (const cur of currencies) {
      const withCur = hotels.filter((h) => h.prices[cur]);
      out[cur] = {};
      for (const rate of ALL_RATES) {
        if (!withCur.length) { out[cur][RATE_KEY[rate]] = 0; continue; }
        let min = Infinity;
        for (const h of withCur) {
          const base = h.prices[cur]![RATE_FIELD[rate]] ?? 0;
          const delta = adjustments.find((a) => a.hotelId === h.hotelId && a.currency === cur && a.rateType === rate)?.delta ?? 0;
          min = Math.min(min, base + delta);
        }
        out[cur][RATE_KEY[rate]] = Number.isFinite(min) ? Math.max(0, Math.round(min)) : 0;
      }
    }
    return out;
  }
}