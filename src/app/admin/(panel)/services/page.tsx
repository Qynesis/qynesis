import { ServiceList } from "@/components/admin/service-list";
import { requireAdmin } from "@/lib/cms/auth";
import { listItems, readPageTexts } from "@/lib/cms/store";

export default async function ServicesAdminPage() {
  await requireAdmin();
  const [items, texts] = await Promise.all([listItems("services"), readPageTexts()]);
  return <ServiceList items={items} heading={texts.services} />;
}
