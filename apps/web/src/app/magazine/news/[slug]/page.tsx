import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Newspaper } from "lucide-react";
import { getPostBySlug } from "@/lib/api/wordpress";
import CmsStaticPage from "@/components/static/CmsStaticPage";

const strip = (h: string) => (h ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post: any = await getPostBySlug("travelnews", slug).catch(() => null);
  if (!post) return { title: "خبر یافت نشد", robots: { index: false } };
  const title = strip(post.title?.rendered ?? "");
  const description = strip(post.excerpt?.rendered ?? "").slice(0, 160);
  return { title: `${title} | اخبار گردشگری`, description, alternates: { canonical: `/magazine/news/${slug}` }, openGraph: { title, description, type: "article" } };
}

export default async function TravelNewsDetail({ params }: Props) {
  const { slug } = await params;
  const post: any = await getPostBySlug("travelnews", slug).catch(() => null);
  if (!post) notFound();
  const title = strip(post.title?.rendered ?? "");
  return (
    <CmsStaticPage icon={Newspaper} title={title}
      breadcrumb={[{ label: "مجله سفر", href: "/magazine" }, { label: "اخبار گردشگری", href: "/magazine/news" }, { label: title }]}
      html={post.content?.rendered ?? ""} />
  );
}
