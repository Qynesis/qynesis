"use client";

import Link from "next/link";

import { HOME_PROJECT_LIMIT, type CmsProject } from "@/lib/cms/types";

import {
  EmptyState,
  MoveButtons,
  PageHeader,
  PencilIcon,
  Thumb,
  Toggle,
  TrashIcon,
  buttonIcon,
  buttonPrimary,
  card,
  useRowActions,
} from "./ui";

export function ProjectList({ items }: { items: CmsProject[] }) {
  const rows = useRowActions("projects");
  const onHome = items.filter((item) => item.published && item.showOnHome);

  return (
    <>
      <PageHeader
        title="Projects"
        description={`Every live project appears on the Work page, in this order. Up to ${HOME_PROJECT_LIMIT} projects marked “Home” also appear in Selected work on the home page.`}
        action={
          <Link href="/admin/projects/new" className={buttonPrimary}>
            Add project
          </Link>
        }
      />

      {onHome.length > HOME_PROJECT_LIMIT ? (
        <p className="mb-5 rounded-xl border border-amber-600/30 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {onHome.length} projects are marked for the home page; only the first {HOME_PROJECT_LIMIT} are shown there.
        </p>
      ) : null}

      {items.length === 0 ? (
        <EmptyState title="No projects yet">Add your first project.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li key={item.id} className={`${card} flex items-center gap-4 p-4 sm:p-5 ${item.published ? "" : "opacity-60"}`}>
              <MoveButtons index={index} count={items.length} pending={rows.pending} onMove={(direction) => rows.move(item.id, direction)} />
              <Thumb src={item.image} className="hidden aspect-[4/3] w-32 sm:block" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{item.title}</p>
                <p className="truncate text-sm text-neutral-950/55">
                  {[item.category, item.year].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-neutral-950/60">
                  Live
                  <Toggle
                    checked={item.published}
                    disabled={rows.pending}
                    label={`Show ${item.title} on the website`}
                    onChange={(next) => rows.setFlag(item.id, "published", next)}
                  />
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-neutral-950/60">
                  Home
                  <Toggle
                    checked={item.showOnHome}
                    disabled={rows.pending}
                    label={`Show ${item.title} in Selected work on the home page`}
                    onChange={(next) => rows.setFlag(item.id, "showOnHome", next)}
                  />
                </label>
              </div>
              <div className="flex flex-col gap-1.5 sm:flex-row">
                <Link href={`/admin/projects/${item.id}`} aria-label={`Edit ${item.title}`} className={buttonIcon}>
                  <PencilIcon />
                </Link>
                <button
                  type="button"
                  disabled={rows.pending}
                  onClick={() => rows.remove(item.id, item.title)}
                  aria-label={`Delete ${item.title}`}
                  className={`${buttonIcon} hover:border-red-600 hover:text-red-700`}
                >
                  <TrashIcon />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
