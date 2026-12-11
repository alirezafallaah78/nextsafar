import api from "./api"

export interface AdminHotelRecord {
  id: string
  wpPostId: number | null
  slug: string
  name: string
  nameEn: string | null
  city: string | null
  country: string | null
  stars: number | null
  rating: number | null
  reviewsCount: number | null
  featuredImage: string | null
  publishStatus: "DRAFT" | "PUBLISHED" | "INACTIVE" | "REMOVED_FROM_WORDPRESS" | string
  displayStatus: boolean
  lastSyncedAt: string | null
  contentVersion: number
  updatedAt: string
}

export const hotelStatusMap: Record<string, { label: string; variant: "success" | "secondary" | "outline" }> = {
  PUBLISHED: { label: "منتشرشده", variant: "success" },
  DRAFT: { label: "پیش‌نویس", variant: "outline" },
  INACTIVE: { label: "غیرفعال", variant: "secondary" },
  REMOVED_FROM_WORDPRESS: { label: "حذف‌شده از وردپرس", variant: "secondary" },
}

export const WP_ADMIN_URL = process.env.NEXT_PUBLIC_WP_URL || "http://localhost:8080"

export function wpEditUrl(wpPostId: number | null): string | null {
  return wpPostId ? `${WP_ADMIN_URL}/wp-admin/post.php?post=${wpPostId}&action=edit` : null
}

export async function listAdminHotels(params: { search?: string; status?: string } = {}): Promise<AdminHotelRecord[]> {
  const res = await api.get("/admin/wordpress/hotels", {
    params: { limit: 200, search: params.search || undefined, status: params.status || undefined },
  })
  return res.data?.data ?? []
}