import type { Metadata } from "next";
import { notFound } from "next/navigation";

import ArticleView from "@/components/research/ArticleView";
import { requireAdmin } from "@/lib/cms/auth";
import { relatedTo, toResearchCard } from "@/lib/cms/content";
import { listItems } from "@/lib/cms/store";

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

/** The last saved version of an article as visitors would see it, also while it is hidden. */
export default async function ResearchPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const posts = await listItems("research");
  const post = posts.find((entry) => entry.id === id);
  if (!post) notFound();

  return (
    <div className="min-h-dvh w-full">
      <p className="fixed bottom-4 left-4 z-50 rounded-full bg-amber-300 px-4 py-2 text-sm font-semibold text-black">
        Preview of the last save{post.published ? "" : ", hidden on the website"}
      </p>
      <ArticleView
        post={post}
        card={toResearchCard(post)}
        related={relatedTo(
          post,
          posts.filter((entry) => entry.published),
        )}
      />
    </div>
  );
}
