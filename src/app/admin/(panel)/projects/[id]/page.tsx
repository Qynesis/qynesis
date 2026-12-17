import { notFound } from "next/navigation";

import { ProjectEditor } from "@/components/admin/project-editor";
import { requireAdmin } from "@/lib/cms/auth";
import { findItem } from "@/lib/cms/store";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const project = await findItem("projects", id);
  if (!project) notFound();
  return <ProjectEditor key={project.id} project={project} />;
}
