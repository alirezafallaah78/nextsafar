import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, VehicleKind, VehicleCabinCategory } from '@prisma/client';
import { QueryVehicleDto, CabinTypeInputDto } from './dto/vehicle.dto';

const SHIP_CATEGORIES = new Set<string>(['INSIDE','OCEANVIEW','BALCONY','SUITE','OTHER']);
const TRAIN_CATEGORIES = new Set<string>(['COMPARTMENT_2','COMPARTMENT_4','COMPARTMENT_6','SALON','VIP','SLEEPER_SUITE','OTHER']);
const FULL_INCLUDE: Prisma.VehicleInclude = { cabinTypes: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] } };

@Injectable()
export class FleetService {
  constructor(private prisma: PrismaService) {}

  async findAll(q: QueryVehicleDto) {
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(q.limit) || 50));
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
      this.prisma.vehicle.findMany({ where, skip: (page-1)*limit, take: limit, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: FULL_INCLUDE }),
      this.prisma.vehicle.count({ where }),
    ]);
    return { success: true, data, meta: { page, per_page: limit, total, total_pages: Math.ceil(total/limit) } };
  }

  async findOne(id: string) {
    const data = await this.prisma.vehicle.findUnique({ where: { id }, include: FULL_INCLUDE });
    if (!data) throw new NotFoundException('Vehicle not found');
    return { success: true, data };
  }

  async findAllPublic(q: QueryVehicleDto) { return this.findAll({ ...q, isActive: true }); }
  async findBySlug(slug: string) {
    const data = await this.prisma.vehicle.findFirst({ where: { slug, isActive: true }, include: FULL_INCLUDE });
    if (!data) throw new NotFoundException('Vehicle not found');
    return { success: true, data };
  }

  async remove(id: string) {
    if (!(await this.prisma.vehicle.findUnique({ where: { id } }))) throw new NotFoundException('Vehicle not found');
    await this.prisma.vehicle.delete({ where: { id } });
    return { success: true, message: 'Vehicle deleted' };
  }

  private async getVehicleOrThrow(id: string) {
    const v = await this.prisma.vehicle.findUnique({ where: { id } });
    if (!v) throw new NotFoundException('Vehicle not found');
    return v;
  }
  private assertCategory(kind: VehicleKind, category: string) {
    const allowed = kind === 'SHIP' ? SHIP_CATEGORIES : TRAIN_CATEGORIES;
    if (!allowed.has(category)) throw new BadRequestException(`دسته «${category}» برای ${kind === 'SHIP' ? 'کشتی' : 'قطار'} مجاز نیست`);
  }

  private codeFor(category: VehicleCabinCategory, kind: VehicleKind): string {
    const map: Record<string, string> = {
      INSIDE: "INS", OCEANVIEW: "OCV", BALCONY: "BAL", SUITE: "SUIT", OTHER: "OTH",
      COMPARTMENT_2: "C2", COMPARTMENT_4: "C4", COMPARTMENT_6: "C6", SALON: "SAL", VIP: "VIP", SLEEPER_SUITE: "SLP",
    };
    return map[category] ?? "OTH";
  }

  // کد یکتا در سطح هر وسیله؛ در صورت تکرار، پسوند عددی می‌گیرد (C4 -> C4-2 -> C4-3 ...)
  private async uniqueCode(vehicleId: string, base: string, excludeId?: string): Promise<string> {
    let code = base;
    for (let i = 2; i < 100; i++) {
      const clash = await this.prisma.vehicleCabinType.findFirst({
        where: { vehicleId, code, ...(excludeId ? { id: { not: excludeId } } : {}) },
        select: { id: true },
      });
      if (!clash) return code;
      code = `${base}-${i}`;
    }
    return `${base}-${Date.now()}`;
  }

  async listCabins(vehicleId: string) {
    await this.getVehicleOrThrow(vehicleId);
    const data = await this.prisma.vehicleCabinType.findMany({ where: { vehicleId }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
    return { success: true, data };
  }

  async createCabin(vehicleId: string, dto: CabinTypeInputDto) {
    const v = await this.getVehicleOrThrow(vehicleId);
    const category = (dto.category ?? 'OTHER') as VehicleCabinCategory;
    this.assertCategory(v.kind, category);
    if (!dto.name?.trim()) throw new BadRequestException('نام تایپ کابین الزامی است');
    const base = dto.code?.trim() || this.codeFor(category, v.kind);
    const code = await this.uniqueCode(vehicleId, base);
    try {
      const data = await this.prisma.vehicleCabinType.create({ data: {
        vehicleId, name: dto.name.trim(), code, category,
        maxOccupancy: dto.maxOccupancy ?? null, description: dto.description ?? null,
        images: dto.images ?? Prisma.JsonNull, sortOrder: dto.sortOrder ?? 0,
      } });
      return { success: true, data };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')
        throw new ConflictException('کد این تایپ تکراری است؛ یک‌بار دیگر ذخیره کنید.');
      throw e;
    }
  }

  async updateCabin(cabinId: string, dto: CabinTypeInputDto) {
    const c = await this.prisma.vehicleCabinType.findUnique({ where: { id: cabinId }, include: { vehicle: true } });
    if (!c) throw new NotFoundException('Cabin type not found');
    const category = (dto.category ?? c.category) as VehicleCabinCategory;
    this.assertCategory(c.vehicle.kind, category);
    const base = dto.code?.trim() || this.codeFor(category, c.vehicle.kind);
    const code = await this.uniqueCode(c.vehicleId, base, cabinId);
    try {
      const data = await this.prisma.vehicleCabinType.update({ where: { id: cabinId }, data: {
        name: dto.name?.trim() || c.name, code, category,
        maxOccupancy: dto.maxOccupancy ?? c.maxOccupancy, description: dto.description ?? c.description,
        images: dto.images ?? c.images, sortOrder: dto.sortOrder ?? c.sortOrder,
      } });
      return { success: true, data };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')
        throw new ConflictException('کد این تایپ تکراری است؛ یک‌بار دیگر ذخیره کنید.');
      throw e;
    }
  }

  async removeCabin(cabinId: string) {
    if (!(await this.prisma.vehicleCabinType.findUnique({ where: { id: cabinId } }))) throw new NotFoundException('Cabin type not found');
    await this.prisma.vehicleCabinType.delete({ where: { id: cabinId } });
    return { success: true, message: 'Cabin type deleted' };
  }
}
