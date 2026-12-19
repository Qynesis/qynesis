import type { Metadata } from "next";

import ResearchIndex from "@/components/research/ResearchIndex";
import { getPageText, getResearchIndex } from "@/lib/cms/content";

// Static page, re-rendered when content is saved in the admin panel
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const heading = await getPageText("research");
  return { title: `${heading.title} | Qynesis`, description: heading.intro };
}

export default async function ResearchPage() {
  const [heading, { cards, maps }] = await Promise.all([getPageText("research"), getResearchIndex()]);
  return <ResearchIndex heading={heading} cards={cards} maps={maps} />;
}
