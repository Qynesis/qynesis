import Link from "next/link";

import { card } from "@/components/admin/styles";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin, usesBuiltInPassword } from "@/lib/cms/auth";
import { listItems, storageMode } from "@/lib/cms/store";
import { AI_MODEL_LIMIT, HOME_PROJECT_LIMIT } from "@/lib/cms/types";

export default async function AdminOverview() {
  await requireAdmin();
  const [projects, services, research, stories, aiModels, companies, builtInPassword] = await Promise.all([
    listItems("projects"),
    listItems("services"),
    listItems("research"),
    listItems("stories"),
    listItems("aiModels"),
    listItems("companies"),
    usesBuiltInPassword(),
  ]);
  const mode = storageMode();

  const tiles = [
    {
      href: "/admin/projects",
      title: "Projects",
      count: projects.filter((item) => item.published).length,
      note: `${Math.min(HOME_PROJECT_LIMIT, projects.filter((item) => item.published && item.showOnHome).length)} on the home page, all on Work`,
    },
    {
      href: "/admin/services",
      title: "Services",
      count: services.filter((item) => item.published).length,
      note: "Home page, Services page and contact form",
    },
    {
      href: "/admin/research",
      title: "Research",
      count: research.filter((item) => item.published).length,
      note: `Articles on the Research page, ${research.filter((item) => !item.published).length} hidden`,
    },
    {
      href: "/admin/stories",
      title: "Client stories",
      count: stories.filter((item) => item.published).length,
      note: "The reel after the services section",
    },
    {
      href: "/admin/ai-models",
      title: "AI models",
      count: Math.min(AI_MODEL_LIMIT, aiModels.filter((item) => item.published).length),
      note: "Cards at the end of the AI section",
    },
    {
      href: "/admin/companies",
      title: "Companies",
      count: companies.filter((item) => item.published).length,
      note: "Companies we've worked with",
    },
  ];

  return (
    <>
      <PageHeader title="Overview" description="Changes go live on the website as soon as you save." />

      {builtInPassword ? (
        <p className="mb-5 rounded-xl border border-amber-600/30 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          You are using the built-in password.{" "}
          <Link href="/admin/account" className="font-semibold underline underline-offset-2">
            Change it
          </Link>{" "}
          so only you know it.
        </p>
      ) : null}

      {mode === "files" ? (
        <p className="mb-5 rounded-xl border border-neutral-950/15 bg-white px-4 py-3 text-sm text-neutral-950/70">
          Saving to the <code className="font-semibold">data/</code> folder on this computer (no database connected). The
          live site on Vercel uses its own database, so changes made here stay local.
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {tiles.map((tile) => (
          <Link key={tile.href} href={tile.href} className={`${card} group block p-6 transition hover:border-neutral-950/30`}>
            <p className="text-sm font-semibold text-neutral-950/55">{tile.title}</p>
            <p className="mt-2 text-4xl font-semibold tracking-tight">{tile.count}</p>
            <p className="mt-1 text-sm text-neutral-950/55">{tile.note} · live</p>
            <p className="mt-4 text-sm font-semibold group-hover:underline">Manage &rarr;</p>
          </Link>
        ))}
      </div>
    </>
  );
}
