import pathlib, re, shutil
API = pathlib.Path('apps/api/src'); ADM = pathlib.Path('apps/admin')

# کشف مسیر import کلاینت پریزما و نام گاردها
ps = (API/'prisma/prisma.service.ts').read_text(encoding='utf-8')
m = re.search(r"import\s*\{[^}]*PrismaClient[^}]*\}\s*from\s*['\"]([^'\"]+)['\"]", ps)
client_path = m.group(1) if m else '@prisma/client'
prisma_import = client_path if client_path.startswith('@') or client_path.startswith('.') else '@prisma/client'
def exported(p):
    t = pathlib.Path(p).read_text(encoding='utf-8')
    m = re.search(r'export class (\w+)', t); return m.group(1) if m else None
jwt = exported(API/'auth/guards/jwt-auth.guard.ts') or 'JwtAuthGuard'
roles_guard = exported(API/'auth/guards/roles.guard.ts') or 'RolesGuard'
roles_dec = exported(API/'auth/decorators/roles.decorator.ts') or 'Roles'
print('detected:', client_path, jwt, roles_guard, roles_dec)

svc = f'''// NS-FIX-v1 — schema-agnostic global search via Prisma DMMF
import {{ Injectable }} from '@nestjs/common';
import {{ Prisma }} from '{prisma_import}';
import {{ PrismaService }} from '../prisma/prisma.service';

const ROUTES: Record<string, {{ label: string; route: string; detail: boolean; title: string[] }}> = {{
  tour: {{ label: 'تورها', route: '/tours', detail: false, title: ['title','name','slug'] }},
  hotel: {{ label: 'هتل‌ها', route: '/hotels', detail: false, title: ['name','title','slug'] }},
  lead: {{ label: 'درخواست‌ها', route: '/leads', detail: true, title: ['customerName','title','phone','mobile'] }},
  order: {{ label: 'سفارش‌ها', route: '/orders', detail: true, title: ['code','reference','id'] }},
  payment: {{ label: 'پرداخت‌ها', route: '/payments', detail: false, title: ['reference','authority','id'] }},
  refund: {{ label: 'استردادها', route: '/refunds', detail: false, title: ['reason','id'] }},
  user: {{ label: 'کاربران', route: '/users', detail: true, title: ['firstName','email','mobile'] }},
  passenger: {{ label: 'مسافران', route: '/users/passengers', detail: false, title: ['firstName','passportNumber','nationalId'] }},
  visacase: {{ label: 'پرونده‌های ویزا', route: '/visas/cases', detail: true, title: ['code','id'] }},
  visa: {{ label: 'ویزاها', route: '/visas', detail: true, title: ['title','name'] }},
  page: {{ label: 'برگه‌ها', route: '/pages', detail: false, title: ['title','slug'] }},
  coupon: {{ label: 'کدهای تخفیف', route: '/coupons', detail: false, title: ['code','title'] }},
  mediafile: {{ label: 'رسانه‌ها', route: '/media', detail: false, title: ['name','filename','title'] }},
}};
const PREFERRED = ['title','name','firstName','lastName','displayName','customerName','email','mobile','phone','slug','code','reference','authority','trackingCode','nationalId','passportNumber'];

@Injectable()
export class GlobalSearchService {{
  constructor(private readonly prisma: PrismaService) {{}}
  async search(q: string) {{
    const query = (q || '').trim();
    if (query.length < 2) return {{ query, groups: [] }};
    const models: any[] = (Prisma as any).dmmf?.datamodel?.models ?? [];
    const groups: any[] = [];
    for (const m of models) {{
      const cfg = ROUTES[m.name.toLowerCase()];
      if (!cfg) continue;
      const prop = m.name.charAt(0).toLowerCase() + m.name.slice(1);
      const delegate = (this.prisma as any)[prop];
      if (!delegate?.findMany) continue;
      const strFields: string[] = m.fields.filter((f: any) => f.type === 'String' && !f.isList).map((f: any) => f.name);
      const fields = PREFERRED.filter((p) => strFields.includes(p)).slice(0, 8);
      if (!fields.length) continue;
      try {{
        const rows = await delegate.findMany({{
          where: {{ OR: fields.map((f) => ({{ [f]: {{ contains: query, mode: 'insensitive' }} }})) }},
          take: 5,
        }});
        if (!rows.length) continue;
        const items = rows.map((r: any) => {{
          const title = cfg.title.map((f) => r[f]).find(Boolean)
            || [r.firstName, r.lastName].filter(Boolean).join(' ')
            || r.email || r.mobile || r.slug || String(r.id);
          return {{
            id: String(r.id), title: String(title),
            subtitle: r.status ?? r.email ?? r.mobile ?? null,
            url: cfg.detail ? `${{cfg.route}}/${{r.id}}` : cfg.route,
          }};
        }});
        groups.push({{ model: m.name, label: cfg.label, items }});
      }} catch {{ /* model without table / column mismatch — skip */ }}
    }}
    return {{ query, groups }};
  }}
}}
'''
(API/'admin/global-search.service.ts').write_text(svc, encoding='utf-8')

ctl = f'''// NS-FIX-v1
import {{ Controller, Get, Query, UseGuards }} from '@nestjs/common';
import {{ {jwt} }} from '../auth/guards/jwt-auth.guard';
import {{ {roles_guard} }} from '../auth/guards/roles.guard';
import {{ {roles_dec} }} from '../auth/decorators/roles.decorator';
import {{ GlobalSearchService }} from './global-search.service';

@Controller('admin')
export class GlobalSearchController {{
  constructor(private readonly svc: GlobalSearchService) {{}}
  @Get('global-search')
  @UseGuards({jwt}, {roles_guard})
  @{roles_dec}('admin', 'super_admin', 'support', 'tour_agent', 'visa_agent', 'hotel_agent', 'finance', 'content')
  search(@Query('q') q: string) {{ return this.svc.search(q); }}
}}
'''
(API/'admin/global-search.controller.ts').write_text(ctl, encoding='utf-8')

# ثبت در admin.module.ts
f = API/'admin/admin.module.ts'; s = f.read_text(encoding='utf-8')
if 'GlobalSearchController' not in s:
    shutil.copy(f, str(f)+'.bak-fix')
    s = "import { GlobalSearchController } from './global-search.controller';\nimport { GlobalSearchService } from './global-search.service';\n" + s
    s = re.sub(r'controllers:\s*\[', 'controllers: [GlobalSearchController, ', s, count=1)
    s = re.sub(r'providers:\s*\[', 'providers: [GlobalSearchService, ', s, count=1)
    f.write_text(s, encoding='utf-8'); print('✅ admin.module.ts patched')

# کامپوننت فرانت ادمین
gs = ADM/'components/layout/global-search.tsx'
orig = gs.read_text(encoding='utf-8') if gs.exists() else ''
shutil.copy(gs, str(gs)+'.bak-fix') if gs.exists() and not pathlib.Path(str(gs)+'.bak-fix').exists() else None
# نام exportهای قبلی را حفظ کن
names = set(re.findall(r'export (?:default )?(?:function|const|class) (\w+)', orig))
default_name = re.search(r'export default (\w+)', orig)
api_lib = (ADM/'lib/api.ts').read_text(encoding='utf-8') if (ADM/'lib/api.ts').exists() else ''
envs = re.findall(r'process\.env\.(NEXT_PUBLIC_[A-Z_]+)', api_lib)
base_env = envs[0] if envs else 'NEXT_PUBLIC_API_URL'
auth_lib = (ADM/'lib/auth.ts').read_text(encoding='utf-8') if (ADM/'lib/auth.ts').exists() else ''
tok = re.search(r"localStorage\.getItem\(['\"]([^'\"]+)['\"]\)", auth_lib)
tok_key = tok.group(1) if tok else 'token'

comp = '''"use client"; // NS-FIX-v1
import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

type Item = { id: string; title: string; subtitle?: string | null; url: string };
type Group = { model: string; label: string; items: Item[] };

const BASE = (process.env.__BASE_ENV__ || "").replace(/\\/$/, "");
const TOKEN_KEY = "__TOK__";

export function GlobalSearch() {
  const [q, setQ] = useState("");
  const [groups, setGroups] = useState<Group[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abort = useRef<AbortController | null>(null);

  const run = useCallback(async (query: string) => {
    if (query.trim().length < 2) { setGroups([]); return; }
    abort.current?.abort();
    const ctrl = new AbortController(); abort.current = ctrl;
    setLoading(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
      const res = await fetch(`${BASE}/admin/global-search?q=${encodeURIComponent(query.trim())}`, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        signal: ctrl.signal,
      });
      const j = await res.json();
      const data = j?.data ?? j;
      setGroups(data?.groups ?? []);
      setOpen(true);
    } catch { /* aborted or network */ } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); inputRef.current?.focus(); }
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("click", onClick); };
  }, []);

  return (
    <div ref={boxRef} className="relative w-full max-w-md" dir="rtl">
      <input
        ref={inputRef}
        value={q}
        onChange={(e) => {
          const v = e.target.value; setQ(v);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => run(v), 300);
        }}
        onFocus={() => { if (groups.length) setOpen(true); }}
        placeholder="جستجو در همه بخش‌ها… (Ctrl+K)"
        className="h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
      {open && (
        <div className="absolute top-full z-50 mt-2 max-h-96 w-full overflow-auto rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg">
          {loading && <div className="p-3 text-sm text-muted-foreground">در حال جستجو…</div>}
          {!loading && groups.length === 0 && <div className="p-3 text-sm text-muted-foreground">نتیجه‌ای یافت نشد</div>}
          {groups.map((g) => (
            <div key={g.model} className="mb-2">
              <div className="px-2 py-1 text-xs font-bold text-muted-foreground">{g.label}</div>
              {g.items.map((it) => (
                <button key={g.model + it.id} type="button"
                  onClick={() => { setOpen(false); setQ(""); router.push(it.url); }}
                  className="block w-full rounded-md px-2 py-1.5 text-right text-sm hover:bg-accent">
                  <span className="font-medium">{it.title}</span>
                  {it.subtitle ? <span className="mr-2 text-xs text-muted-foreground">{String(it.subtitle)}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
'''
comp = comp.replace('__BASE_ENV__', base_env).replace('__TOK__', tok_key)
extra = ''
for n in names - {'GlobalSearch'}:
    extra += f'\nexport {{ GlobalSearch as {n} }};'
if default_name or 'export default' in orig or not orig:
    extra += '\nexport default GlobalSearch;'
gs.write_text(comp + extra + '\n', encoding='utf-8')
print('✅ global-search.tsx rewritten (base env:', base_env, ', token key:', tok_key, ')')
