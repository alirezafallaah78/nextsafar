"use client"
import { useEffect, useState } from "react"
import api from "./api"
import type { MoneyUnit } from "./money"
let cache: { ts: number; unit: MoneyUnit } | null = null
export function useAdminSiteCurrency() {
  const [unit, setUnit] = useState<MoneyUnit>(cache?.unit ?? "rial")
  useEffect(() => {
    let a = true
    ;(async () => {
      try {
        if (cache && Date.now() - cache.ts < 300000) { if (a) setUnit(cache.unit); return }
        const r = await api.get("admin/settings/general")
        const c = String(r.data?.currency || "IRR").toUpperCase()
        const u: MoneyUnit = (c === "IRT" || c === "TOMAN") ? "toman" : "rial"
        cache = { ts: Date.now(), unit: u }; if (a) setUnit(u)
      } catch {}
    })()
    return () => { a = false }
  }, [])
  return { unit }
}
