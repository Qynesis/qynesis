import { notFound } from "next/navigation";

import { ServiceEditor } from "@/components/admin/service-editor";
import { requireAdmin } from "@/lib/cms/auth";
import { findItem } from "@/lib/cms/store";

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const service = await findItem("services", id);
  if (!service) notFound();
  return <ServiceEditor key={service.id} service={service} />;
}
