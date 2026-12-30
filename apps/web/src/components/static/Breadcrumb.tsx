import { Home } from "lucide-react";
import { SITE } from "@/lib/constants/site";
import BreadcrumbNav, { type BreadcrumbItem } from "@/components/shared/common/BreadcrumbNav";

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * بردکرامپ صفحات استاتیک — از کامپوننت مشترک BreadcrumbNav استفاده می‌کند
 * (موبایل: تک‌خط اسکرول‌افقی) + اسکیمای BreadcrumbList برای سئو.
 */
export default function Breadcrumb({ items }: { items: Crumb[] }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "صفحه اصلی", item: SITE.url },
      ...items.map((c, i) => ({
        "@type": "ListItem",
        position: i + 2,
        name: c.label,
        ...(c.href ? { item: `${SITE.url}${c.href}` } : {}),
      })),
    ],
  };

  const navItems: BreadcrumbItem[] = [
    { label: "صفحه اصلی", href: "/", icon: Home },
    ...items,
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <BreadcrumbNav items={navItems} />
    </>
  );
}
