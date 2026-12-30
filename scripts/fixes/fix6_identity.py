import pathlib, re, shutil, json, subprocess
API = pathlib.Path('apps/api')
SRC = API/'src'

# کشف schema.prisma و فیلد رمز User و hasher
schema = next((p for p in pathlib.Path('.').rglob('schema.prisma') if 'node_modules' not in str(p)), None)
assert schema, 'schema.prisma not found'
st = schema.read_text(encoding='utf-8')
user_block = re.search(r'model User \{.*?\n\}', st, re.S)
pwd_field = 'passwordHash'
if user_block:
    m = re.search(r'^\s*(\w*password\w*)\s', user_block.group(0), re.I | re.M)
    if m: pwd_field = m.group(1)
pkg = json.loads((API/'package.json').read_text())
deps = {**pkg.get('dependencies', {}), **pkg.get('devDependencies', {})}
hasher = 'argon2' if 'argon2' in deps else ('bcryptjs' if 'bcryptjs' in deps else ('bcrypt' if 'bcrypt' in deps else None))
ps = (SRC/'prisma/prisma.service.ts').read_text(encoding='utf-8')
m = re.search(r"import\s*\{[^}]*PrismaClient[^}]*\}\s*from\s*['\"]([^'\"]+)['\"]", ps)
client_path = m.group(1) if m else '@prisma/client'
wpsync = (SRC/'wordpress-sync/wordpress-sync.service.ts').read_text(encoding='utf-8')
wp_envs = re.findall(r'process\.env\.(\w*(?:WORDPRESS|WP)\w*)', wpsync)
wp_env = wp_envs[0] if wp_envs else 'WORDPRESS_API_URL'
print('detected → schema:', schema, '| pwd field:', pwd_field, '| hasher:', hasher, '| wp env:', wp_env)

# 1) مدل لینک
if 'WpIdentityLink' not in st:
    shutil.copy(schema, str(schema)+'.bak-fix')
    st += '''

model WpIdentityLink {
  id           String   @id @default(cuid())
  userId       String   @unique
  wpUserId     Int      @unique
  email        String?
  mobile       String?
  displayName  String?
  roles        String?
  lastSyncedAt DateTime @default(now())
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  @@index([email])
  @@index([mobile])
}
'''
    schema.write_text(st, encoding='utf-8'); print('✅ WpIdentityLink added')

# 2) ماژول هویت
D = SRC/'wordpress-identity'; D.mkdir(exist_ok=True)
helpers = f'''// NS-FIX-v1 — standalone helpers (own PrismaClient; no DI coupling)
import {{ PrismaClient }} from '{client_path}';
import * as crypto from 'crypto';
{("import * as argon2 from 'argon2';" if hasher=='argon2' else ("import * as bcrypt from '"+hasher+"';" if hasher else "// no hasher dep"))}

const prisma = new PrismaClient();
const WP_BASE = (process.env.{wp_env} || process.env.WORDPRESS_URL || 'http://localhost:8080').replace(/\\/$/, '').replace(/\\/wp-json$/, '');
const SECRET = process.env.NEXTSAFAR_WP_IDENTITY_SECRET || '';

export function normMobile(m?: string | null): string {{
  let s = String(m || '').replace(/\\D+/g, '');
  if (s.startsWith('98') && s.length > 10) s = '0' + s.slice(2);
  if (s.startsWith('9') && s.length === 10) s = '0' + s;
  return s;
}}
function signedHeaders(body: string) {{
  const ts = String(Math.floor(Date.now() / 1000));
  return {{ 'Content-Type': 'application/json', 'x-ns-timestamp': ts,
    'x-ns-signature': crypto.createHmac('sha256', SECRET).update(ts + '.' + body).digest('hex') }};
}}
async function wpCall(path: string, payload: unknown) {{
  const body = JSON.stringify(payload);
  const r = await fetch(`${{WP_BASE}}/wp-json/nextsafar/v1${{path}}`, {{ method: 'POST', headers: signedHeaders(body), body }});
  if (!r.ok) throw new Error(`WP ${{path}} -> ${{r.status}}`);
  return r.json();
}}
export async function wpVerify(email?: string, mobile?: string, password?: string) {{
  try {{ return await wpCall('/identity/verify', {{ email, mobile: normMobile(mobile), password }}); }}
  catch {{ return {{ exists: false, matched: false, error: true }}; }}
}}
export async function wpPushProfile(p: {{ userId?: string; email?: string; mobile?: string; new_email?: string; new_mobile?: string }}) {{
  try {{
    const link = p.userId ? await prisma.wpIdentityLink.findUnique({{ where: {{ userId: String(p.userId) }} }}) : null;
    await wpCall('/identity/update', {{ wp_id: link?.wpUserId, email: p.email, new_email: p.new_email, new_mobile: p.new_mobile }});
    if (link) await prisma.wpIdentityLink.update({{ where: {{ id: link.id }}, data: {{ email: p.new_email ?? link.email, mobile: p.new_mobile ?? link.mobile, lastSyncedAt: new Date() }} }});
  }} catch (e) {{ console.warn('[wp-identity] push failed', (e as Error).message); }}
}}
export async function linkIdentity(userId: string | number, wp: any) {{
  const data = {{ userId: String(userId), wpUserId: wp.wp_id, email: wp.email || null, mobile: normMobile(wp.mobile) || null,
    displayName: wp.display_name || null, roles: (wp.roles || []).join(','), lastSyncedAt: new Date() }};
  await prisma.wpIdentityLink.upsert({{ where: {{ userId: String(userId) }}, create: data, update: data }}).catch(() => null);
}}
export async function healPassword(email?: string, mobile?: string, password?: string): Promise<boolean> {{
  {'''const v = await wpVerify(email, mobile, password);
  if (!v?.matched) return false;
  const where: any[] = [];
  if (email) where.push({ email });
  const nm = normMobile(mobile); if (nm) where.push({ mobile: nm });
  if (!where.length) return false;
  const user = await prisma.user.findFirst({ where: { OR: where } });
  if (!user) return false;
  const hash = ''' + ('await argon2.hash(password!)' if hasher=='argon2' else ('await bcrypt.hash(password!, 10)' if hasher else 'null')) + ''';
  if (!hash) return false;
  await prisma.user.update({ where: { id: user.id }, data: { __PWD__: hash } as any });
  await linkIdentity(user.id, v.user);
  return true;'''.replace('__PWD__', pwd_field)}
}}
export async function handleWpWebhook(payload: any) {{
  const {{ event, wp_id, email, old_email, mobile, display_name, roles }} = payload;
  const nm = normMobile(mobile);
  if (event === 'user_deleted') {{ await prisma.wpIdentityLink.deleteMany({{ where: {{ wpUserId: Number(wp_id) }} }}); return {{ ok: true }}; }}
  let link = await prisma.wpIdentityLink.findUnique({{ where: {{ wpUserId: Number(wp_id) }} }});
  if (!link) {{
    const where: any[] = [];
    if (email) where.push({{ email }}); if (old_email) where.push({{ email: old_email }}); if (nm) where.push({{ mobile: nm }});
    const user = where.length ? await prisma.user.findFirst({{ where: {{ OR: where }} }}) : null;
    if (user) {{ await linkIdentity(user.id, {{ wp_id, email, mobile: nm, display_name, roles }}); link = await prisma.wpIdentityLink.findUnique({{ where: {{ userId: String(user.id) }} }}); }}
  }}
  if (!link) return {{ ok: true, linked: false }};
  const user = await prisma.user.findUnique({{ where: {{ id: isNaN(Number(link.userId)) ? link.userId : Number(link.userId) }} as any }}).catch(() => null);
  if (user) {{
    const data: any = {{}};
    if (email && email !== (user as any).email) {{
      const clash = await prisma.user.findFirst({{ where: {{ email }} }});
      if (!clash) data.email = email; else console.warn('[wp-identity] email clash, skipped:', email);
    }}
    if (nm && nm !== (user as any).mobile) {{
      const clash = await prisma.user.findFirst({{ where: {{ mobile: nm }} }});
      if (!clash) data.mobile = nm;
    }}
    if (Object.keys(data).length) await prisma.user.update({{ where: {{ id: (user as any).id }}, data }});
  }}
  await prisma.wpIdentityLink.update({{ where: {{ id: link.id }}, data: {{ email: email || link.email, mobile: nm || link.mobile, displayName: display_name || link.displayName, lastSyncedAt: new Date() }} }});
  return {{ ok: true, linked: true }};
}}
export async function reconcile() {{
  const body = '{{}}'; const ts = String(Math.floor(Date.now() / 1000));
  const r = await fetch(`${{WP_BASE}}/wp-json/nextsafar/v1/identity/list`, {{ headers: signedHeaders(body).constructor === Object ? {{ 'x-ns-timestamp': ts, 'x-ns-signature': crypto.createHmac('sha256', SECRET).update(ts + '.' + body).digest('hex') }} : {{}} }});
  if (!r.ok) throw new Error('identity/list failed');
  const list = await r.json(); const report: any[] = [];
  for (const wp of list) {{
    const where: any[] = [];
    if (wp.email) where.push({{ email: wp.email }});
    const nm = normMobile(wp.mobile); if (nm) where.push({{ mobile: nm }});
    const user = where.length ? await prisma.user.findFirst({{ where: {{ OR: where }} }}) : null;
    if (user) {{ await linkIdentity(user.id, {{ ...wp, mobile: nm }}); report.push({{ wp: wp.email, linked: true }}); }}
    else report.push({{ wp: wp.email, linked: false }});
  }}
  return report;
}}
export function verifySignature(ts: string, sig: string, rawBody: string): boolean {{
  if (!ts || !sig || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const calc = crypto.createHmac('sha256', SECRET).update(ts + '.' + rawBody).digest('hex');
  try {{ return crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(sig)); }} catch {{ return false; }}
}}
'''
(D/'wp-identity.helpers.ts').write_text(helpers, encoding='utf-8')

interceptor = '''// NS-FIX-v1 — global interceptor: register guard / login self-heal / profile push
import { CallHandler, ConflictException, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, catchError, from, switchMap, tap, throwError } from 'rxjs';
import { wpVerify, linkIdentity, healPassword, wpPushProfile, normMobile } from './wp-identity.helpers';

@Injectable()
export class WpIdentityInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler): Observable<any> {
    const req = ctx.switchToHttp().getRequest();
    const url: string = req.url || '';
    const method: string = req.method || 'GET';
    const body = req.body || {};
    if (/\\/internal\\//.test(url)) return next.handle(); // webhook path — no push loop
    const hasCreds = body?.password && (body?.email || body?.mobile || body?.username);
    const isRegister = method === 'POST' && /register|sign-?up/i.test(url) && hasCreds;
    const isLogin = method === 'POST' && /login|sign-?in/i.test(url) && hasCreds;
    const isProfile = /PATCH|PUT|POST/.test(method) && /(users\\/profile|auth\\/me|admin\\/users\\/[^/]+|users\\/[^/]+)$/.test(url.split('?')[0]) && (body?.email || body?.mobile);

    const pre = async () => {
      if (!isRegister) return;
      const v = await wpVerify(body.email, body.mobile, body.password);
      if (v?.exists && !v?.matched && !v?.error) {
        throw new ConflictException({
          code: 'PASSWORD_MISMATCH_WP',
          message: 'این ایمیل/شماره در وردپرس ثبت شده است. رمز عبور باید با رمز حساب وردپرس شما یکسان باشد (یا از بازیابی رمز استفاده کنید).',
        });
      }
      if (v?.matched) (req as any).__nsWp = v.user;
    };

    return from(pre()).pipe(
      switchMap(() =>
        next.handle().pipe(
          tap((res) => {
            const data = res?.data ?? res;
            if (isRegister && (req as any).__nsWp) {
              const id = data?.id ?? data?.user?.id;
              if (id) void linkIdentity(id, (req as any).__nsWp);
            }
            if (isProfile) {
              const id = data?.id ?? (req as any).user?.id ?? (req as any).user?.userId;
              void wpPushProfile({ userId: id, email: data?.email ?? (req as any).user?.email, new_email: body.email, new_mobile: body.mobile ? normMobile(body.mobile) : undefined });
            }
          }),
          catchError((err) => {
            const status = err?.status ?? err?.getStatus?.();
            if (isLogin && status === 401 && !(req as any).__nsHealed) {
              (req as any).__nsHealed = true;
              return from(healPassword(body.email || body.username, body.mobile, body.password)).pipe(
                switchMap((ok) => (ok ? next.handle() : throwError(() => err))),
              );
            }
            return throwError(() => err);
          }),
        ),
      ),
    );
  }
}
'''
(D/'wp-identity.interceptor.ts').write_text(interceptor, encoding='utf-8')

controller = '''// NS-FIX-v1
import { Body, Controller, Headers, HttpCode, Post, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { handleWpWebhook, reconcile, verifySignature } from './wp-identity.helpers';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller()
export class WpIdentityController {
  @Post('internal/wordpress/identity-sync')
  @HttpCode(200)
  async webhook(@Headers('x-ns-timestamp') ts: string, @Headers('x-ns-signature') sig: string, @Req() req: any) {
    const raw = JSON.stringify(req.body ?? {});
    if (!verifySignature(ts || '', sig || '', raw)) throw new UnauthorizedException('bad signature');
    return handleWpWebhook(req.body);
  }
  @Post('admin/identity/reconcile')
  @UseGuards(JwtAuthGuard)
  reconcile() { return reconcile(); }
}
'''
(D/'wp-identity.controller.ts').write_text(controller, encoding='utf-8')

module = '''// NS-FIX-v1
import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { WpIdentityController } from './wp-identity.controller';
import { WpIdentityInterceptor } from './wp-identity.interceptor';

@Module({
  controllers: [WpIdentityController],
  providers: [{ provide: APP_INTERCEPTOR, useClass: WpIdentityInterceptor }],
})
export class WpIdentityModule {}
'''
(D/'wp-identity.module.ts').write_text(module, encoding='utf-8')

# ثبت در app.module.ts
f = SRC/'app.module.ts'; s = f.read_text(encoding='utf-8')
if 'WpIdentityModule' not in s:
    shutil.copy(f, str(f)+'.bak-fix')
    s = "import { WpIdentityModule } from './wordpress-identity/wp-identity.module';\n" + s
    s = re.sub(r'imports:\s*\[', 'imports: [WpIdentityModule, ', s, count=1)
    f.write_text(s, encoding='utf-8'); print('✅ app.module.ts patched')
print('DONE. next: prisma db push + env secret (below)')
