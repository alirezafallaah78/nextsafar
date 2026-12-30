import pathlib, re, shutil
f = pathlib.Path('apps/admin/components/dashboard/dashboard-calendar.tsx')
orig = f.read_text(encoding='utf-8') if f.exists() else ''
if f.exists(): shutil.copy(f, str(f)+'.bak-fix')
names = set(re.findall(r'export (?:default )?(?:function|const|class) (\w+)', orig))
has_default = ('export default' in orig) or not orig

comp = r'''"use client"; // NS-FIX-v1 — Persian calendar with holidays & events (parity with WP)
import { useMemo, useState } from "react";

/* ---------- accurate Jalali <-> Gregorian (jalaali algorithm) ---------- */
function div(a: number, b: number) { return Math.floor(a / b); }
function jalCal(jy: number) {
  const breaks = [-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
  let bl = breaks.length, gy = jy + 621, leapJ = -14, jp = breaks[0], jm, jump = 0, leap, n, i;
  for (i = 1; i < bl; i += 1) { jm = breaks[i]; jump = jm - jp; if (jy < jm) break; leapJ = leapJ + div(jump, 33) * 8 + div(jump % 33, 4); jp = jm; }
  n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(((n % 33) + 3), 4);
  if (jump % 33 === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  leap = ((((n + 1) % 33) - 1) % 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}
function j2d(jy: number, jm: number, jd: number) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}
function d2j(jdn: number) {
  const gy = d2g(jdn).gy; let jy = gy - 621;
  const r = jalCal(jy); const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: (k % 31) + 1 };
    k -= 186;
  } else { jy -= 1; k += 179; if (r.leap === 1) k += 1; }
  return { jy, jm: 7 + div(k, 30), jd: (k % 30) + 1 };
}
function g2d(gy: number, gm: number, gd: number) {
  return div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * ((gm + 9) % 12) + 2, 5) + gd - 34840408
    - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
}
function d2g(jdn: number) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div((j % 1461), 4) * 5 + 308;
  const gd = div(i % 153, 5) + 1, gm = (div(i, 153) % 12) + 1, gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}
/* ---------- Hijri (tabular) for lunar holidays — ±1 day vs official sighting ---------- */
function hijriToJdn(hy: number, hm: number, hd: number) {
  return hd + Math.ceil(29.5001 * (hm - 1)) + (hy - 1) * 354 + Math.floor((3 + 11 * hy) / 30) + 1948440 - 385;
}
function gregToHijriApprox(gy: number, gm: number, gd: number) {
  const jdn = g2d(gy, gm, gd);
  const hy = Math.floor((jdn - 1948440 + 385) / 354.367 + 0.5);
  for (let y = hy - 1; y <= hy + 1; y++) for (let m = 1; m <= 12; m++) {
    const d0 = hijriToJdn(y, m, 1);
    if (jdn >= d0 && jdn < d0 + 30) return { hy: y, hm: m, hd: jdn - d0 + 1 };
  }
  return { hy, hm: 1, hd: 1 };
}

const MONTHS = ["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
const WEEK = ["ش","ی","د","س","چ","پ","ج"];
type Ev = { title: string; holiday: boolean; lunar?: boolean };
const SOLAR: Record<string, Ev[]> = {
  "1/1":[{title:"جشن نوروز/جشن سال نو",holiday:true}],"1/2":[{title:"عید نوروز",holiday:true}],
  "1/3":[{title:"عید نوروز",holiday:true}],"1/4":[{title:"عید نوروز",holiday:true}],
  "1/12":[{title:"روز جمهوری اسلامی ایران",holiday:true}],"1/13":[{title:"جشن سیزده‌بدر",holiday:true}],
  "1/1":[{title:"جشن نوروز",holiday:true}],
  "2/1":[{title:"روز بزرگداشت سعدی",holiday:false}],"2/12":[{title:"روز معلم",holiday:false}],
  "2/25":[{title:"روز بزرگداشت فردوسی",holiday:false}],
  "3/14":[{title:"رحلت امام خمینی",holiday:true}],"3/15":[{title:"قیام ۱۵ خرداد",holiday:true}],
  "6/1":[{title:"روز بزرگداشت بوعلی سینا و روز پزشک",holiday:false}],
  "6/5":[{title:"روز بزرگداشت زکریای رازی و روز داروساز",holiday:false}],
  "7/8":[{title:"روز بزرگداشت مولوی",holiday:false}],"7/20":[{title:"روز بزرگداشت حافظ",holiday:false}],
  "9/16":[{title:"روز دانشجو",holiday:false}],"9/25":[{title:"روز پژوهش",holiday:false}],
  "11/22":[{title:"پیروزی انقلاب اسلامی",holiday:true}],
  "12/5":[{title:"روز بزرگداشت خواجه نصیرالدین طوسی و روز مهندس",holiday:false}],
  "12/29":[{title:"روز ملی شدن صنعت نفت",holiday:true}],
};
const LUNAR: Record<string, Ev[]> = {
  "1/9":[{title:"تاسوعای حسینی",holiday:true,lunar:true}],"1/10":[{title:"عاشورای حسینی",holiday:true,lunar:true}],
  "2/20":[{title:"اربعین حسینی",holiday:true,lunar:true}],
  "2/28":[{title:"رحلت رسول اکرم؛ شهادت امام حسن مجتبی",holiday:true,lunar:true}],
  "2/30":[{title:"شهادت امام رضا",holiday:true,lunar:true}],
  "3/17":[{title:"میلاد رسول اکرم و امام جعفر صادق",holiday:true,lunar:true}],
  "6/3":[{title:"شهادت حضرت فاطمه زهرا",holiday:true,lunar:true}],
  "7/13":[{title:"ولادت امام علی",holiday:true,lunar:true}],"7/27":[{title:"مبعث رسول اکرم",holiday:true,lunar:true}],
  "8/15":[{title:"ولادت امام زمان (نیمه شعبان)",holiday:true,lunar:true}],
  "9/21":[{title:"شهادت امام علی",holiday:true,lunar:true}],
  "10/1":[{title:"عید سعید فطر",holiday:true,lunar:true}],"10/2":[{title:"تعطیل به مناسبت عید فطر",holiday:true,lunar:true}],
  "10/25":[{title:"شهادت امام جعفر صادق",holiday:true,lunar:true}],
  "12/10":[{title:"عید سعید قربان",holiday:true,lunar:true}],"12/18":[{title:"عید سعید غدیر خم",holiday:true,lunar:true}],
};
function eventsOf(jy: number, jm: number, jd: number): Ev[] {
  const out = [...(SOLAR[`${jm}/${jd}`] || [])];
  const g = d2g(j2d(jy, jm, jd));
  const h = gregToHijriApprox(g.gy, g.gm, g.gd);
  out.push(...(LUNAR[`${h.hm}/${h.hd}`] || []));
  return out;
}
function monthLen(jy: number, jm: number) {
  if (jm <= 6) return 31; if (jm <= 11) return 30;
  return jalCal(jy).leap === 0 ? 30 : 29;
}
const fa = (n: number) => n.toLocaleString("fa-IR");

export function DashboardCalendar() {
  const today = useMemo(() => { const d = new Date(); return d2j(g2d(d.getFullYear(), d.getMonth() + 1, d.getDate())); }, []);
  const [cur, setCur] = useState({ jy: today.jy, jm: today.jm });
  const [sel, setSel] = useState(today.jd);
  const firstDow = useMemo(() => { // شنبه=0
    const g = d2g(j2d(cur.jy, cur.jm, 1)); const js = new Date(g.gy, g.gm - 1, g.gd).getDay();
    return (js + 1) % 7;
  }, [cur]);
  const days = useMemo(() => Array.from({ length: monthLen(cur.jy, cur.jm) }, (_, i) => {
    const d = i + 1; const ev = eventsOf(cur.jy, cur.jm, d);
    const dow = (firstDow + i) % 7;
    return { d, ev, holiday: dow === 6 || ev.some((e) => e.holiday) };
  }), [cur, firstDow]);
  const selEvents = eventsOf(cur.jy, cur.jm, sel);
  const move = (dir: number) => {
    let { jy, jm } = cur; jm += dir;
    if (jm < 1) { jm = 12; jy -= 1; } if (jm > 12) { jm = 1; jy += 1; }
    setCur({ jy, jm }); setSel(1);
  };
  return (
    <div className="rounded-xl border bg-card p-4 text-card-foreground" dir="rtl">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => move(-1)} className="rounded-md border px-2 py-1 text-sm hover:bg-accent">‹</button>
        <div className="text-sm font-bold">{MONTHS[cur.jm - 1]} {fa(cur.jy)}</div>
        <div className="flex gap-1">
          <button type="button" onClick={() => { setCur({ jy: today.jy, jm: today.jm }); setSel(today.jd); }}
            className="rounded-md border px-2 py-1 text-xs hover:bg-accent">امروز</button>
          <button type="button" onClick={() => move(1)} className="rounded-md border px-2 py-1 text-sm hover:bg-accent">›</button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {WEEK.map((w, i) => <div key={w} className={i === 6 ? "text-red-500" : ""}>{w}</div>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: firstDow }).map((_, i) => <div key={"e" + i} />)}
        {days.map(({ d, ev, holiday }) => {
          const isToday = cur.jy === today.jy && cur.jm === today.jm && d === today.jd;
          return (
            <button key={d} type="button" onClick={() => setSel(d)}
              className={[
                "relative flex h-9 flex-col items-center justify-center rounded-md text-sm",
                holiday ? "text-red-500" : "",
                sel === d ? "bg-primary text-primary-foreground" : "hover:bg-accent",
                isToday && sel !== d ? "ring-1 ring-primary" : "",
              ].join(" ")}>
              {fa(d)}
              {ev.length > 0 && <span className={"absolute bottom-0.5 h-1 w-1 rounded-full " + (holiday ? "bg-red-500" : "bg-primary")} />}
            </button>
          );
        })}
      </div>
      <div className="mt-3 border-t pt-3">
        <div className="mb-1 text-xs font-bold text-muted-foreground">مناسبت‌های {fa(sel)} {MONTHS[cur.jm - 1]}</div>
        {selEvents.length === 0 && <div className="text-xs text-muted-foreground">مناسبتی ثبت نشده است</div>}
        {selEvents.map((e, i) => (
          <div key={i} className={"flex items-center gap-2 py-0.5 text-xs " + (e.holiday ? "text-red-500" : "")}>
            <span className={"h-1.5 w-1.5 rounded-full " + (e.holiday ? "bg-red-500" : "bg-primary")} />
            <span>{e.title}{e.lunar ? " *" : ""}</span>
            {e.holiday && <span className="mr-auto rounded bg-red-500/10 px-1.5 text-[10px] text-red-500">تعطیل</span>}
          </div>
        ))}
        <div className="mt-2 text-[10px] text-muted-foreground">* مناسبت قمری (محاسباتی؛ احتمال ±۱ روز اختلاف با تقویم رسمی)</div>
      </div>
    </div>
  );
}
'''
extra = ''
for n in names - {'DashboardCalendar'}:
    extra += f'\nexport {{ DashboardCalendar as {n} }};'
if has_default: extra += '\nexport default DashboardCalendar;'
f.write_text(comp + extra + '\n', encoding='utf-8')
print('✅ dashboard-calendar.tsx rewritten; kept exports:', names or {'DashboardCalendar'})
