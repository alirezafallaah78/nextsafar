import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFolderDto } from './dto/create-folder.dto';
import { UpdateFolderDto } from './dto/update-folder.dto';
import { v4 as uuid } from 'uuid';

@Injectable()
export class MediaFolderService {
  constructor(private prisma: PrismaService) {}

  /**
   * تولید slug امن از نام پوشه
   * - انگلیسی: به lowercase تبدیل و کاراکترهای غیرمجاز به - 
   * - فارسی/یونیکد: از UUID استفاده می‌کند
   */
  private generateSlug(name: string): string {
    const asciiSlug = name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/^-+|-+$/g, '');
    
    if (asciiSlug.length > 0) return asciiSlug;
    
    // برای نام‌های فارسی/یونیکد، از UUID کوتاه استفاده می‌کنیم
    return `folder-${uuid().slice(0, 8)}`;
  }

  async create(dto: CreateFolderDto) {
    let slug = dto.slug || this.generateSlug(dto.name);

    // اگر slug تکراری بود، یک suffix اضافه می‌کنیم
    let finalSlug = slug;
    let counter = 1;
    while (await this.prisma.mediaFolder.findUnique({ where: { slug: finalSlug } })) {
      finalSlug = `${slug}-${counter++}`;
    }
    slug = finalSlug;

    if (dto.parentId) {
      const parent = await this.prisma.mediaFolder.findUnique({ where: { id: dto.parentId } });
      if (!parent) {
        throw new NotFoundException('پوشه والد یافت نشد');
      }
    }

    const folder = await this.prisma.mediaFolder.create({
      data: {
        id: uuid(),
        name: dto.name,
        slug,
        parentId: dto.parentId,
        description: dto.description,
        color: dto.color,
        sortOrder: dto.sortOrder || 0,
      },
      include: {
        parent: true,
        _count: { select: { children: true, files: true } },
      },
    });

    return { success: true, data: folder };
  }

  async findAll() {
    const folders = await this.prisma.mediaFolder.findMany({
      include: {
        parent: true,
        _count: { select: { children: true, files: true } },
      },
      orderBy: { sortOrder: 'asc' },
    });
    return { success: true, data: folders };
  }

  async findTree() {
    const folders = await this.prisma.mediaFolder.findMany({
      include: {
        _count: { select: { children: true, files: true } },
      },
      orderBy: { sortOrder: 'asc' },
    });

    const map = new Map<string, any>();
    const roots: any[] = [];

    folders.forEach(folder => {
      map.set(folder.id, { ...folder, children: [] });
    });

    folders.forEach(folder => {
      const node = map.get(folder.id);
      if (folder.parentId && map.has(folder.parentId)) {
        map.get(folder.parentId).children.push(node);
      } else if (!folder.parentId) {
        roots.push(node);
      }
    });

    return { success: true, data: roots };
  }

  async findOne(id: string) {
    const folder = await this.prisma.mediaFolder.findUnique({
      where: { id },
      include: {
        parent: true,
        children: {
          include: { _count: { select: { children: true, files: true } } },
          orderBy: { sortOrder: 'asc' },
        },
        files: true,
        _count: { select: { children: true, files: true } },
      },
    });

    if (!folder) throw new NotFoundException('پوشه یافت نشد');
    return { success: true, data: folder };
  }

  async update(id: string, dto: UpdateFolderDto) {
    const folder = await this.prisma.mediaFolder.findUnique({ where: { id } });
    if (!folder) throw new NotFoundException('پوشه یافت نشد');

    if (dto.slug && dto.slug !== folder.slug) {
      const existing = await this.prisma.mediaFolder.findUnique({ where: { slug: dto.slug } });
      if (existing && existing.id !== id) {
        throw new BadRequestException(`پوشه با slug "${dto.slug}" قبلاً وجود دارد`);
      }
    }

    if (dto.parentId) {
      if (dto.parentId === id) throw new BadRequestException('پوشه نمی‌تواند والد خودش باشد');
      const descendants = await this.getDescendants(id);
      if (descendants.includes(dto.parentId)) {
        throw new BadRequestException('نمی‌توان پوشه را به زیرمجموعه خودش منتقل کرد');
      }
    }

    const updated = await this.prisma.mediaFolder.update({
      where: { id },
      data: dto,
      include: {
        parent: true,
        _count: { select: { children: true, files: true } },
      },
    });

    return { success: true, data: updated };
  }

  async remove(id: string) {
    const folder = await this.prisma.mediaFolder.findUnique({
      where: { id },
      include: { _count: { select: { children: true, files: true } } },
    });

    if (!folder) throw new NotFoundException('پوشه یافت نشد');
    if (folder._count.children > 0) {
      throw new BadRequestException('نمی‌توان پوشه‌ای که زیرپوشه دارد را حذف کرد');
    }
    if (folder._count.files > 0) {
      throw new BadRequestException('نمی‌توان پوشه‌ای که فایل دارد را حذف کرد');
    }

    await this.prisma.mediaFolder.delete({ where: { id } });
    return { success: true, message: 'پوشه با موفقیت حذف شد' };
  }

  private async getDescendants(folderId: string): Promise<string[]> {
    const children = await this.prisma.mediaFolder.findMany({
      where: { parentId: folderId },
      select: { id: true },
    });
    let descendants = children.map(c => c.id);
    for (const child of children) {
      descendants = descendants.concat(await this.getDescendants(child.id));
    }
    return descendants;
  }
}
