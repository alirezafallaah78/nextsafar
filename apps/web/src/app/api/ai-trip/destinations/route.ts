import { NextResponse } from "next/server";

const CORE = process.env.CORE_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

export const revalidate = 3600;

/* لیست شهرها برای اتوکامپلیت مقصد — از Node.js Core */
export async function GET() {
  try {
    const res = await fetch(`${CORE}/ai/destinations`, { next: { revalidate: 3600 } });
    if (!res.ok) return NextResponse.json({ items: [] });
    const data = await res.json();
    return NextResponse.json({ items: data.items ?? [] });
  } catch {
    return NextResponse.json({ items: [] });
  }
}
