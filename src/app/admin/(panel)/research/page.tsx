import { ResearchList } from "@/components/admin/research-list";
import { requireAdmin } from "@/lib/cms/auth";
import { toResearchCard } from "@/lib/cms/content";
import { listItems, readPageTexts } from "@/lib/cms/store";

export default async function ResearchAdminPage() {
  await requireAdmin();
  const [posts, texts] = await Promise.all([listItems("research"), readPageTexts()]);
  const items = posts
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((post) => ({ card: toResearchCard(post), published: post.published }));
  return <ResearchList items={items} heading={texts.research} />;
}
