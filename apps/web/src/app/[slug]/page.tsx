import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { getCmsPage } from "@/lib/api/pages";
import CmsStaticPage from "@/components/static/CmsStaticPage";
import { SITE } from "@/lib/constants/site";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cms = await getCmsPage(slug);
  if (!cms || !cms.content) return { robots: { index: false, follow: false } };
  const title = cms.metaTitle || cms.title;
  const description = cms.metaDescription || undefined;
  return {
    title, description,
    keywords: cms.metaKeywords || undefined,
    alternates: { canonical: `${SITE.url}/${slug}` },
    openGraph: { title, description, url: `${SITE.url}/${slug}`, type: "article" },
    robots: { index: true, follow: true },
  };
}

export default async function CmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cms = await getCmsPage(slug);
  if (!cms || !cms.content) notFound();
  return <CmsStaticPage icon={FileText} title={cms.title} breadcrumb={[{ label: cms.title }]} html={cms.content} />;
}
