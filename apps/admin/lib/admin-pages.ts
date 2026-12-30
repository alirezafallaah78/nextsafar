import api from "@/lib/api"

export interface Page {
  id: string
  title: string
  slug: string
  content: string
  template: string
  status: 'draft' | 'published' | 'archived'
  isSystem: boolean
  metaTitle?: string
  metaDescription?: string
  metaKeywords?: string
  createdAt: string
  updatedAt: string
}

function normalize(p: any): Page {
  return {
    id: String(p.id), title: p.title, slug: p.slug, content: p.content || "",
    template: p.template || "default", status: p.status || "draft", isSystem: !!p.isSystem,
    metaTitle: p.metaTitle || "", metaDescription: p.metaDescription || "", metaKeywords: p.metaKeywords || "",
    createdAt: p.createdAt, updatedAt: p.updatedAt,
  }
}

export async function listPages(): Promise<Page[]> {
  const { data } = await api.get("admin/pages")
  const items = data?.items ?? data ?? []
  return items.map(normalize)
}

export async function getPage(id: string): Promise<Page | null> {
  try {
    const { data } = await api.get(`admin/pages/${id}`)
    return normalize(data?.page ?? data)
  } catch {
    return null
  }
}

export async function createPage(data: Partial<Page>): Promise<Page> {
  const { data: res } = await api.post("admin/pages", data)
  return normalize(res?.page ?? res)
}

export async function updatePage(id: string, data: Partial<Page>): Promise<Page | null> {
  const { data: res } = await api.patch(`admin/pages/${id}`, data)
  return normalize(res?.page ?? res)
}

export async function deletePage(id: string): Promise<boolean> {
  try {
    await api.delete(`admin/pages/${id}`)
    return true
  } catch {
    return false
  }
}

/* ═══ مدل و نگاشت‌های مورد استفاده فرم صفحه ═══ */
export type PageStatus = 'draft' | 'published' | 'archived'
export type PageTemplate = string

export interface PageRecord {
  id: string
  title: string
  slug: string
  excerpt?: string
  content: string
  template: string
  status: PageStatus
  isSystem?: boolean
  metaTitle?: string
  metaDescription?: string
  metaKeywords?: string
  author?: string
  createdAt: string
  updatedAt: string
}

export const pageStatusMap: Record<PageStatus, { label: string; variant: 'outline' | 'success' | 'secondary' }> = {
  draft: { label: 'پیش‌نویس', variant: 'outline' },
  published: { label: 'منتشر شده', variant: 'success' },
  archived: { label: 'آرشیو', variant: 'secondary' },
}

export const pageTemplateMap: Record<string, { label: string; icon: string; desc: string }> = {
  default: { label: 'پیش‌فرض', icon: '📄', desc: 'قالب استاندارد صفحه' },
  about: { label: 'درباره ما', icon: 'ℹ️', desc: 'معرفی شرکت و تیم' },
  contact: { label: 'تماس با ما', icon: '📞', desc: 'راه‌های ارتباطی' },
  terms: { label: 'قوانین و مقررات', icon: '📜', desc: 'شرایط استفاده از خدمات' },
  privacy: { label: 'حریم خصوصی', icon: '🔒', desc: 'سیاست حفظ حریم خصوصی' },
  faq: { label: 'سوالات متداول', icon: '❓', desc: 'پاسخ به سوالات رایج' },
}

export function generateSlug(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}
