import { Injectable, NotFoundException, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TourQueryDto } from './dto/tour-query.dto';
import { TourLeadDto } from './dto/tour-lead.dto';
import { Prisma } from '@prisma/client';

const HOTEL_CARD_SELECT = {
  id: true, slug: true, name: true, nameEn: true, city: true, country: true,
  stars: true, rating: true, reviewsCount: true, featuredImage: true,
  galleryImages: true, shortDescription: true, publishStatus: true,
} as const;

@Injectable()
export class ToursService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ToursService.name);
  private expireTimer?: ReturnType<typeof setInterval>;
  constructor(private prisma: PrismaService) {}

  onModuleInit() {
    this.expireTours().catch((e) => this.logger.error(`expireTours: ${e?.message}`));
    this.expireTimer = setInterval(() => this.expireTours().catch((e) => this.logger.error(`expireTours: ${e?.message}`)), 60 * 60 * 1000);
  }
  onModuleDestroy() { if (this.expireTimer) clearInterval(this.expireTimer); }

  /* تورهای بدون تاریخ ACTIVE آینده → EXPIRED */
  async expireTours() {
    const now = new Date();
    const res = await this.prisma.tour.updateMany({
      where: { status: { in: ['PUBLISHED', 'SELLING', 'SOLD_OUT', 'READY'] }, dates: { none: { status: 'ACTIVE', startDate: { gte: now } } } },
      data: { status: 'EXPIRED' },
    });
    if (res.count) this.logger.log(`⏰ ${res.count} tour(s) expired`);
    return res.count;
  }

  async findAll(query: TourQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

    const where: Prisma.TourWhereInput = { status: { in: ['PUBLISHED', 'SELLING', 'SOLD_OUT'] } };

    /* مقصد سلسله‌مراتبی: کشور شامل شهرهایش */
    if (query.destination) {
      const node = await this.prisma.tourDestination.findUnique({
        where: { slug: query.destination }, include: { children: { select: { id: true } } },
      });
      where.destinationId = node ? { in: [node.id, ...node.children.map((c) => c.id)] } : '__none__';
    }
    if (query.category) where.category = { slug: query.category };

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const now = new Date();
    const dateFilter: Prisma.TourDateWhereInput = { status: 'ACTIVE', startDate: { gte: now } };
    const price: { gte?: number; lte?: number } = {};
    if (query.minPrice) price.gte = Number(query.minPrice);
    if (query.maxPrice) price.lte = Number(query.maxPrice);
    if (Object.keys(price).length) dateFilter.adultPrice = price;
    if (query.startDateFrom) { const f = new Date(query.startDateFrom); if (f.getTime() > now.getTime()) (dateFilter.startDate as any).gte = f; }
    if (query.startDateTo) (dateFilter.startDate as any).lte = new Date(query.startDateTo);
    if (query.passengers) dateFilter.remainingCapacity = { gte: Number(query.passengers) };
    where.dates = { some: dateFilter };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.tour.findMany({
        where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' },
        include: {
          destination: { include: { parent: { select: { id: true, name: true, slug: true } } } },
          category: true,
          vehicle: { select: { id: true, name: true, nameEn: true, slug: true, kind: true, operator: true, featuredImage: true } },
          dates: { where: { status: 'ACTIVE', startDate: { gte: new Date() } }, orderBy: { startDate: 'asc' }, take: 3, include: { adjustments: true } },
          hotelRelations: { orderBy: { priority: 'asc' }, include: { hotel: { select: HOTEL_CARD_SELECT }, prices: true } },
          places: { orderBy: { index: 'asc' }, include: { destination: { include: { parent: { select: { id: true, name: true, slug: true } } } } } },
          hotelPackages: { orderBy: { priority: 'asc' }, include: { prices: true, items: { include: { hotel: { select: HOTEL_CARD_SELECT }, place: true } } } },
          cabinCategories: { orderBy: { priority: 'asc' }, include: { prices: true } },
          cruiseSegments: { orderBy: { priority: 'asc' }, include: { prices: true, destination: { include: { parent: { select: { id: true, name: true, slug: true } } } }, hotel: { select: HOTEL_CARD_SELECT } } },
        },
      }),
      this.prisma.tour.count({ where }),
    ]);

    return { success: true, data, meta: { page, per_page: limit, total, total_pages: Math.ceil(total / limit) } };
  }

  async findOneBySlug(slug: string) {
    const tour = await this.prisma.tour.findUnique({
      where: { slug },
      include: {
        destination: { include: { parent: true } },
        category: true,
        vehicle: { select: { id: true, name: true, nameEn: true, slug: true, kind: true, operator: true, featuredImage: true } },
        dates: { where: { status: 'ACTIVE' }, orderBy: { startDate: 'asc' }, include: { adjustments: true } },
        itineraries: { orderBy: { dayNumber: 'asc' } },
        services: true,
        hotelRelations: { orderBy: { priority: 'asc' }, include: { hotel: { select: HOTEL_CARD_SELECT }, prices: true } },
          places: { orderBy: { index: 'asc' }, include: { destination: { include: { parent: { select: { id: true, name: true, slug: true } } } } } },
          hotelPackages: { orderBy: { priority: 'asc' }, include: { prices: true, items: { include: { hotel: { select: HOTEL_CARD_SELECT }, place: true } } } },
          cabinCategories: { orderBy: { priority: 'asc' }, include: { prices: true } },
          cruiseSegments: { orderBy: { priority: 'asc' }, include: { prices: true, destination: { include: { parent: { select: { id: true, name: true, slug: true } } } }, hotel: { select: HOTEL_CARD_SELECT } } },
      },
    });
    if (!tour) throw new NotFoundException(`Tour with slug ${slug} not found`);
    const hasFuture = (tour.dates || []).some((d) => d.status === 'ACTIVE' && new Date(d.startDate).getTime() > Date.now());
    if (tour.status === 'EXPIRED' || !hasFuture) throw new NotFoundException(`Tour with slug ${slug} not found`);
    return { success: true, data: tour };
  }

  /* ═══ درخت مقاصد برای منو/فیلتر (عمومی) ═══ */
  async getDestinationsTree() {
    const [dests, counts] = await this.prisma.$transaction([
      this.prisma.tourDestination.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
      this.prisma.tour.groupBy({ by: ['destinationId'], where: { status: { in: ['PUBLISHED', 'SELLING', 'SOLD_OUT'] }, destinationId: { not: null } }, _count: { _all: true } }),
    ]);
    const countMap = new Map(counts.map((c) => [c.destinationId as string, c._count._all]));
    const citiesOf = (id: string) => dests.filter((d) => d.parentId === id);

    const countries = dests.filter((d) => !d.parentId).map((c) => {
      const children = citiesOf(c.id).map((city) => ({ ...city, tourCount: countMap.get(city.id) ?? 0 }));
      return { ...c, children, tourCount: (countMap.get(c.id) ?? 0) + children.reduce((s, x) => s + x.tourCount, 0) };
    });
    return { success: true, data: countries };
  }

  /* ═══ دسته‌بندی‌ها (عمومی) ═══ */
  async getCategories() {
    const data = await this.prisma.tourCategory.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { tours: true } } },
    });
    return { success: true, data };
  }

  /* ═══ تاکسونومی‌ها برای هیرو/فیلتر (عمومی) — بنر دسته‌ها ═══ */
  async getTaxonomies() {
    const [destinations, categories] = await Promise.all([
      this.getDestinationsTree(),
      this.getCategories(),
    ]);
    return { success: true, data: { destinations: destinations.data, categories: categories.data } };
  }

  async createLead(tourId: string, dto: TourLeadDto, source: string) {
    const tour = await this.prisma.tour.findUnique({ where: { id: tourId } });
    if (!tour) throw new NotFoundException(`Tour with id ${tourId} not found`);
    const lead = await this.prisma.lead.create({
      data: {
        leadType: 'TOUR', relatedTourId: tourId, customerName: dto.customerName,
        phone: dto.phone, email: dto.email, message: dto.message,
        passengerCount: dto.passengerCount, source, status: 'NEW',
      },
    });
    return { success: true, data: lead, message: 'Lead created successfully' };
  }
}