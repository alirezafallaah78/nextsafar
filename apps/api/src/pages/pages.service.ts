import { Injectable, NotFoundException, BadRequestException, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const SYSTEM_PAGES = [
  { slug: 'about-us', title: 'درباره ما', template: 'about' },
  { slug: 'contact-us', title: 'تماس با ما', template: 'contact' },
  { slug: 'terms', title: 'قوانین و مقررات', template: 'terms' },
  { slug: 'privacy', title: 'حریم خصوصی', template: 'privacy' },
];

@Injectable()
export class PagesService implements OnModuleInit {
  constructor(private prisma: PrismaService) {}

  /* صفحات سیستمی را یک‌بار می‌سازد (محتوای خالی → فرانت همان صفحهٔ استاتیک فعلی را نشان می‌دهد) */
  async onModuleInit() {
    for (const p of SYSTEM_PAGES) {
      await this.prisma.page.upsert({
        where: { slug: p.slug },
        update: {},
        create: { slug: p.slug, title: p.title, template: p.template, content: '', status: 'published', isSystem: true },
      });
    }
  }

  async list() { return { items: await this.prisma.page.findMany({ orderBy: { createdAt: 'asc' } }) }; }

  async listPublished() {
    const items = await this.prisma.page.findMany({ where: { status: 'published' }, select: { slug: true, title: true, updatedAt: true }, orderBy: { updatedAt: 'desc' } });
    return { ok: true, items };
  }

  async get(id: string) {
    const page = await this.prisma.page.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('صفحه یافت نشد');
    return { page };
  }

  async bySlug(slug: string) {
    const page = await this.prisma.page.findUnique({ where: { slug } });
    if (!page || page.status !== 'published') return { ok: false };
    return { ok: true, page: { slug: page.slug, title: page.title, content: page.content, metaTitle: page.metaTitle, metaDescription: page.metaDescription, metaKeywords: page.metaKeywords, template: page.template, excerpt: page.excerpt, updatedAt: page.updatedAt } };
  }

  private cleanSlug(s: string) {
    return String(s || '').trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
  }

  async create(data: any) {
    const slug = this.cleanSlug(data.slug || data.title);
    if (!slug) throw new BadRequestException('slug نامعتبر است');
    const exists = await this.prisma.page.findUnique({ where: { slug } });
    if (exists) throw new BadRequestException('این slug قبلاً استفاده شده است');
    const page = await this.prisma.page.create({
      data: {
        title: String(data.title || '').slice(0, 200), slug,
        content: String(data.content || ''), template: data.template || 'default',
        status: data.status || 'draft', isSystem: false,
        metaTitle: data.metaTitle || null, metaDescription: data.metaDescription || null, metaKeywords: data.metaKeywords || null,
      },
    });
    return { page };
  }

  async update(id: string, data: any) {
    const page = await this.prisma.page.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('صفحه یافت نشد');
    const patch: any = {};
    if (data.title !== undefined) patch.title = String(data.title).slice(0, 200);
    if (data.content !== undefined) patch.content = String(data.content);
    if (data.template !== undefined) patch.template = data.template;
    if (data.status !== undefined) patch.status = data.status;
    if (data.metaTitle !== undefined) patch.metaTitle = data.metaTitle || null;
    if (data.metaDescription !== undefined) patch.metaDescription = data.metaDescription || null;
    if (data.metaKeywords !== undefined) patch.metaKeywords = data.metaKeywords || null;
    if (data.slug !== undefined && !page.isSystem) {
      const slug = this.cleanSlug(data.slug);
      if (slug && slug !== page.slug) {
        const dup = await this.prisma.page.findUnique({ where: { slug } });
        if (dup) throw new BadRequestException('این slug قبلاً استفاده شده است');
        patch.slug = slug;
      }
    }
    const updated = await this.prisma.page.update({ where: { id }, data: patch });
    return { page: updated };
  }

  async remove(id: string) {
    const page = await this.prisma.page.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('صفحه یافت نشد');
    if (page.isSystem) throw new BadRequestException('صفحات سیستمی قابل حذف نیستند');
    await this.prisma.page.delete({ where: { id } });
    return { ok: true };
  }
}
