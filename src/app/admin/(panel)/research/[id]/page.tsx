import { notFound } from "next/navigation";

import { ResearchEditor } from "@/components/admin/research-editor";
import { requireAdmin } from "@/lib/cms/auth";
import { researchKinds } from "@/lib/cms/research-kinds";
import { listItems } from "@/lib/cms/store";

export default async function EditResearchPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const posts = await listItems("research");
  const post = posts.find((entry) => entry.id === id);
  if (!post) notFound();
  return <ResearchEditor key={post.id} post={post} today={post.date} kinds={researchKinds(posts)} />;
}
