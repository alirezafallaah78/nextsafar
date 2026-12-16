import api from "./api"
export interface MediaItem { key: string; url: string; name: string; size: number; createdAt?: number }
export async function listMedia(): Promise<MediaItem[]> { const r = await api.get("/admin/media"); return r.data?.data ?? [] }
export async function uploadMediaFile(file: File): Promise<MediaItem> {
  const dataUrl = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error("خواندن فایل ناموفق")); r.readAsDataURL(file) })
  const r = await api.post("/admin/media", { dataUrl, name: file.name })
  return r.data?.data
}
export async function deleteMedia(key: string) { await api.delete(`/admin/media/${encodeURIComponent(key)}`) }
