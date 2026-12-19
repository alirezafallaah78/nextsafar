import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, TourStatus, TourCurrency, TourRateType } from '@prisma/client';
import { CreateAdminTourDto, UpdateAdminTourDto, AdminTourQueryDto, AdminTourStatus } from '../dto/admin-tour.dto';

type Rates = { doublePrice: number; singlePrice: number; extraBedPrice: number; childNoBedPrice: number; infantPrice: number };
type PriceUnit = { key: string; prices: Partial<Record<TourCurrency, Rates>> };
type NormAdj = { unitKey: string | null; segmentIndex: number | null; currency: TourCurrency; rateType: TourRateType; delta: number };

const RATE_FIELD: Record<TourRateType, keyof Rates> = { DOUBLE: 'doublePrice', SINGLE: 'singlePrice', EXTRA_BED: 'extraBedPrice', CHILD_NO_BED: 'childNoBedPrice', INFANT: 'infantPrice' };
const RATE_KEY: Record<TourRateType, string> = { DOUBLE: 'double', SINGLE: 'single', EXTRA_BED: 'extraBed', CHILD_NO_BED: 'childNoBed', INFANT: 'infant' };
const ALL_RATES = Object.keys(RATE_FIELD) as TourRateType[];
const HOTEL_CARD = { id: true, slug: true, name: true, nameEn: true, city: true, country: true, stars: true, rating: true, reviewsCount: true, featuredImage: true, galleryImages: true, shortDescription: true, publishStatus: true } as const;
const VEHICLE_CARD = { id: true, name: true, nameEn: true, slug: true, kind: true, operator: true, featuredImage: true } as const;
const DEST_INC = { include: { parent: { select: { id: true, name: true, slug: true } } } } as const;

const FULL_INCLUDE: Prisma.TourInclude = {
  
  category: true, destination: DEST_INC, vehicle: { select: VEHICLE_CARD },
  places: { orderBy: { index: 'asc' }, include: { destination: DEST_INC } },
  dates: { orderBy: { startDate: 'asc' }, include: { adjustments: true } },
  itineraries: { orderBy: { dayNumber: 'asc' } }, services: true,
  hotelRelations: { orderBy: { priority: 'asc' }, include: { hotel: { select: HOTEL_CARD }, prices: true } },
  cabinCategories: { orderBy: { priority: 'asc' }, include: { prices: true, vehicleCabinType: true } },
  cruiseSegments: { orderBy: { priority: 'asc' }, include: { prices: true, destination: DEST_INC, hotel: { select: HOTEL_CARD } } },
  hotelPackages: { orderBy: { priority: 'asc' }, include: { prices: true, items: { orderBy: { placeId: 'asc' }, include: { hotel: { select: HOTEL_CARD }, place: true } } } },
};

@Injectable()
export class AdminToursService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: AdminTourQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const where: Prisma.TourWhereInput = {};
    if (query.search) where.OR = [{ title: { contains: query.search, mode: 'insensitive' } }, { slug: { contains: query.search, mode: 'insensitive' } }, { description: { contains: query.search, mode: 'insensitive' } }];
    if (query.status) where.status = query.status as TourStatus;
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.destinationId) {
      const node = await this.prisma.tourDestination.findUnique({ where: { id: query.destinationId }, include: { children: { select: { id: true } } } });
      where.destinationId = node ? { in: [node.id, ...node.children.map((c) => c.id)] } : query.destinationId;
    }
    const [data, total] = await this.prisma.$transaction([
      this.prisma.tour.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' }, include: {
        category: true, destination: DEST_INC, vehicle: { select: VEHICLE_CARD },
        places: { orderBy: { index: 'asc' }, include: { destination: DEST_INC } },
        dates: { where: { status: 'ACTIVE' }, orderBy: { startDate: 'asc' }, take: 3 },
        hotelRelations: { orderBy: { priority: 'asc' }, include: { hotel: { select: HOTEL_CARD }, prices: true } },
        hotelPackages: { orderBy: { priority: 'asc' }, include: { prices: true, items: { include: { hotel: { select: HOTEL_CARD }, place: true } } } },
        cabinCategories: { orderBy: { priority: 'asc' }, include: { prices: true } },
        cruiseSegments: { orderBy: { priority: 'asc' }, include: { prices: true, destination: DEST_INC, hotel: { select: HOTEL_CARD } } },
        _count: { select: { dates: true, hotelRelations: true, hotelPackages: true } },
      } }),
      this.prisma.tour.count({ where }),
    ]);
    return { success: true, data, meta: { page, per_page: limit, total, total_pages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) { const data = await this.findOneRaw(id); if (!data) throw new NotFoundException('Tour not found'); return { success: true, data }; }

  async create(dto: CreateAdminTourDto) {
    const n = await this.validateAndNormalize(dto);
    if (await this.prisma.tour.findUnique({ where: { slug: n.slug } })) throw new ConflictException('این slug قبلاً استفاده شده است');
    const created = await this.prisma.$transaction(async (tx) => { const t = await tx.tour.create({ data: this.scalar(n) }); await this.writeChildren(tx, t.id, n); return t; });
    return { success: true, data: await this.findOneRaw(created.id) };
  }

  async update(id: string, dto: UpdateAdminTourDto) {
    if (!(await this.prisma.tour.findUnique({ where: { id } }))) throw new NotFoundException('Tour not found');
    const n = await this.validateAndNormalize(dto);
    if (await this.prisma.tour.findFirst({ where: { slug: n.slug, id: { not: id } } })) throw new ConflictException('این slug قبلاً استفاده شده است');
    await this.prisma.$transaction(async (tx) => {
      await tx.tour.update({ where: { id }, data: this.scalar(n) });
      await tx.tourDateHotelAdjustment.deleteMany({ where: { OR: [{ tourDate: { tourId: id } }, { relation: { tourId: id } }, { package: { tourId: id } }, { cabin: { tourId: id } }, { segment: { tourId: id } }] } });
      await tx.tourHotelRelation.deleteMany({ where: { tourId: id } });
      await tx.tourHotelPackage.deleteMany({ where: { tourId: id } });
      await tx.tourCabinCategory.deleteMany({ where: { tourId: id } });
      await tx.tourCruiseSegment.deleteMany({ where: { tourId: id } });
      await tx.tourPlace.deleteMany({ where: { tourId: id } });
      await tx.tourDate.deleteMany({ where: { tourId: id } });
      await tx.tourItinerary.deleteMany({ where: { tourId: id } });
      await tx.tourService.deleteMany({ where: { tourId: id } });
      await this.writeChildren(tx, id, n);
    });
    return { success: true, data: await this.findOneRaw(id) };
  }

  async remove(id: string) { if (!(await this.prisma.tour.findUnique({ where: { id } }))) throw new NotFoundException('Tour not found'); await this.prisma.tour.delete({ where: { id } }); return { success: true, message: 'Tour deleted' }; }
  async changeStatus(id: string, status: AdminTourStatus) { if (!(await this.prisma.tour.findUnique({ where: { id } }))) throw new NotFoundException('Tour not found'); return { success: true, data: await this.prisma.tour.update({ where: { id }, data: { status: status as TourStatus } }) }; }
  private findOneRaw(id: string) { return this.prisma.tour.findUnique({ where: { id }, include: FULL_INCLUDE }); }

  private rates(raw: any): Rates { return { doublePrice: Number(raw?.doublePrice) || 0, singlePrice: Number(raw?.singlePrice) || 0, extraBedPrice: Number(raw?.extraBedPrice) || 0, childNoBedPrice: Number(raw?.childNoBedPrice) || 0, infantPrice: Number(raw?.infantPrice) || 0 }; }

  private async validateAndNormalize(dto: CreateAdminTourDto) {
    const tourKind = (dto.tourKind ?? 'SINGLE') as 'SINGLE' | 'COMBINED' | 'CRUISE' | 'TRAIN';
    const isVehicle = tourKind === 'CRUISE' || tourKind === 'TRAIN';
    let placeCount: number | null = null;
    if (tourKind === 'COMBINED') { placeCount = Number(dto.placeCount) || 0; if (placeCount < 2 || placeCount > 6) throw new BadRequestException('تور ترکیبی باید بین ۲ تا ۶ مکان داشته باشد'); }
    const primary = (dto.primaryCurrency ?? 'IRR') as TourCurrency;
    const secondary = (dto.secondaryCurrency ?? null) as TourCurrency | null;
    if (secondary && secondary === primary) throw new BadRequestException('ارز دوم باید متفاوت از ارز اصلی باشد');
    const currencies: TourCurrency[] = secondary ? [primary, secondary] : [primary];
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(dto.slug)) throw new BadRequestException('slug باید لاتین و kebab-case باشد');
    const discounts: Record<string, number> = {};
    for (const [c, v] of Object.entries(dto.discounts ?? {})) { if (!currencies.includes(c as TourCurrency)) throw new BadRequestException(`تخفیف برای ارز غیرفعال: ${c}`); const x = Number(v); if (!Number.isFinite(x) || x < 0 || x > 100) throw new BadRequestException('درصد تخفیف باید بین ۰ تا ۱۰۰ باشد'); discounts[c] = x; }
    if (dto.destinationId && !(await this.prisma.tourDestination.findUnique({ where: { id: dto.destinationId } }))) throw new BadRequestException('مقصد نامعتبر است');
    if (dto.categoryId && !(await this.prisma.tourCategory.findUnique({ where: { id: dto.categoryId } }))) throw new BadRequestException('دسته‌بندی نامعتبر است');
    const assertHotelIds = async (ids: string[]) => { if (!ids.length) return; const found = await this.prisma.hotel.findMany({ where: { id: { in: ids } }, select: { id: true } }); if (found.length !== new Set(ids).size) throw new BadRequestException('یک یا چند هتل در سیستم وجود ندارند'); };
    const fixedPrimary = dto.fixedPrimaryRates ? this.rates(dto.fixedPrimaryRates) : null;
    if (fixedPrimary && fixedPrimary.doublePrice <= 0) throw new BadRequestException('نرخ دبل در «نرخ ثابت ارز اصلی» الزامی است');
    const priceMap = (raw: any, label: string, optional = false, isUnit = false) => {
      const out: Partial<Record<TourCurrency, Rates>> = {};
      for (const cur of currencies) {
        // وقتی نرخ ثابت فعال است، نرخ ارز اصلیِ واحدها از fixedPrimaryRates تأمین می‌شود؛
        // مقادیر قدیمی/اضافی هرگز ذخیره نمی‌شوند — منبع یکتا = نرخ ثابت
        if (isUnit && fixedPrimary && cur === primary) continue;
        if (!raw?.[cur]) continue;
        const r = this.rates(raw[cur]);
        if (r.doublePrice <= 0) throw new BadRequestException(`نرخ دبل ${label} در ارز ${cur} الزامی است`);
        out[cur] = r;
      }
      if (!optional) {
        if (!fixedPrimary && !out[primary]) throw new BadRequestException(`نرخ‌های ارز اصلی برای ${label} وارد نشده است`);
        if (fixedPrimary && secondary && isUnit && !out[secondary]) throw new BadRequestException(`نرخ‌های ارز دوم (${secondary}) برای ${label} وارد نشده است`);
      }
      return out;
    };

    // vehicle (CRUISE / TRAIN)
    let vehicleId: string | null = null; let vehicleNights: number | null = null; let cabinTypeIds = new Set<string>();
    if (isVehicle) {
      if (!dto.vehicleId) throw new BadRequestException('انتخاب کشتی/قطار الزامی است');
      const v = await this.prisma.vehicle.findUnique({ where: { id: dto.vehicleId }, include: { cabinTypes: { select: { id: true } } } });
      if (!v) throw new BadRequestException('وسیله نقلیه نامعتبر است');
      if ((tourKind === 'CRUISE' && v.kind !== 'SHIP') || (tourKind === 'TRAIN' && v.kind !== 'TRAIN')) throw new BadRequestException('نوع وسیله با نوع تور هم‌خوانی ندارد');
      vehicleId = v.id; cabinTypeIds = new Set(v.cabinTypes.map((c) => c.id));
      vehicleNights = Number(dto.vehicleNights); if (!vehicleNights || vehicleNights < 1) throw new BadRequestException('تعداد شب کروز/قطار الزامی است');
    } else if (dto.vehicleId) throw new BadRequestException('vehicleId فقط برای تور کروز/قطار مجاز است');

    // hotels (SINGLE only)
    if (tourKind === 'SINGLE') {
      const dn = Number(dto.durationNights);
      if (!dn || dn < 1) throw new BadRequestException('تعداد شب برای تور تکی الزامی است');
    }
    if (tourKind !== 'SINGLE' && (dto.hotels?.length)) throw new BadRequestException('برای این نوع تور، هتل‌ها از طریق بخش‌ها/ردیف‌ها تعریف می‌شوند');
    const hotels: (PriceUnit & { hotelId: string; nights: number; priority: number })[] = [];
    if (tourKind === 'SINGLE' && dto.hotels?.length) {
      const ids = dto.hotels.map((h) => h.hotelId); if (new Set(ids).size !== ids.length) throw new BadRequestException('هتل تکراری در لیست تور'); await assertHotelIds(ids);
      dto.hotels.forEach((h, i) => hotels.push({ key: h.hotelId, hotelId: h.hotelId, nights: h.nights ?? 0, priority: h.priority ?? i + 1, prices: priceMap(h.prices, `هتل ${i + 1}`, false, true) }));
    }

    // places + packages (COMBINED)
    const places: any[] = []; const packages: (PriceUnit & { priority: number; label: string | null; items: { placeIndex: number; hotelId: string }[] })[] = [];
    if (tourKind === 'COMBINED') {
      const inPlaces = dto.places ?? []; if (inPlaces.length !== placeCount) throw new BadRequestException(`تعداد مکان‌ها باید دقیقاً ${placeCount} باشد`);
      for (let i = 0; i < inPlaces.length; i++) { const p = inPlaces[i]; if (p.destinationId && !(await this.prisma.tourDestination.findUnique({ where: { id: p.destinationId } }))) throw new BadRequestException(`مقصد مکان ${i + 1} نامعتبر است`); places.push({ index: i + 1, destinationId: p.destinationId ?? null, nights: p.nights ?? 2, label: p.label ?? null }); }
      const inPk = dto.packages ?? []; if (!inPk.length) throw new BadRequestException('حداقل یک ردیف ترکیب هتل لازم است');
      const allHotelIds: string[] = [];
      inPk.forEach((pk, i) => { const items = pk.items ?? []; if (items.length !== placeCount) throw new BadRequestException(`ردیف ${i + 1} باید دقیقاً ${placeCount} هتل داشته باشد`); const idxs = items.map((x) => Number(x.placeIndex)); if (new Set(idxs).size !== idxs.length) throw new BadRequestException(`مکان تکراری در ردیف ${i + 1}`); for (const x of items) { if (x.placeIndex < 1 || x.placeIndex > placeCount!) throw new BadRequestException(`شماره مکان نامعتبر در ردیف ${i + 1}`); allHotelIds.push(x.hotelId); } packages.push({ key: `pkg-${i + 1}`, priority: pk.priority ?? i + 1, label: pk.label ?? null, prices: priceMap(pk.prices, `ردیف ${i + 1}`, false, true), items: items.map((x) => ({ placeIndex: Number(x.placeIndex), hotelId: x.hotelId })) }); });
      await assertHotelIds(allHotelIds);
    }

    // cabins (CRUISE / TRAIN)
    const cabins: (PriceUnit & { name: string; code: string | null; priority: number; vehicleCabinTypeId: string | null })[] = [];
    if (isVehicle) {
      const inCab = dto.cabins ?? []; if (!inCab.length) throw new BadRequestException('حداقل یک تایپ اتاق/کوپه لازم است');
      inCab.forEach((c, i) => { if (c.vehicleCabinTypeId && !cabinTypeIds.has(c.vehicleCabinTypeId)) throw new BadRequestException(`تایپ کابین ${i + 1} متعلق به این وسیله نیست`); cabins.push({ key: `cabin-${i + 1}`, name: c.name, code: c.code ?? null, priority: c.priority ?? i + 1, vehicleCabinTypeId: c.vehicleCabinTypeId ?? null, prices: priceMap(c.prices, `اتاق ${c.name}`, false, true) }); });
    }

    // segments (ALL kinds)
    const segments: any[] = [];
    for (const [i, sg] of (dto.segments ?? []).entries()) {
      if (sg.kind === 'HOTEL') { if (!sg.hotelId) throw new BadRequestException(`بخش هتل ${i + 1}: هتل را انتخاب کنید`); await assertHotelIds([sg.hotelId]); if (sg.destinationId && !(await this.prisma.tourDestination.findUnique({ where: { id: sg.destinationId } }))) throw new BadRequestException(`بخش هتل ${i + 1}: مقصد نامعتبر`); }
      else if (!sg.originText || !sg.destinationText) throw new BadRequestException(`بخش ${i + 1}: مبدأ و مقصد الزامی است`);
      segments.push({ kind: sg.kind, priority: sg.priority ?? i + 1, label: sg.label ?? null, destinationId: sg.destinationId ?? null, hotelId: sg.hotelId ?? null, nights: sg.kind === 'HOTEL' ? Number(sg.nights) || 0 : 0, originText: sg.originText ?? null, destinationText: sg.destinationText ?? null, roundTrip: sg.roundTrip ?? true, prices: priceMap(sg.prices, `بخش ${i + 1}`, sg.kind === 'TRANSFER') });
    }

    const units: PriceUnit[] = tourKind === 'COMBINED' ? packages : isVehicle ? cabins : hotels;
    const dates = (dto.dates ?? []).map((d, i) => {
      const s = new Date(d.startDate), e = new Date(d.endDate);
      if (isNaN(s.getTime()) || isNaN(e.getTime())) throw new BadRequestException(`تاریخ ردیف ${i + 1} نامعتبر است`);
      if (e < s) throw new BadRequestException(`تاریخ پایان ردیف ${i + 1} قبل از شروع است`);
      const adjustments: NormAdj[] = (d.adjustments ?? []).map((a) => {
        const targets = [a.hotelId, a.packageIndex, a.cabinIndex, a.segmentIndex].filter((x) => x != null && x !== '');
        if (targets.length !== 1) throw new BadRequestException('هر تعدیل باید دقیقاً یک هدف (هتل/ردیف/کابین/بخش) داشته باشد');
        if (!currencies.includes(a.currency as TourCurrency)) throw new BadRequestException('تعدیل برای ارز غیرفعال');
        if (!ALL_RATES.includes(a.rateType as TourRateType)) throw new BadRequestException('نوع نرخ نامعتبر');
        if (a.segmentIndex != null) { const idx = Number(a.segmentIndex); if (idx < 1 || idx > segments.length) throw new BadRequestException('شماره بخش نامعتبر در تعدیل'); return { unitKey: null, segmentIndex: idx, currency: a.currency as TourCurrency, rateType: a.rateType as TourRateType, delta: Number(a.delta) || 0 }; }
        const unitKey = tourKind === 'COMBINED' ? `pkg-${Number(a.packageIndex)}` : isVehicle ? `cabin-${Number(a.cabinIndex)}` : String(a.hotelId ?? '');
        if (!units.some((u) => u.key === unitKey)) throw new BadRequestException('تعدیل برای واحد قیمتی خارج از لیست تور');
        return { unitKey, segmentIndex: null, currency: a.currency as TourCurrency, rateType: a.rateType as TourRateType, delta: Number(a.delta) || 0 };
      });
      return { startDate: s, endDate: e, totalCapacity: Number(d.totalCapacity) || 1, remainingCapacity: d.remainingCapacity != null ? Number(d.remainingCapacity) : Number(d.totalCapacity) || 1, status: d.status || 'ACTIVE', adjustments };
    });

    const nights = tourKind === 'COMBINED' ? places.reduce((s, p) => s + p.nights, 0) : isVehicle ? (vehicleNights ?? 0) + segments.filter((x) => x.kind === 'HOTEL').reduce((s, x) => s + x.nights, 0) : (dto.durationNights ?? null);
    return { tourKind, placeCount, slug: dto.slug, title: dto.title, description: dto.description ?? null, shortDescription: dto.shortDescription ?? null, categoryId: dto.categoryId ?? null, destinationId: dto.destinationId ?? null, status: (dto.status ?? 'DRAFT') as TourStatus, vehicleId, vehicleNights, durationNights: nights, durationDays: (tourKind === 'COMBINED' || isVehicle) ? (nights ? nights + 1 : null) : (dto.durationDays ?? null), transportType: dto.transportType ?? null, images: dto.images ?? null, primary, secondary, discounts, fixedPrimary, hotels, places, packages, cabins, segments, units, dates, currencies, itineraries: dto.itineraries ?? [], services: dto.services ?? [] };
  }

  private scalar(n: any): any { return { fixedPrimaryRates: n.fixedPrimary ?? Prisma.JsonNull, title: n.title, slug: n.slug, description: n.description, shortDescription: n.shortDescription, categoryId: n.categoryId, destinationId: n.destinationId, status: n.status, tourKind: n.tourKind, placeCount: n.placeCount, vehicleId: n.vehicleId, vehicleNights: n.vehicleNights, durationDays: n.durationDays, durationNights: n.durationNights, transportType: n.transportType, images: n.images ?? Prisma.JsonNull, primaryCurrency: n.primary, secondaryCurrency: n.secondary, discounts: n.discounts }; }

  private async writeChildren(tx: Prisma.TransactionClient, tourId: string, n: any) {
    const unitIdByKey = new Map<string, { relationId?: string; packageId?: string; cabinId?: string }>();
    for (const h of n.hotels) { const rel = await tx.tourHotelRelation.create({ data: { tourId, hotelId: h.hotelId, nights: h.nights, priority: h.priority, relationType: 'MAIN' } }); unitIdByKey.set(h.key, { relationId: rel.id }); for (const [cur, r] of Object.entries(h.prices)) await tx.tourHotelPrice.create({ data: { relationId: rel.id, currency: cur as TourCurrency, ...(r as Rates) } }); }
    const placeIdByIndex = new Map<number, string>();
    for (const p of n.places) { const pl = await tx.tourPlace.create({ data: { tourId, index: p.index, destinationId: p.destinationId, nights: p.nights, label: p.label } }); placeIdByIndex.set(p.index, pl.id); }
    for (const pk of n.packages) { const created = await tx.tourHotelPackage.create({ data: { tourId, priority: pk.priority, label: pk.label } }); unitIdByKey.set(pk.key, { packageId: created.id }); for (const [cur, r] of Object.entries(pk.prices)) await tx.tourHotelPackagePrice.create({ data: { packageId: created.id, currency: cur as TourCurrency, ...(r as Rates) } }); for (const it of pk.items) { const placeId = placeIdByIndex.get(it.placeIndex); if (placeId) await tx.tourHotelPackageItem.create({ data: { packageId: created.id, placeId, hotelId: it.hotelId } }); } }
    for (const c of n.cabins) { const cab = await tx.tourCabinCategory.create({ data: { tourId, name: c.name, code: c.code, priority: c.priority, vehicleCabinTypeId: c.vehicleCabinTypeId } }); unitIdByKey.set(c.key, { cabinId: cab.id }); for (const [cur, r] of Object.entries(c.prices)) await tx.tourCabinPrice.create({ data: { cabinId: cab.id, currency: cur as TourCurrency, ...(r as Rates) } }); }
    const segIdByIndex = new Map<number, string>();
    for (const [i, sg] of n.segments.entries()) { const seg = await tx.tourCruiseSegment.create({ data: { tourId, kind: sg.kind as any, priority: sg.priority, label: sg.label, destinationId: sg.destinationId, hotelId: sg.hotelId, nights: sg.nights, originText: sg.originText, destinationText: sg.destinationText, roundTrip: sg.roundTrip } }); segIdByIndex.set(i + 1, seg.id); for (const [cur, r] of Object.entries(sg.prices)) await tx.tourCruiseSegmentPrice.create({ data: { segmentId: seg.id, currency: cur as TourCurrency, ...(r as Rates) } }); }
    for (const d of n.dates) {
      const computed = this.computeDatePrices(n.units, n.segments, d.adjustments, n.currencies, n.fixedPrimary, n.primary);
      const disc = n.discounts[n.primary] ?? 0; const p = computed[n.primary] ?? { double: 0, single: 0, extraBed: 0, childNoBed: 0, infant: 0 }; const aft = (v: number) => Math.round(v * (1 - disc / 100));
      const date = await tx.tourDate.create({ data: { tourId, startDate: d.startDate, endDate: d.endDate, totalCapacity: d.totalCapacity, remainingCapacity: d.remainingCapacity, status: d.status, computedPrices: computed, adultPrice: aft(p.double), singlePrice: aft(p.single), childPrice: aft(p.childNoBed), infantPrice: aft(p.infant) } });
      for (const a of d.adjustments) {
        if (a.segmentIndex != null) { const segmentId = segIdByIndex.get(a.segmentIndex); if (segmentId) await tx.tourDateHotelAdjustment.create({ data: { tourDateId: date.id, segmentId, currency: a.currency, rateType: a.rateType, delta: a.delta } }); continue; }
        const ids = unitIdByKey.get(a.unitKey); if (!ids) continue;
        await tx.tourDateHotelAdjustment.create({ data: { tourDateId: date.id, relationId: ids.relationId ?? null, packageId: ids.packageId ?? null, cabinId: ids.cabinId ?? null, currency: a.currency, rateType: a.rateType, delta: a.delta } });
      }
    }
    for (const it of n.itineraries) await tx.tourItinerary.create({ data: { tourId, dayNumber: Number(it.dayNumber), title: it.title, description: it.description ?? '', order: Number(it.order ?? it.dayNumber) } });
    for (const s of n.services) await tx.tourService.create({ data: { tourId, name: s.name, description: s.description ?? '', isIncluded: s.isIncluded ?? true } });
  }

  private computeDatePrices(units: PriceUnit[], segments: any[], adjustments: NormAdj[], currencies: TourCurrency[], fixedPrimary: Rates | null, primary: TourCurrency) {
    const out: Record<string, Record<string, number>> = {};
    for (const cur of currencies) {
      const segSum: Record<string, number> = {}; const segDelta: Record<string, number> = {};
      for (const rate of ALL_RATES) {
        segSum[RATE_KEY[rate]] = segments.reduce((s, sg) => s + (sg.prices[cur]?.[RATE_FIELD[rate]] ?? 0), 0);
        segDelta[RATE_KEY[rate]] = adjustments.filter((a) => a.segmentIndex != null && a.currency === cur && a.rateType === rate).reduce((s, a) => s + a.delta, 0);
      }
      const isFixedPrimary = !!fixedPrimary && cur === primary;
      // نرخ ثابت ارز اصلی = پایهٔ مشترک همهٔ واحدها (جایگزین نرخ قدیمیِ تک‌تک هتل‌ها)
      if (isFixedPrimary) for (const rate of ALL_RATES) segSum[RATE_KEY[rate]] += fixedPrimary![RATE_FIELD[rate]] ?? 0;
      const withCur = isFixedPrimary ? units : units.filter((u) => u.prices[cur]);
      out[cur] = {};
      for (const rate of ALL_RATES) {
        const common = segSum[RATE_KEY[rate]] + segDelta[RATE_KEY[rate]];
        if (!withCur.length) { out[cur][RATE_KEY[rate]] = Math.max(0, Math.round(common)); continue; }
        let min = Infinity;
        for (const u of withCur) {
          const base = isFixedPrimary ? 0 : (u.prices[cur]?.[RATE_FIELD[rate]] ?? 0);
          const unitDelta = adjustments.find((a) => a.unitKey === u.key && a.currency === cur && a.rateType === rate)?.delta ?? 0;
          min = Math.min(min, base + common + unitDelta);
        }
        out[cur][RATE_KEY[rate]] = Number.isFinite(min) ? Math.max(0, Math.round(min)) : Math.max(0, Math.round(common));
      }
    }
    return out;
  }
}
