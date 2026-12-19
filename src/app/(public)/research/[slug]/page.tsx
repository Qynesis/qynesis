import type { Metadata } from "next";
import { notFound } from "next/navigation";

import ArticleView from "@/components/research/ArticleView";
import { getResearchPost, getResearchSlugs, toResearchCard } from "@/lib/cms/content";

interface Props {
  params: Promise<{ slug: string }>;
}

// Static pages, re-rendered when an article is saved in the admin panel. An
// article added later gets its page on the first visit.
export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getResearchSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getResearchPost(slug);
  if (!entry) return {};
  const { post } = entry;
  return {
    metadataBase: new URL("https://qynesis.com"),
    title: `${post.title} | Qynesis`,
    description: post.summary,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.summary,
      publishedTime: post.date,
      images: post.image ? [post.image] : undefined,
    },
  };
}

export default async function ResearchArticlePage({ params }: Props) {
  const { slug } = await params;
  const entry = await getResearchPost(slug);
  if (!entry) notFound();
  return <ArticleView post={entry.post} card={toResearchCard(entry.post)} related={entry.related} />;
}
