// NS-FIX-v1 — standalone helpers (own PrismaClient; no DI coupling)
import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const WP_BASE = (process.env.WORDPRESS_API_URL || process.env.WORDPRESS_URL || 'http://localhost:8080').replace(/\/$/, '').replace(/\/wp-json$/, '');
const SECRET = process.env.NEXTSAFAR_WP_IDENTITY_SECRET || '';

export function normMobile(m?: string | null): string {
  let s = String(m || '').replace(/\D+/g, '');
  if (s.startsWith('98') && s.length > 10) s = '0' + s.slice(2);
  if (s.startsWith('9') && s.length === 10) s = '0' + s;
  return s;
}
function signedHeaders(body: string) {
  const ts = String(Math.floor(Date.now() / 1000));
  return { 'Content-Type': 'application/json', 'x-ns-timestamp': ts,
    'x-ns-signature': crypto.createHmac('sha256', SECRET).update(ts + '.' + body).digest('hex') };
}
async function wpCall(path: string, payload: unknown) {
  const body = JSON.stringify(payload);
  const r = await fetch(`${WP_BASE}/wp-json/nextsafar/v1${path}`, { method: 'POST', headers: signedHeaders(body), body });
  if (!r.ok) throw new Error(`WP ${path} -> ${r.status}`);
  return r.json();
}
export async function wpVerify(email?: string, mobile?: string, password?: string) {
  try { return await wpCall('/identity/verify', { email, mobile: normMobile(mobile), password }); }
  catch { return { exists: false, matched: false, error: true }; }
}
export async function wpPushProfile(p: { userId?: string; email?: string; mobile?: string; new_email?: string; new_mobile?: string }) {
  try {
    const link = p.userId ? await prisma.wpIdentityLink.findUnique({ where: { userId: String(p.userId) } }) : null;
    await wpCall('/identity/update', { wp_id: link?.wpUserId, email: p.email, new_email: p.new_email, new_mobile: p.new_mobile });
    if (link) await prisma.wpIdentityLink.update({ where: { id: link.id }, data: { email: p.new_email ?? link.email, mobile: p.new_mobile ?? link.mobile, lastSyncedAt: new Date() } });
  } catch (e) { console.warn('[wp-identity] push failed', (e as Error).message); }
}
export async function linkIdentity(userId: string | number, wp: any) {
  const data = { userId: String(userId), wpUserId: wp.wp_id, email: wp.email || null, mobile: normMobile(wp.mobile) || null,
    displayName: wp.display_name || null, roles: (wp.roles || []).join(','), lastSyncedAt: new Date() };
  await prisma.wpIdentityLink.upsert({ where: { userId: String(userId) }, create: data, update: data }).catch(() => null);
}
export async function healPassword(email?: string, mobile?: string, password?: string): Promise<boolean> {
  const v = await wpVerify(email, mobile, password);
  if (!v?.matched) return false;
  const where: any[] = [];
  if (email) where.push({ email });
  const nm = normMobile(mobile); if (nm) where.push({ mobile: nm });
  if (!where.length) return false;
  const user = await prisma.user.findFirst({ where: { OR: where } });
  if (!user) return false;
  const hash = await bcrypt.hash(password!, 10);
  if (!hash) return false;
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: hash } as any });
  await linkIdentity(user.id, v.user);
  return true;
}
export async function handleWpWebhook(payload: any) {
  const { event, wp_id, email, old_email, mobile, display_name, roles } = payload;
  const nm = normMobile(mobile);
  if (event === 'user_deleted') { await prisma.wpIdentityLink.deleteMany({ where: { wpUserId: Number(wp_id) } }); return { ok: true }; }
  let link = await prisma.wpIdentityLink.findUnique({ where: { wpUserId: Number(wp_id) } });
  if (!link) {
    const where: any[] = [];
    if (email) where.push({ email }); if (old_email) where.push({ email: old_email }); if (nm) where.push({ mobile: nm });
    const user = where.length ? await prisma.user.findFirst({ where: { OR: where } }) : null;
    if (user) { await linkIdentity(user.id, { wp_id, email, mobile: nm, display_name, roles }); link = await prisma.wpIdentityLink.findUnique({ where: { userId: String(user.id) } }); }
  }
  if (!link) return { ok: true, linked: false };
  const user = await prisma.user.findUnique({ where: { id: isNaN(Number(link.userId)) ? link.userId : Number(link.userId) } as any }).catch(() => null);
  if (user) {
    const data: any = {};
    if (email && email !== (user as any).email) {
      const clash = await prisma.user.findFirst({ where: { email } });
      if (!clash) data.email = email; else console.warn('[wp-identity] email clash, skipped:', email);
    }
    if (nm && nm !== (user as any).mobile) {
      const clash = await prisma.user.findFirst({ where: { mobile: nm } });
      if (!clash) data.mobile = nm;
    }
    if (Object.keys(data).length) await prisma.user.update({ where: { id: (user as any).id }, data });
  }
  await prisma.wpIdentityLink.update({ where: { id: link.id }, data: { email: email || link.email, mobile: nm || link.mobile, displayName: display_name || link.displayName, lastSyncedAt: new Date() } });
  return { ok: true, linked: true };
}
export async function reconcile() {
  const body = '{}'; const ts = String(Math.floor(Date.now() / 1000));
  const r = await fetch(`${WP_BASE}/wp-json/nextsafar/v1/identity/list`, { headers: signedHeaders(body).constructor === Object ? { 'x-ns-timestamp': ts, 'x-ns-signature': crypto.createHmac('sha256', SECRET).update(ts + '.' + body).digest('hex') } : {} });
  if (!r.ok) throw new Error('identity/list failed');
  const list = await r.json(); const report: any[] = [];
  for (const wp of list) {
    const where: any[] = [];
    if (wp.email) where.push({ email: wp.email });
    const nm = normMobile(wp.mobile); if (nm) where.push({ mobile: nm });
    const user = where.length ? await prisma.user.findFirst({ where: { OR: where } }) : null;
    if (user) { await linkIdentity(user.id, { ...wp, mobile: nm }); report.push({ wp: wp.email, linked: true }); }
    else report.push({ wp: wp.email, linked: false });
  }
  return report;
}
export function verifySignature(ts: string, sig: string, rawBody: string): boolean {
  if (!ts || !sig || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const calc = crypto.createHmac('sha256', SECRET).update(ts + '.' + rawBody).digest('hex');
  try { return crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(sig)); } catch { return false; }
}
