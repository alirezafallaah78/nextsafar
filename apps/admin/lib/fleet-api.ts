import api from "./api"
export type VehicleKind = "SHIP" | "TRAIN"
export interface CabinType { id: string; vehicleId: string; name: string; code?: string | null; category: string; maxOccupancy?: number | null; description?: string | null; sortOrder?: number }
export interface VehicleRecord {
  id: string; kind: VehicleKind; name: string; nameEn?: string | null; slug: string; operator?: string | null;
  stars?: number | null; capacity?: number | null; featuredImage?: string | null; galleryImages?: string[] | null;
  shortDescription?: string | null; fullDescription?: string | null; amenities?: string[] | null; specs?: Record<string, any> | null;
  seoTitle?: string | null; seoDescription?: string | null; isActive: boolean; sortOrder: number;
  wpPostId?: number | null; syncStatus?: string | null; lastSyncedAt?: string | null; contentVersion?: number;
  cabinTypes: CabinType[];
}
export const WP_ADMIN_URL = process.env.NEXT_PUBLIC_WP_URL || "http://localhost:8080"
export const wpEditUrl = (wpPostId?: number | null) => wpPostId ? `${WP_ADMIN_URL}/wp-admin/post.php?post=${wpPostId}&action=edit` : null
export async function listFleet(kind: VehicleKind, search = ""): Promise<VehicleRecord[]> {
  const res = await api.get("/admin/fleet/vehicles", { params: { kind, limit: 200, search: search || undefined } }); return res.data?.data ?? []
}
export async function getFleet(id: string): Promise<VehicleRecord> { const res = await api.get(`/admin/fleet/vehicles/${id}`); return res.data?.data }
export async function deleteFleet(id: string) { await api.delete(`/admin/fleet/vehicles/${id}`) }
export async function listCabinTypes(vehicleId: string): Promise<CabinType[]> { const res = await api.get(`/admin/fleet/vehicles/${vehicleId}/cabin-types`); return res.data?.data ?? [] }
export async function createCabinType(vehicleId: string, p: Partial<CabinType>) { const res = await api.post(`/admin/fleet/vehicles/${vehicleId}/cabin-types`, p); return res.data?.data }
export async function updateCabinType(cabinId: string, p: Partial<CabinType>) { const res = await api.patch(`/admin/fleet/cabin-types/${cabinId}`, p); return res.data?.data }
export async function deleteCabinType(cabinId: string) { await api.delete(`/admin/fleet/cabin-types/${cabinId}`) }
