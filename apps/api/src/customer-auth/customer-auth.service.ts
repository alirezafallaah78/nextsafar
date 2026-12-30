import { Injectable, UnauthorizedException, BadRequestException, ForbiddenException, Logger, Inject } from '@nestjs/common';
import * as crypto from 'crypto';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS } from '../redis/redis.module';
import Redis from 'ioredis';
import { SettingsService } from '../settings/settings.service';
import { SmsService } from '../sms/sms.service';
import { decryptSecret } from '../common/crypto.util';

const PHONE_RE = /^09\d{9}$/;
const sha256 = (v: string) => crypto.createHash('sha256').update(v).digest('hex');

@Injectable()
export class CustomerAuthService {
  private readonly logger = new Logger(CustomerAuthService.name);
  constructor(
    private prisma: PrismaService,
    @Inject(REDIS) private redis: Redis,
    private settings: SettingsService,
    private sms: SmsService,
  ) {}

  private pepper(): string {
    return process.env.JWT_SECRET || process.env.SETTINGS_ENCRYPTION_KEY || 'nextsafar-otp-pepper';
  }
  private otpHash(phone: string, code: string): string {
    return sha256(`${phone}:${code}:${this.pepper()}`);
  }
  private internalSecret(): string {
    return process.env.NS_INTERNAL_SECRET || process.env.INTERNAL_API_SECRET || '';
  }
  assertInternal(secret: string | undefined) {
    const expected = this.internalSecret();
    if (!expected) throw new ForbiddenException('internal secret not configured');
    const a = Buffer.from(String(secret || ''));
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new ForbiddenException('forbidden');
  }
  private async rate(key: string, limit: number, windowSec: number): Promise<boolean> {
    const n = await this.redis.incr(key);
    if (n === 1) await this.redis.expire(key, windowSec);
    return n <= limit;
  }
  private clientIp(req: any): string {
    return String(req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '0.0.0.0');
  }
  private device(ua: string): string {
    const u = ua || '';
    if (/mobile|android|iphone/i.test(u)) return 'موبایل';
    if (/ipad|tablet/i.test(u)) return 'تبلت';
    return 'دسکتاپ';
  }

  private publicUser(u: any) {
    const name = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
    return {
      id: u.id,
      display_name: name || u.mobile || (u.email ? u.email.split('@')[0] : 'کاربر'),
      phone: u.mobile || '',
      email: u.email || null,
      avatar: u.avatar || '',
    };
  }

  private async createSession(userId: string, req: any): Promise<string> {
    const auth: any = await this.settings.getGroup('auth');
    const days = Math.min(90, Math.max(1, Number(auth.session_days) || 30));
    const token = crypto.randomBytes(48).toString('base64url');
    const ua = String(req.headers['user-agent'] || '').slice(0, 300);
    await this.prisma.customerSession.create({
      data: {
        tokenHash: sha256(token), userId,
        ip: this.clientIp(req).slice(0, 60), userAgent: ua, device: this.device(ua),
        expiresAt: new Date(Date.now() + days * 86400_000),
      },
    });
    this.prisma.customerSession.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => {});
    return token;
  }

  async userByToken(token: string | undefined) {
    if (!token) return null;
    const sess = await this.prisma.customerSession.findUnique({
      where: { tokenHash: sha256(token) }, include: { user: true },
    });
    if (!sess || sess.expiresAt < new Date() || !sess.user.isActive) return null;
    if (Date.now() - sess.lastSeenAt.getTime() > 3600_000) {
      this.prisma.customerSession.update({ where: { id: sess.id }, data: { lastSeenAt: new Date() } }).catch(() => {});
    }
    return { user: sess.user, session: sess };
  }

  private async requireUser(req: any) {
    const ctx = await this.userByToken(req.headers['x-ns-session']);
    if (!ctx) throw new UnauthorizedException('invalid_session');
    return ctx;
  }

  private async newRandomPasswordUser(data: any) {
    const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
    const role = await this.prisma.role.findUnique({ where: { name: 'user' } });
    return this.prisma.user.create({
      data: { ...data, passwordHash, ...(role ? { roles: { create: { roleId: role.id } } } : {}) },
    });
  }

  async sendOtp(phone: string, req: any) {
    if (!PHONE_RE.test(phone)) throw new BadRequestException({ ok: false, error: 'invalid_phone', message: 'شماره تلفن نامعتبر است' });
    const auth: any = await this.settings.getGroup('auth');
    const otp = auth.otp || {};
    const ip = this.clientIp(req);
    if (!(await this.rate(`otp:ip:${ip}`, 10, 3600))) throw new BadRequestException({ ok: false, error: 'rate_limit', message: 'تعداد درخواست‌ها زیاد است؛ کمی صبر کنید' });
    if (!(await this.rate(`otp:phone:${phone}`, 3, 60))) throw new BadRequestException({ ok: false, error: 'rate_limit', message: 'تعداد درخواست‌ها زیاد است؛ کمی صبر کنید' });
    const cd = await this.redis.get(`otp:cd:${phone}`);
    if (cd) throw new BadRequestException({ ok: false, error: 'rate_limit', message: 'کد قبلی هنوز معتبر است؛ کمی صبر کنید' });

    const len = Math.min(8, Math.max(4, Number(otp.length) || 6));
    const code = String(crypto.randomInt(0, 10 ** len)).padStart(len, '0');
    const ttl = Math.min(600, Math.max(30, Number(otp.ttl_seconds) || 120));
    await this.redis.set(`otp:${phone}`, JSON.stringify({ h: this.otpHash(phone, code), a: 0 }), 'EX', ttl);
    await this.redis.set(`otp:cd:${phone}`, '1', 'EX', Math.max(10, Number(otp.resend_seconds) || 60));
    try {
      await this.sms.sendOtp(phone, code);
    } catch (e: any) {
      this.logger.error('OTP send failed: ' + e?.message);
      throw new BadRequestException({ ok: false, error: 'sms_failed', message: 'ارسال کد ناموفق بود؛ دوباره تلاش کنید' });
    }
    return { ok: true, expires_in: ttl, resend_in: Number(otp.resend_seconds) || 60 };
  }

  private async checkOtp(phone: string, code: string): Promise<boolean> {
    const auth: any = await this.settings.getGroup('auth');
    const max = Number(auth.otp?.max_attempts) || 5;
    const raw = await this.redis.get(`otp:${phone}`);
    if (!raw) return false;
    const rec = JSON.parse(raw);
    rec.a = (rec.a || 0) + 1;
    if (rec.a > max) { await this.redis.del(`otp:${phone}`); throw new BadRequestException({ ok: false, error: 'max_attempts', message: 'تعداد تلاش‌ها تمام شد؛ کد جدید بگیرید' }); }
    const ok = crypto.timingSafeEqual(Buffer.from(rec.h), Buffer.from(this.otpHash(phone, code)));
    if (!ok) {
      const ttl = await this.redis.ttl(`otp:${phone}`);
      await this.redis.set(`otp:${phone}`, JSON.stringify(rec), 'EX', Math.max(1, ttl));
      return false;
    }
    await this.redis.del(`otp:${phone}`);
    await this.redis.del(`otp:cd:${phone}`);
    return true;
  }

  async verifyOtp(phone: string, code: string, req: any) {
    if (!PHONE_RE.test(phone) || !/^\d{4,8}$/.test(code)) throw new BadRequestException({ ok: false, error: 'invalid_input' });
    const ip = this.clientIp(req);
    if (!(await this.rate(`otp:vip:${ip}`, 20, 3600))) throw new BadRequestException({ ok: false, error: 'rate_limit' });
    if (!(await this.rate(`otp:vphone:${phone}`, 5, 60))) throw new BadRequestException({ ok: false, error: 'rate_limit' });
    const valid = await this.checkOtp(phone, code);
    if (!valid) throw new BadRequestException({ ok: false, error: 'invalid_code', message: 'کد نامعتبر یا منقضی شده است' });

    let user = await this.prisma.user.findUnique({ where: { mobile: phone } });
    if (!user) user = await this.newRandomPasswordUser({ mobile: phone });
    if (!user.isActive) throw new UnauthorizedException({ ok: false, error: 'inactive' });
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const session_token = await this.createSession(user.id, req);
    return { ok: true, session_token, user: this.publicUser(user) };
  }

  async me(req: any) {
    const ctx = await this.userByToken(req.headers['x-ns-session']);
    if (!ctx) throw new UnauthorizedException({ ok: false, error: 'invalid_session' });
    return { ok: true, user: this.publicUser(ctx.user) };
  }

  async logout(req: any) {
    const token = req.headers['x-ns-session'];
    if (token) await this.prisma.customerSession.deleteMany({ where: { tokenHash: sha256(token) } });
    return { ok: true };
  }

  async publicConfig() {
    const auth: any = await this.settings.getGroup('auth');
    return { ok: true, google: { enabled: !!auth.google?.enabled && !!auth.google?.client_id, client_id: auth.google?.client_id || '' } };
  }

  async googleCredentials(secret: string | undefined) {
    this.assertInternal(secret);
    const auth: any = await this.settings.getGroup('auth');
    return { ok: true, client_id: auth.google?.client_id || '', client_secret: decryptSecret(auth.google?.client_secret_enc || '') };
  }

  async googleResolve(body: any, secret: string | undefined, req: any) {
    this.assertInternal(secret);
    const email = String(body?.email || '').trim().toLowerCase();
    const sub = String(body?.sub || '');
    const emailVerified = body?.email_verified === true;
    if (!email || !sub) throw new BadRequestException({ ok: false, error: 'invalid_payload' });

    let user = await this.prisma.user.findUnique({ where: { googleId: sub } });
    if (!user) {
      const byEmail = await this.prisma.user.findUnique({ where: { email } });
      if (byEmail) {
        if (!emailVerified) throw new ForbiddenException({ ok: false, error: 'email_unverified' });
        user = await this.prisma.user.update({ where: { id: byEmail.id }, data: { googleId: sub, emailVerifiedAt: new Date(), avatar: byEmail.avatar || body?.avatar || null } });
      } else {
        user = await this.newRandomPasswordUser({
          email, googleId: sub, emailVerifiedAt: emailVerified ? new Date() : null,
          firstName: String(body?.name || '').split(' ')[0] || email.split('@')[0],
          lastName: String(body?.name || '').split(' ').slice(1).join(' ') || null,
          avatar: body?.avatar || null,
        });
      }
    }
    if (!user.isActive) throw new UnauthorizedException({ ok: false, error: 'inactive' });
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const session_token = await this.createSession(user.id, req);
    return { ok: true, session_token, user: this.publicUser(user) };
  }

  async getProfile(req: any) {
    const { user } = await this.requireUser(req);
    return { ok: true, profile: {
      display_name: this.publicUser(user).display_name,
      first_name: user.firstName || '', last_name: user.lastName || '',
      phone: user.mobile || '', email: user.email || '',
      national_id: user.nationalId || '', birthdate: user.birthDate ? user.birthDate.toISOString().slice(0, 10) : '',
      avatar: user.avatar || '',
    } };
  }

  async updateProfile(body: any, req: any) {
    const { user } = await this.requireUser(req);
    const data: any = {};
    if (body.first_name !== undefined || body.display_name !== undefined) data.firstName = String(body.first_name || body.display_name || '').slice(0, 60) || null;
    if (body.last_name !== undefined) data.lastName = String(body.last_name || '').slice(0, 60) || null;
    if (body.email !== undefined && body.email !== user.email) {
      const email = String(body.email || '').trim().toLowerCase();
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new BadRequestException({ ok: false, error: 'invalid_email' });
      if (email) {
        const taken = await this.prisma.user.findUnique({ where: { email } });
        if (taken && taken.id !== user.id) throw new BadRequestException({ ok: false, error: 'email_taken' });
      }
      data.email = email || null;
    }
    if (body.national_id !== undefined && body.national_id) {
      if (!/^\d{10}$/.test(String(body.national_id))) throw new BadRequestException({ ok: false, error: 'invalid_national_id' });
      data.nationalId = String(body.national_id);
    }
    if (body.birthdate !== undefined && body.birthdate) {
      const d = new Date(String(body.birthdate));
      if (isNaN(d.getTime())) throw new BadRequestException({ ok: false, error: 'invalid_birthdate' });
      const age = (Date.now() - d.getTime()) / (365.25 * 86400_000);
      if (age < 18) throw new BadRequestException({ ok: false, error: 'underage' });
      data.birthDate = d;
    }
    await this.prisma.user.update({ where: { id: user.id }, data });
    return { ok: true };
  }

  async linkPhone(body: any, req: any) {
    const { user } = await this.requireUser(req);
    const phone = String(body?.phone || ''); const code = String(body?.code || '');
    if (!PHONE_RE.test(phone)) throw new BadRequestException({ ok: false, error: 'invalid_phone' });
    const valid = await this.checkOtp(phone, code);
    if (!valid) throw new BadRequestException({ ok: false, error: 'invalid_code' });

    const taken = await this.prisma.user.findUnique({ where: { mobile: phone } });
    if (taken && taken.id !== user.id) {
      /* اگر حساب مقصد یک حساب خالیِ فقط-شماره باشد (بدون ایمیل/گوگل/سفارش)، آن را در حساب فعلی ادغام کن */
      const [orders, txs, visas] = await Promise.all([
        this.prisma.order.count({ where: { userId: taken.id } }),
        this.prisma.transaction.count({ where: { userId: taken.id } }),
        this.prisma.visaCase.count({ where: { userId: taken.id } }),
      ]);
      const isShell = !taken.email && !taken.googleId && orders === 0 && txs === 0 && visas === 0;
      const currentHasIdentity = !!(user.email || user.googleId);
      if (isShell && currentHasIdentity) {
        await this.prisma.$transaction(async (tx) => {
          await tx.user.update({ where: { id: taken.id }, data: { mobile: null } });
          await tx.customerSession.updateMany({ where: { userId: taken.id }, data: { userId: user.id } });
          await tx.passenger.updateMany({ where: { userId: taken.id }, data: { userId: user.id } }).catch(() => {});
          await tx.notification.updateMany({ where: { userId: taken.id }, data: { userId: user.id } }).catch(() => {});
          const favA = ((user.favoriteKeys as any)?.items) || [];
          const favB = ((taken.favoriteKeys as any)?.items) || [];
          const merged = [...favA];
          for (const f of favB) if (!merged.some((x) => x.key === f.key)) merged.push(f);
          await tx.user.update({ where: { id: user.id }, data: { mobile: phone, favoriteKeys: { items: merged } } });
          await tx.user.delete({ where: { id: taken.id } });
        });
        return { ok: true, merged: true };
      }
      throw new BadRequestException({ ok: false, error: 'phone_taken', message: 'این شماره به حساب دیگری متصل است' });
    }
    await this.prisma.user.update({ where: { id: user.id }, data: { mobile: phone } });
    return { ok: true };
  }

  async listSessions(req: any) {
    const { user, session } = await this.requireUser(req);
    const rows = await this.prisma.customerSession.findMany({ where: { userId: user.id, expiresAt: { gt: new Date() } }, orderBy: { lastSeenAt: 'desc' } });
    return { ok: true, items: rows.map((s) => ({
      id: s.id, current: s.id === session.id, device: s.device || 'دسکتاپ',
      ip: s.ip || '', last_seen: s.lastSeenAt.toISOString(), created_at: s.createdAt.toISOString(),
    })) };
  }

  async revokeSessions(body: any, req: any) {
    const { user, session } = await this.requireUser(req);
    if (body?.all === true) await this.prisma.customerSession.deleteMany({ where: { userId: user.id, id: { not: session.id } } });
    else if (body?.id) await this.prisma.customerSession.deleteMany({ where: { userId: user.id, id: String(body.id) } });
    return { ok: true };
  }

  private sanitizeFavs(input: any) {
    if (!Array.isArray(input)) return [];
    return input.slice(0, 200).filter((x) => x && typeof x.key === 'string' && x.key)
      .map((x) => ({
        key: String(x.key).slice(0, 120),
        ts: Number(x.ts) || 0,
        source: typeof x.source === 'string' ? x.source.slice(0, 24) : '',
        title: typeof x.title === 'string' ? x.title.slice(0, 200) : '',
        image: typeof x.image === 'string' ? x.image.slice(0, 500) : null,
        url: typeof x.url === 'string' ? x.url.slice(0, 300) : null,
        deleted: x.deleted === true,
      }));
  }
  async getFavorites(req: any) {
    const { user } = await this.requireUser(req);
    const fav = (user.favoriteKeys as any) || {};
    return { ok: true, items: this.sanitizeFavs(fav.items) };
  }
  async setFavorites(body: any, req: any) {
    const { user } = await this.requireUser(req);
    const items = this.sanitizeFavs(body?.items);
    await this.prisma.user.update({ where: { id: user.id }, data: { favoriteKeys: { items } } });
    return { ok: true, items };
  }

  async saveAvatar(filename: string, req: any) {
    const { user } = await this.requireUser(req);
    const base = (process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
    const avatar = `${base}/uploads/avatars/${filename}`;
    await this.prisma.user.update({ where: { id: user.id }, data: { avatar } });
    return { ok: true, avatar };
  }

  async overview(req: any) {
    const { user } = await this.requireUser(req);
    const [orders, sessions] = await Promise.all([
      this.prisma.order.count({ where: { userId: user.id } }),
      this.prisma.customerSession.count({ where: { userId: user.id, expiresAt: { gt: new Date() } } }),
    ]);
    const favs = this.sanitizeFavs(((user.favoriteKeys as any) || {}).items).length;
    return { ok: true, stats: { orders, favorites: favs, sessions } };
  }

  async bookings(req: any) {
    const { user } = await this.requireUser(req);
    const t = String(req?.query?.type || '').toUpperCase();
    const orders = await this.prisma.order.findMany({
      where: { userId: user.id, ...(t ? { items: { some: { itemType: t } } } : {}) },
      orderBy: { createdAt: 'desc' }, take: 50,
      include: { items: true, payments: { take: 1, orderBy: { createdAt: 'desc' } } },
    });
    return { ok: true, items: orders };
  }
  async transactions(req: any) {
    const { user } = await this.requireUser(req);
    const tx = await this.prisma.transaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 50 });
    return { ok: true, items: tx };
  }
}
