import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { coreApiUrl } from "@/lib/api/core-client";
import { SESSION_COOKIE } from "@/lib/api/auth-config";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.json({ success: false, message: "برای ثبت نهایی وارد حساب کاربری شوید" }, { status: 401 });

  const form = await req.formData();
  const slug = String(form.get("slug") || "");
  if (!slug) return NextResponse.json({ success: false, message: "slug نامعتبر" }, { status: 400 });
  form.delete("slug");

  try {
    const res = await fetch(coreApiUrl(`/visa/public/${encodeURIComponent(slug)}/booking`), {
      method: "POST", body: form, headers: { "x-ns-session": token }, signal: AbortSignal.timeout(90000),
    });
    const data = await res.json().catch(() => null);
    return NextResponse.json(data ?? { success: false, message: "پاسخ نامعتبر از سرور" }, { status: res.status });
  } catch (e: any) {
    return NextResponse.json({ success: false, message: e?.message || "ارتباط با سرور برقرار نشد" }, { status: 502 });
  }
}
