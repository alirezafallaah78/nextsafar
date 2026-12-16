import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateTourCategoryDto, UpdateTourCategoryDto,
  CreateTourDestinationDto, UpdateTourDestinationDto,
} from '../dto/tour-taxonomy.dto';

@Injectable()
export class TourTaxonomiesService {
  constructor(private prisma: PrismaService) {}

  /* ═══ دسته‌بندی‌ها (نوع تور) ═══ */
  async listCategories() {
    const data = await this.prisma.tourCategory.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { tours: true } } },
    });
    return { success: true, data };
  }

  async createCategory(dto: CreateTourCategoryDto) {
    await this.assertSlugFree('tourCategory', dto.slug);
    const data = await this.prisma.tourCategory.create({ data: { name: dto.name, slug: dto.slug, image: dto.image ?? null, banner: dto.banner ?? null } });
    return { success: true, data };
  }

  async updateCategory(id: string, dto: UpdateTourCategoryDto) {
    const existing = await this.prisma.tourCategory.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('دسته‌بندی یافت نشد');
    if (dto.slug && dto.slug !== existing.slug) await this.assertSlugFree('tourCategory', dto.slug, id);
    const data = await this.prisma.tourCategory.update({
      where: { id }, data: { name: dto.name ?? existing.name, slug: dto.slug ?? existing.slug, image: dto.image ?? existing.image, banner: dto.banner ?? existing.banner },
    });
    return { success: true, data };
  }

  async removeCategory(id: string) {
    const existing = await this.prisma.tourCategory.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('دسته‌بندی یافت نشد');
    await this.prisma.tourCategory.delete({ where: { id } }); // تورها categoryId=null می‌شوند
    return { success: true, message: 'deleted' };
  }

  /* ═══ مقاصد (کشور/شهر) ═══ */
  async listDestinations() {
    const data = await this.prisma.tourDestination.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { parent: { select: { id: true, name: true, slug: true } }, _count: { select: { tours: true, children: true } } },
    });
    return { success: true, data };
  }

  async createDestination(dto: CreateTourDestinationDto) {
    await this.assertSlugFree('tourDestination', dto.slug);
    const kind = dto.kind ?? (dto.parentId ? 'CITY' : 'COUNTRY');
    if (kind === 'CITY') {
      if (!dto.parentId) throw new BadRequestException('شهر باید والد (کشور) داشته باشد');
      const parent = await this.prisma.tourDestination.findUnique({ where: { id: dto.parentId } });
      if (!parent || parent.kind !== 'COUNTRY') throw new BadRequestException('والد باید یک کشور باشد');
    }
    if (kind === 'COUNTRY' && dto.parentId) throw new BadRequestException('کشور نمی‌تواند والد داشته باشد');

    const data = await this.prisma.tourDestination.create({
      data: {
        name: dto.name, slug: dto.slug, parentId: kind === 'CITY' ? dto.parentId : null,
        kind, isDomestic: dto.isDomestic ?? false, image: dto.image ?? null, banner: dto.banner ?? null,
        description: dto.description ?? null, sortOrder: dto.sortOrder ?? 0, isActive: dto.isActive ?? true,
      },
    });
    return { success: true, data };
  }

  async updateDestination(id: string, dto: UpdateTourDestinationDto) {
    const existing = await this.prisma.tourDestination.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('مقصد یافت نشد');
    if (dto.slug && dto.slug !== existing.slug) await this.assertSlugFree('tourDestination', dto.slug, id);
    if (dto.parentId === id) throw new BadRequestException('مقصد نمی‌تواند والد خودش باشد');
    if (dto.parentId) {
      const parent = await this.prisma.tourDestination.findUnique({ where: { id: dto.parentId } });
      if (!parent || parent.kind !== 'COUNTRY') throw new BadRequestException('والد باید یک کشور باشد');
    }
    const data = await this.prisma.tourDestination.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name, slug: dto.slug ?? existing.slug,
        parentId: dto.parentId !== undefined ? (dto.parentId || null) : existing.parentId,
        kind: dto.kind ?? existing.kind,
        isDomestic: dto.isDomestic ?? existing.isDomestic,
        image: dto.image ?? existing.image, banner: dto.banner ?? existing.banner, description: dto.description ?? existing.description,
        sortOrder: dto.sortOrder ?? existing.sortOrder, isActive: dto.isActive ?? existing.isActive,
      },
    });
    return { success: true, data };
  }

  async removeDestination(id: string) {
    const existing = await this.prisma.tourDestination.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('مقصد یافت نشد');
    await this.prisma.tourDestination.delete({ where: { id } }); // شهرها cascade؛ تورها destinationId=null
    return { success: true, message: 'deleted' };
  }

  private async assertSlugFree(model: 'tourCategory' | 'tourDestination', slug: string, excludeId?: string) {
    const found = await (this.prisma[model] as any).findFirst({ where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) } });
    if (found) throw new ConflictException('این slug قبلاً استفاده شده است');
  }
}