import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, VehicleKind, VehicleCabinCategory } from '@prisma/client';
import { CreateVehicleDto, UpdateVehicleDto, QueryVehicleDto, CabinCategoryDto } from './dto/vehicle.dto';

const SHIP_CATEGORIES = new Set<string>(['INSIDE', 'OCEANVIEW', 'BALCONY', 'SUITE', 'OTHER']);
const TRAIN_CATEGORIES = new Set<string>(['COMPARTMENT_2', 'COMPARTMENT_4', 'COMPARTMENT_6', 'SALON', 'VIP', 'SLEEPER_SUITE', 'OTHER']);

const FULL_INCLUDE: Prisma.VehicleInclude = {
  cabinTypes: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] },
};

@Injectable()
export class FleetService {
  constructor(private prisma: PrismaService) {}

  async findAll(q: QueryVehicleDto) {
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
    const where: Prisma.VehicleWhereInput = {};
    if (q.kind) where.kind = q.kind as VehicleKind;
    if (q.isActive != null) where.isActive = q.isActive;
    if (q.search) where.OR = [
      { name: { contains: q.search, mode: 'insensitive' } },
      { nameEn: { contains: q.search, mode: 'insensitive' } },
      { slug: { contains: q.search, mode: 'insensitive' } },
      { operator: { contains: q.search, mode: 'insensitive' } },
    ];
    const [data, total] = await this.prisma.$transaction([
      this.prisma.vehicle.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: FULL_INCLUDE }),
      this.prisma.vehicle.count({ where }),
    ]);
    return { success: true, data, meta: { page, per_page: limit, total, total_pages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) {
    const data = await this.prisma.vehicle.findUnique({ where: { id }, include: FULL_INCLUDE });
    if (!data) throw new NotFoundException('Vehicle not found');
    return { success: true, data };
  }

  async create(dto: CreateVehicleDto) {
    const n = this.normalize(dto);
    if (await this.prisma.vehicle.findUnique({ where: { slug: n.slug } })) throw new ConflictException('این slug قبلاً استفاده شده است');
    const created = await this.prisma.$transaction(async (tx) => {
      const v = await tx.vehicle.create({ data: this.scalar(n) });
      if (n.cabinTypes.length) await tx.vehicleCabinType.createMany({ data: n.cabinTypes.map((c) => ({ ...c, vehicleId: v.id })) });
      return v;
    });
    return this.findOne(created.id);
  }

  async update(id: string, dto: UpdateVehicleDto) {
    const existing = await this.prisma.vehicle.findUnique({ where: { id }, include: { cabinTypes: { select: { id: true } } } });
    if (!existing) throw new NotFoundException('Vehicle not found');
    const n = this.normalize(dto);
    if (await this.prisma.vehicle.findFirst({ where: { slug: n.slug, id: { not: id } } })) throw new ConflictException('این slug قبلاً استفاده شده است');

    // upsert کابین‌ها (حفظ IDها) — نه حذف‌وبازنویسی کامل
    const existingIds = new Set(existing.cabinTypes.map((c) => c.id));
    const keepIds = new Set<string>();
    await this.prisma.$transaction(async (tx) => {
      await tx.vehicle.update({ where: { id }, data: this.scalar(n) });
      for (const c of n.cabinTypes) {
        const { id: cid, ...rest } = c as any;
        if (cid && existingIds.has(cid)) {
          await tx.vehicleCabinType.update({ where: { id: cid }, data: rest });
          keepIds.add(cid);
        } else if (cid && !existingIds.has(cid)) {
          throw new BadRequestException('شناسه کابین نامعتبر برای این وسیله');
        } else {
          const created = await tx.vehicleCabinType.create({ data: { ...rest, vehicleId: id } });
          keepIds.add(created.id);
        }
      }
      const toDelete = [...existingIds].filter((x) => !keepIds.has(x));
      if (toDelete.length) await tx.vehicleCabinType.deleteMany({ where: { id: { in: toDelete } } });
    });
    return this.findOne(id);
  }

  async remove(id: string) {
    if (!(await this.prisma.vehicle.findUnique({ where: { id } }))) throw new NotFoundException('Vehicle not found');
    await this.prisma.vehicle.delete({ where: { id } }); // cabinTypes cascade
    return { success: true, message: 'Vehicle deleted' };
  }

  async findAllPublic(q: QueryVehicleDto) { return this.findAll({ ...q, isActive: true }); }

  async findBySlug(slug: string) {
    const data = await this.prisma.vehicle.findFirst({ where: { slug, isActive: true }, include: FULL_INCLUDE });
    if (!data) throw new NotFoundException('Vehicle not found');
    return { success: true, data };
  }

  private normalize(dto: CreateVehicleDto) {
    const kind = dto.kind as VehicleKind;
    const allowed = kind === 'SHIP' ? SHIP_CATEGORIES : TRAIN_CATEGORIES;
    const slug = (dto.slug ?? this.slugify(dto.nameEn || dto.name)).toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new BadRequestException('slug باید لاتین و kebab-case باشد');

    const cabinTypes = (dto.cabinTypes ?? []).map((c, i) => {
      const category = (c.category ?? 'OTHER') as VehicleCabinCategory;
      if (!allowed.has(category)) throw new BadRequestException(`دسته «${category}» برای ${kind === 'SHIP' ? 'کشتی' : 'قطار'} مجاز نیست`);
      if (!c.name?.trim()) throw new BadRequestException('نام تایپ کابین الزامی است');
      return {
        id: c.id, name: c.name.trim(), code: c.code?.trim() || null, category,
        maxOccupancy: c.maxOccupancy ?? null, description: c.description ?? null,
        images: c.images ?? Prisma.JsonNull, sortOrder: c.sortOrder ?? i + 1,
      };
    });
    const codes = cabinTypes.map((c) => c.code).filter(Boolean) as string[];
    if (new Set(codes).size !== codes.length) throw new BadRequestException('کد کابین تکراری است');

    return {
      kind, slug, name: dto.name.trim(), nameEn: dto.nameEn ?? null, operator: dto.operator ?? null,
      stars: dto.stars ?? null, capacity: dto.capacity ?? null, featuredImage: dto.featuredImage ?? null,
      galleryImages: dto.galleryImages ?? Prisma.JsonNull, shortDescription: dto.shortDescription ?? null,
      fullDescription: dto.fullDescription ?? null, amenities: dto.amenities ?? Prisma.JsonNull,
      specs: dto.specs ?? Prisma.JsonNull, seoTitle: dto.seoTitle ?? null, seoDescription: dto.seoDescription ?? null, seoImage: dto.seoImage ?? null, focusKeyword: dto.focusKeyword ?? null, ogImage: dto.ogImage ?? null, canonical: dto.canonical ?? null, isActive: dto.isActive ?? true, sortOrder: dto.sortOrder ?? 0,
      cabinTypes,
    };
  }

  private scalar(n: any): any {
    const { cabinTypes, ...rest } = n;
    return rest;
  }

  private slugify(s: string) {
    return s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || `vehicle-${Date.now()}`;
  }
}