import { ProjectEditor } from "@/components/admin/project-editor";
import { requireAdmin } from "@/lib/cms/auth";

export default async function NewProjectPage() {
  await requireAdmin();
  return <ProjectEditor project={null} />;
}
