import type { Metadata } from "next";

import { getPageText, getServices } from "@/lib/cms/content";

import ServicesList from "./_components/ServicesList";

// Static page, re-rendered when content is saved in the admin panel
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const heading = await getPageText("services");
  return { title: `${heading.title} | Qynesis`, description: heading.intro };
}

export default async function ServicesPage() {
  const [services, heading] = await Promise.all([getServices(), getPageText("services")]);
  return <ServicesList services={services} heading={heading} />;
}
