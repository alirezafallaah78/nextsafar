"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Globe, Settings as SettingsIcon } from "lucide-react"

import { Panel } from "@/components/dashboard/panel"
import InfoItem from "@/components/settings/InfoItem"
import { SettingsLayout } from "@/components/settings/settings-layout"
import { settingModules } from "@/components/settings/settings-nav"
import { getSettings, type AllSettings } from "@/lib/admin-settings"

export default function SettingsOverviewPage() {
  const [mounted, setMounted] = useState(false)
  const [settings, setSettings] = useState<AllSettings | null>(null)

  useEffect(() => {
    setMounted(true)
    setSettings(getSettings())
  }, [])

  if (!mounted || !settings) {
    return (
      <SettingsLayout title="نمای کلی" description="مدیریت پیکربندی سیستم و ماژول‌های مختلف">
        <div className="h-48 animate-pulse rounded-lg bg-muted" />
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </SettingsLayout>
    )
  }

  return (
    <SettingsLayout title="نمای کلی" description="مدیریت پیکربندی سیستم و ماژول‌های مختلف">
      {/* اطلاعات کلی سایت */}
      <Panel title="اطلاعات کلی سایت" description="تنظیمات پایه پلتفرم" icon={Globe}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <InfoItem label="نام سایت" value={settings.general.siteName} />
          <InfoItem label="آدرس سایت" value={settings.general.siteUrl} ltr />
          <InfoItem label="تلفن پشتیبانی" value={settings.general.supportPhone} ltr />
          <InfoItem label="ایمیل پشتیبانی" value={settings.general.supportEmail} ltr />
          <InfoItem label="منطقه زمانی" value={settings.general.timezone} />
          <InfoItem label="زبان" value={settings.general.language === "fa" ? "فارسی" : "انگلیسی"} />
        </div>
      </Panel>

      {/* ماژول‌های تنظیمات — از منبع واحد مشترک با سایدبار */}
      <Panel title="ماژول‌های تنظیمات" description="برای ویرایش هر بخش روی کارت مربوطه کلیک کنید" icon={SettingsIcon}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {settingModules.map((m) => {
            const Icon = m.icon
            const [bgClass, textClass] = m.colorClass.split(" ")
            return (
              <Link
                key={m.href}
                href={m.href}
                className="group relative overflow-hidden rounded-lg border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card-hover"
              >
                <div className="flex items-start gap-3">
                  <span className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg ${bgClass} transition group-hover:scale-110`}>
                    <Icon className={`h-5 w-5 ${textClass}`} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-foreground group-hover:text-primary">{m.label}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{m.desc}</p>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </Panel>
    </SettingsLayout>
  )
}
