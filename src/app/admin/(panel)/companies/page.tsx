import { CompanyManager } from "@/components/admin/company-manager";
import { requireAdmin } from "@/lib/cms/auth";
import { listItems } from "@/lib/cms/store";

export default async function CompaniesPage() {
  await requireAdmin();
  return <CompanyManager items={await listItems("companies")} />;
}
