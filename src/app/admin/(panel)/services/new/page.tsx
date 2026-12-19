import { ServiceEditor } from "@/components/admin/service-editor";
import { requireAdmin } from "@/lib/cms/auth";

export default async function NewServicePage() {
  await requireAdmin();
  return <ServiceEditor service={null} />;
}
