import Link from "next/link";
import { getMenus } from "@/lib/api/menu";

/* ═══ گروه‌بندی منوها ═══ */
interface MenuGroup {
  title: string;
  items: { id: number; title: string; url: string }[];
}

export default async function MenuColumns() {
  const secMenu = await getMenus("secmenu");

  // گروه‌بندی بر اساس URL
  const groups: MenuGroup[] = [
    {
      title: "دسترسی سریع",
      items: secMenu.filter((item) =>
        ["/tours", "/hotels", "/flights", "/visas", "/destinations"].includes(item.url)
      ),
    },
    {
      title: "راهنما و اطلاعات",
      items: secMenu.filter((item) =>
        ["/magazine/guide", "/airports", "/restaurants", "/hospitals", "/magazine/news"].includes(item.url)
      ),
    },
    {
      title: "پشتیبانی",
      items: [
        { id: 9001, title: "درباره ما", url: "/about-us" },
        { id: 9002, title: "تماس با ما", url: "/contact-us" },
        { id: 9003, title: "قوانین و مقررات", url: "/terms" },
        { id: 9004, title: "حریم خصوصی", url: "/privacy" },
      ],
    },
  ];

  // اگر همه گروه‌ها خالی هستند، چیزی نمایش نده
  const hasAnyItems = groups.some((g) => g.items.length > 0);
  if (!hasAnyItems) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
      {groups.map((section, idx) => (
        <div key={idx}>
          <h3 className="sfp3-head text-base mb-3">{section.title}</h3>
          <ul className="space-y-2.5">
            {section.items.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.url}
                  className="text-sm text-text hover:text-primary transition-colors inline-flex items-center gap-1.5 group"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}