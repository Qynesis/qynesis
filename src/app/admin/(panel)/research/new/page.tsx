import { ResearchEditor } from "@/components/admin/research-editor";
import { requireAdmin } from "@/lib/cms/auth";
import { researchKinds } from "@/lib/cms/research-kinds";
import { listItems } from "@/lib/cms/store";

export default async function NewResearchPage() {
  await requireAdmin();
  const posts = await listItems("research");
  return <ResearchEditor post={null} today={new Date().toISOString().slice(0, 10)} kinds={researchKinds(posts)} />;
}
