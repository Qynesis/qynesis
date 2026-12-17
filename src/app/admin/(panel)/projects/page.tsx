import { ProjectList } from "@/components/admin/project-list";
import { requireAdmin } from "@/lib/cms/auth";
import { listItems } from "@/lib/cms/store";

export default async function ProjectsPage() {
  await requireAdmin();
  return <ProjectList items={await listItems("projects")} />;
}
