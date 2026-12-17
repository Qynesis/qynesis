import { AiModelManager } from "@/components/admin/ai-model-manager";
import { requireAdmin } from "@/lib/cms/auth";
import { listItems } from "@/lib/cms/store";

export default async function AiModelsPage() {
  await requireAdmin();
  return <AiModelManager items={await listItems("aiModels")} />;
}
