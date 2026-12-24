import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFileDto } from './dto/create-file.dto';
import { UpdateFileDto } from './dto/update-file.dto';
import { v4 as uuid } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';

const DIR = path.join(process.cwd(), 'uploads', 'media');

@Injectable()
export class MediaFileService {
  constructor(private prisma: PrismaService) {
    fs.mkdirSync(DIR, { recursive: true });
  }

  private url(req: any, key: string): string {
    return `${req.protocol}://${req.get('host')}/uploads/media/${key}`;
  }

  async upload(req: any, dataUrl: string, dto: CreateFileDto) {
    const m = /^data:([a-zA-Z0-9]+\/[a-zA-Z0-9+.]+);base64,(.+)$/s.exec(dataUrl || '');
    if (!m) throw new BadRequestException('فرمت فایل نامعتبر است');

    const mimeType = m[1];
    const buf = Buffer.from(m[2], 'base64');

    if (buf.length > 10 * 1024 * 1024) {
      throw new BadRequestException('حجم فایل بیش از ۱۰MB است');
    }

    const extMap: Record<string, string> = {
      'image/png': 'png',
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'image/svg+xml': 'svg',
      'application/pdf': 'pdf',
      'video/mp4': 'mp4',
      'video/webm': 'webm',
    };
    const ext = extMap[mimeType] || mimeType.split('/')[1] || 'bin';
    const filename = `${uuid()}.${ext}`;
    const filePath = path.join(DIR, filename);
    const url = this.url(req, filename);

    fs.writeFileSync(filePath, buf);

    if (dto.folderId) {
      const folder = await this.prisma.mediaFolder.findUnique({
        where: { id: dto.folderId },
      });
      if (!folder) {
        fs.unlinkSync(filePath);
        throw new NotFoundException('پوشه یافت نشد');
      }
    }

    let width: number | null = null;
    let height: number | null = null;
    if (mimeType.startsWith('image/')) {
      width = 0;
      height = 0;
    }

    const file = await this.prisma.mediaFile.create({
      data: {
        id: uuid(),
        name: dto.name || filename,
        filename,
        mimeType,
        size: buf.length,
        width,
        height,
        url,
        folderId: dto.folderId,
        alt: dto.alt,
        title: dto.title,
        metadata: dto.metadata,
      },
      include: { folder: true },
    });

    return { success: true, data: file };
  }

  async findAll(filters?: {
    folderId?: string;
    mimeType?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = filters?.page || 1;
    const limit = filters?.limit || 50;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (filters?.folderId) {
      where.folderId = filters.folderId;
    } else if (filters?.folderId === null) {
      where.folderId = null;
    }

    if (filters?.mimeType) {
      where.mimeType = { startsWith: filters.mimeType };
    }

    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { alt: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [files, total] = await this.prisma.$transaction([
      this.prisma.mediaFile.findMany({
        where,
        include: { folder: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.mediaFile.count({ where }),
    ]);

    return {
      success: true,
      data: files,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const file = await this.prisma.mediaFile.findUnique({
      where: { id },
      include: { folder: true },
    });

    if (!file) throw new NotFoundException('فایل یافت نشد');
    return { success: true, data: file };
  }

  async update(id: string, dto: UpdateFileDto) {
    const file = await this.prisma.mediaFile.findUnique({ where: { id } });
    if (!file) throw new NotFoundException('فایل یافت نشد');

    if (dto.folderId && dto.folderId !== file.folderId) {
      const folder = await this.prisma.mediaFolder.findUnique({
        where: { id: dto.folderId },
      });
      if (!folder) throw new NotFoundException('پوشه مقصد یافت نشد');
    }

    const updated = await this.prisma.mediaFile.update({
      where: { id },
      data: dto,
      include: { folder: true },
    });

    return { success: true, data: updated };
  }

  async remove(id: string) {
    const file = await this.prisma.mediaFile.findUnique({ where: { id } });
    if (!file) throw new NotFoundException('فایل یافت نشد');

    const filePath = path.join(DIR, file.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await this.prisma.mediaFile.delete({ where: { id } });

    return { success: true, message: 'فایل با موفقیت حذف شد' };
  }

  async bulkRemove(ids: string[]) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('حداقل یک ID باید ارائه شود');
    }

    const files = await this.prisma.mediaFile.findMany({
      where: { id: { in: ids } },
    });

    for (const file of files) {
      const filePath = path.join(DIR, file.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await this.prisma.mediaFile.deleteMany({
      where: { id: { in: ids } },
    });

    return {
      success: true,
      message: `${files.length} فایل حذف شد`,
      data: { deletedCount: files.length },
    };
  }

  async bulkMove(ids: string[], folderId: string | null) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('حداقل یک ID باید ارائه شود');
    }

    if (folderId) {
      const folder = await this.prisma.mediaFolder.findUnique({
        where: { id: folderId },
      });
      if (!folder) throw new NotFoundException('پوشه مقصد یافت نشد');
    }

    await this.prisma.mediaFile.updateMany({
      where: { id: { in: ids } },
      data: { folderId },
    });

    return {
      success: true,
      message: `${ids.length} فایل جابجا شد`,
      data: { movedCount: ids.length },
    };
  }
}
