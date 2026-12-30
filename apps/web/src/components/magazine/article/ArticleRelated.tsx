import SectionHeader from "@/components/home/SectionHeader";
import PostCard from "@/components/shared/cards/PostCard";
import { faNewsDate } from "@/lib/article";
export interface RelatedItem { id: number; slug: string; title: string; excerpt: string; image: string | null; category: string; date?: string | null; readTime?: string; href: string }
export default function ArticleRelated({ title, linkHref, linkLabel, items }: { title: string; linkHref: string; linkLabel: string; items: RelatedItem[] }) {
  if (!items.length) return null;
  return (
    <section>
      <SectionHeader title={title} href={linkHref} linkLabel={linkLabel} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 md:gap-5">
        {items.map((n) => (
          <PostCard key={n.id} slug={n.slug} href={n.href} title={n.title} excerpt={n.excerpt} image={n.image}
            category={n.category} date={n.date ? faNewsDate(n.date) : undefined} readTime={n.readTime} className="w-full" />
        ))}
      </div>
    </section>
  );
}
