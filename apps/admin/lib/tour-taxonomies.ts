import api from "./api"

export interface TourCategory { id: string; name: string; slug: string; image?: string | null; banner?: string | null; _count?: { tours: number } }
export interface TourDestination {
  id: string; name: string; slug: string; parentId: string | null
  kind: "COUNTRY" | "CITY"; isDomestic: boolean
  image?: string | null; banner?: string | null; description?: string | null
  sortOrder: number; isActive: boolean
  parent?: { id: string; name: string; slug: string } | null
  _count?: { tours: number; children: number }
}

/* دسته‌بندی‌ها */
export async function listCategories(): Promise<TourCategory[]> {
  const res = await api.get("/admin/tour-categories"); return res.data?.data ?? []
}
export async function createCategory(data: { name: string; slug: string; image?: string | null; banner?: string | null }) {
  const res = await api.post("/admin/tour-categories", data); return res.data?.data
}
export async function updateCategory(id: string, data: { name?: string; slug?: string; image?: string | null; banner?: string | null }) {
  const res = await api.patch(`/admin/tour-categories/${id}`, data); return res.data?.data
}
export async function deleteCategory(id: string) { await api.delete(`/admin/tour-categories/${id}`) }

/* مقاصد */
export async function listDestinations(): Promise<TourDestination[]> {
  const res = await api.get("/admin/tour-destinations"); return res.data?.data ?? []
}
export async function createDestination(data: {
  name: string; slug: string; parentId?: string; kind?: "COUNTRY" | "CITY"
  isDomestic?: boolean; sortOrder?: number; isActive?: boolean; image?: string | null; banner?: string | null
}) {
  const res = await api.post("/admin/tour-destinations", data); return res.data?.data
}
export async function updateDestination(id: string, data: Partial<{
  name: string; slug: string; parentId: string | null; kind: "COUNTRY" | "CITY"
  isDomestic: boolean; sortOrder: number; isActive: boolean; image?: string | null; banner?: string | null
}>) {
  const res = await api.patch(`/admin/tour-destinations/${id}`, data); return res.data?.data
}
export async function deleteDestination(id: string) { await api.delete(`/admin/tour-destinations/${id}`) }

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/