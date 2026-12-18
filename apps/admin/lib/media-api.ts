import { api } from './api';

export interface MediaFolder {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  description: string | null;
  color: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  parent?: MediaFolder | null;
  children?: MediaFolder[];
  _count?: {
    children: number;
    files: number;
  };
}

export interface MediaFile {
  id: string;
  name: string;
  filename: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  url: string;
  folderId: string | null;
  folder?: MediaFolder | null;
  alt: string | null;
  title: string | null;
  metadata?: any;
  createdAt: string;
  updatedAt: string;
}

// ============ FOLDERS ============

export async function listMediaFolders(): Promise<MediaFolder[]> {
  const res = await api.get('/admin/media-folders');
  return res.data.data;
}

export async function getMediaFolderTree(): Promise<MediaFolder[]> {
  const res = await api.get('/admin/media-folders/tree');
  return res.data.data;
}

export async function getMediaFolder(id: string): Promise<MediaFolder> {
  const res = await api.get(`/admin/media-folders/${id}`);
  return res.data.data;
}

export async function createMediaFolder(data: {
  name: string;
  parentId?: string;
  description?: string;
  color?: string;
  sortOrder?: number;
}): Promise<MediaFolder> {
  const res = await api.post('/admin/media-folders', data);
  return res.data.data;
}

export async function updateMediaFolder(
  id: string,
  data: Partial<MediaFolder>
): Promise<MediaFolder> {
  const res = await api.put(`/admin/media-folders/${id}`, data);
  return res.data.data;
}

export async function deleteMediaFolder(id: string): Promise<void> {
  await api.delete(`/admin/media-folders/${id}`);
}

// ============ FILES ============

export async function listMediaFiles(params?: {
  folderId?: string | null;
  mimeType?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{ data: MediaFile[]; meta: any }> {
  const query: any = {};
  if (params?.folderId !== undefined) query.folderId = params.folderId || 'null';
  if (params?.mimeType) query.mimeType = params.mimeType;
  if (params?.search) query.search = params.search;
  if (params?.page) query.page = params.page;
  if (params?.limit) query.limit = params.limit;

  const res = await api.get('/admin/media-files', { params: query });
  return { data: res.data.data, meta: res.data.meta };
}

export async function uploadMediaFile(
  file: File,
  folderId?: string,
  onProgress?: (percent: number) => void
): Promise<MediaFile> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = reader.result as string;
        const res = await api.post('/admin/media-files', {
          dataUrl,
          name: file.name,
          folderId,
        });
        resolve(res.data.data);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function updateMediaFile(
  id: string,
  data: Partial<MediaFile>
): Promise<MediaFile> {
  const res = await api.put(`/admin/media-files/${id}`, data);
  return res.data.data;
}

export async function deleteMediaFile(id: string): Promise<void> {
  await api.delete(`/admin/media-files/${id}`);
}

export async function bulkDeleteMediaFiles(ids: string[]): Promise<void> {
  await api.post('/admin/media-files/bulk-delete', { ids });
}

export async function bulkMoveMediaFiles(
  ids: string[],
  folderId: string | null
): Promise<void> {
  await api.post('/admin/media-files/bulk-move', { ids, folderId });
}

// ═══════════════════════════════════════════
// Backward Compatibility Exports
// برای سازگاری با کامپوننت‌های قدیمی مثل media-fields.tsx
// ═══════════════════════════════════════════

export interface MediaItem {
  key: string;
  url: string;
  name: string;
  size: number;
  createdAt: string;
}

/**
 * لیست تمام فایل‌های رسانه (برای سازگاری با کد قدیمی)
 * @deprecated از listMediaFiles به‌جای این تابع استفاده کنید
 */
export async function listMedia(): Promise<MediaItem[]> {
  const { data } = await listMediaFiles({ limit: 1000 });
  return data.map((f) => ({
    key: f.id,
    url: f.url,
    name: f.name,
    size: f.size,
    createdAt: f.createdAt,
  }));
}

/**
 * حذف یک فایل رسانه با key (id)
 * @deprecated از deleteMediaFile به‌جای این تابع استفاده کنید
 */
export async function deleteMedia(key: string): Promise<void> {
  await deleteMediaFile(key);
}
