/* eslint-disable @typescript-eslint/no-explicit-any */
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1";
const token = () => (typeof window !== "undefined" ? localStorage.getItem("admin_token") ?? localStorage.getItem("token") : null);
async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${API}${path}`, { ...init, headers: { "Content-Type": "application/json", ...(token() ? { Authorization: `Bearer ${token()}` } : {}), ...(init?.headers ?? {}) } });
  const j = await r.json().catch(() => ({} as any));
  if (!r.ok || j?.success === false) throw new Error(j?.message ?? "خطا در ارتباط با سرور");
  return j as T;
}
export type VehicleKind = "SHIP" | "TRAIN";
export interface CabinType { id?: string; name: string; code?: string | null; category: string; maxOccupancy?: number | null; description?: string | null; sortOrder?: number }
export interface VehicleRecord {
  id: string; kind: VehicleKind; name: string; nameEn?: string | null; slug: string; operator?: string | null;
  stars?: number | null; capacity?: number | null; featuredImage?: string | null; galleryImages?: string[] | null;
  shortDescription?: string | null; fullDescription?: string | null; amenities?: string[] | null; specs?: Record<string, any> | null;
  seoTitle?: string | null; seoDescription?: string | null; seoImage?: string | null; focusKeyword?: string | null; ogImage?: string | null; canonical?: string | null;
  isActive: boolean; sortOrder: number; cabinTypes: CabinType[];
}
export const listFleet = (kind: VehicleKind, search = "") => req<{ data: VehicleRecord[] }>(`/admin/fleet/vehicles?kind=${kind}&limit=200${search ? `&search=${encodeURIComponent(search)}` : ""}`).then(r => r.data);
export const getFleet = (id: string) => req<{ data: VehicleRecord }>(`/admin/fleet/vehicles/${id}`).then(r => r.data);
export const createFleet = (p: any) => req<{ data: VehicleRecord }>("/admin/fleet/vehicles", { method: "POST", body: JSON.stringify(p) }).then(r => r.data);
export const updateFleet = (id: string, p: any) => req<{ data: VehicleRecord }>(`/admin/fleet/vehicles/${id}`, { method: "PATCH", body: JSON.stringify(p) }).then(r => r.data);
export const deleteFleet = (id: string) => req(`/admin/fleet/vehicles/${id}`, { method: "DELETE" });
