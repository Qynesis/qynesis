import { StoryManager } from "@/components/admin/story-manager";
import { requireAdmin } from "@/lib/cms/auth";
import { listItems } from "@/lib/cms/store";

export default async function StoriesPage() {
  await requireAdmin();
  return <StoryManager items={await listItems("stories")} />;
}
