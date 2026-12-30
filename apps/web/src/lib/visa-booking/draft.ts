/* ═══ پیش‌نویس رزرو ویزا — فقط سمت مرورگر؛ هیچ نوشتنی در دیتابیس تا ثبت نهایی ═══ */
export interface DraftPax {
  kind: "adult" | "child"; leader: boolean;
  firstName: string; lastName: string; nationalId: string;
  code: string; mobile: string; birth: string; passportExp: string; travel: string; address: string;
}
export interface VisaDraft {
  v: 1; slug: string; variantIndex: number; variantId: string | null; variantType: string;
  adults: number; children: number;
  contact: { email: string; code: string; mobile: string; landline: string };
  pax: DraftPax[];
  docs: Record<string, string[]>;
  submitKey?: string;
  updatedAt: number;
}
export interface StoredFile { id: string; slug: string; docName: string; name: string; type: string; size: number; blob: Blob }

const KEY = (slug: string) => `ns:visa-draft:${slug}`;
const TTL = 7 * 24 * 3600 * 1000;
const DB_NAME = "ns-visa"; const STORE = "files";

export function loadDraft(slug: string): VisaDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY(slug));
    if (!raw) return null;
    const d = JSON.parse(raw) as VisaDraft;
    if (d.v !== 1 || d.slug !== slug || Date.now() - d.updatedAt > TTL) { localStorage.removeItem(KEY(slug)); return null; }
    return d;
  } catch { return null; }
}
export function saveDraft(d: VisaDraft) {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(KEY(d.slug), JSON.stringify({ ...d, updatedAt: Date.now() })); } catch {}
}
export function clearDraft(slug: string) {
  if (typeof window === "undefined") return;
  try { localStorage.removeItem(KEY(slug)); } catch {}
}

function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const os = db.createObjectStore(STORE, { keyPath: "id" });
        os.createIndex("slug", "slug", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await idb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const r = fn(t.objectStore(STORE));
    r.onsuccess = () => resolve(r.result as T);
    r.onerror = () => reject(r.error);
    t.oncomplete = () => db.close();
  });
}
export async function putFile(slug: string, docName: string, file: File): Promise<string> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const rec: StoredFile = { id, slug, docName, name: file.name, type: file.type, size: file.size, blob: file };
  await tx("readwrite", (s) => s.put(rec));
  return id;
}
export async function listFiles(slug: string, docName?: string): Promise<StoredFile[]> {
  const all = await tx<StoredFile[]>("readonly", (s) => s.getAll());
  return (all || []).filter((f) => f.slug === slug && (!docName || f.docName === docName));
}
export async function deleteFile(id: string): Promise<void> { await tx("readwrite", (s) => s.delete(id)); }
export async function clearFiles(slug: string): Promise<void> {
  const all = await listFiles(slug);
  await Promise.all(all.map((f) => deleteFile(f.id)));
}
export const MAX_FILE = 8 * 1024 * 1024;
export const ACCEPT = ".jpg,.jpeg,.png,.webp,.pdf";
export const prettySize = (n: number) => n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
