// NS-FIX-v1 — schema-agnostic global search via Prisma DMMF
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const ROUTES: Record<string, { label: string; route: string; detail: boolean; title: string[] }> = {
  tour: { label: 'تورها', route: '/tours', detail: false, title: ['title','name','slug'] },
  hotel: { label: 'هتل‌ها', route: '/hotels', detail: false, title: ['name','title','slug'] },
  lead: { label: 'درخواست‌ها', route: '/leads', detail: true, title: ['customerName','title','phone','mobile'] },
  order: { label: 'سفارش‌ها', route: '/orders', detail: true, title: ['code','reference','id'] },
  payment: { label: 'پرداخت‌ها', route: '/payments', detail: false, title: ['reference','authority','id'] },
  refund: { label: 'استردادها', route: '/refunds', detail: false, title: ['reason','id'] },
  user: { label: 'کاربران', route: '/users', detail: true, title: ['firstName','email','mobile'] },
  passenger: { label: 'مسافران', route: '/users/passengers', detail: false, title: ['firstName','passportNumber','nationalId'] },
  visacase: { label: 'پرونده‌های ویزا', route: '/visas/cases', detail: true, title: ['code','id'] },
  visa: { label: 'ویزاها', route: '/visas', detail: true, title: ['title','name'] },
  page: { label: 'برگه‌ها', route: '/pages', detail: false, title: ['title','slug'] },
  coupon: { label: 'کدهای تخفیف', route: '/coupons', detail: false, title: ['code','title'] },
  mediafile: { label: 'رسانه‌ها', route: '/media', detail: false, title: ['name','filename','title'] },
};
const PREFERRED = ['title','name','firstName','lastName','displayName','customerName','email','mobile','phone','slug','code','reference','authority','trackingCode','nationalId','passportNumber'];

@Injectable()
export class GlobalSearchService {
  constructor(private readonly prisma: PrismaService) {}
  async search(q: string) {
    const query = (q || '').trim();
    if (query.length < 2) return { query, groups: [] };
    const models: any[] = (Prisma as any).dmmf?.datamodel?.models ?? [];
    const groups: any[] = [];
    for (const m of models) {
      const cfg = ROUTES[m.name.toLowerCase()];
      if (!cfg) continue;
      const prop = m.name.charAt(0).toLowerCase() + m.name.slice(1);
      const delegate = (this.prisma as any)[prop];
      if (!delegate?.findMany) continue;
      const strFields: string[] = m.fields.filter((f: any) => f.type === 'String' && !f.isList).map((f: any) => f.name);
      const fields = PREFERRED.filter((p) => strFields.includes(p)).slice(0, 8);
      if (!fields.length) continue;
      try {
        const rows = await delegate.findMany({
          where: { OR: fields.map((f) => ({ [f]: { contains: query, mode: 'insensitive' } })) },
          take: 5,
        });
        if (!rows.length) continue;
        const items = rows.map((r: any) => {
          const title = cfg.title.map((f) => r[f]).find(Boolean)
            || [r.firstName, r.lastName].filter(Boolean).join(' ')
            || r.email || r.mobile || r.slug || String(r.id);
          return {
            id: String(r.id), title: String(title),
            subtitle: r.status ?? r.email ?? r.mobile ?? null,
            url: cfg.detail ? `${cfg.route}/${r.id}` : cfg.route,
          };
        });
        groups.push({ model: m.name, label: cfg.label, items });
      } catch { /* model without table / column mismatch — skip */ }
    }
    return { query, groups };
  }
}
