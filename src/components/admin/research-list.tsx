"use client";

import Link from "next/link";

import type { PageText, ResearchCard } from "@/lib/cms/types";

import { PageTextForm } from "./page-text-form";
import {
  EmptyState,
  PageHeader,
  PencilIcon,
  Toggle,
  TrashIcon,
  buttonIcon,
  buttonPrimary,
  card,
  useRowActions,
} from "./ui";

export function ResearchList({
  items,
  heading,
}: {
  items: { card: ResearchCard; published: boolean }[];
  heading: PageText;
}) {
  const rows = useRowActions("research");

  return (
    <>
      <PageHeader
        title="Research"
        description="Articles on the Research page, newest first. Their topics become the map at the top of that page."
        action={
          <Link href="/admin/research/new" className={buttonPrimary}>
            Write an article
          </Link>
        }
      />
      <PageTextForm page="research" value={heading} />

      {items.length === 0 ? (
        <EmptyState title="No articles yet">Write your first one. It stays hidden until you switch it live.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {items.map(({ card: item, published }) => (
            <li key={item.id} className={`${card} flex items-center gap-4 p-4 sm:p-5`}>
              <div className={`min-w-0 flex-1 ${published ? "" : "opacity-60"}`}>
                <p className="font-semibold">{item.title}</p>
                <p className="mt-0.5 text-sm text-neutral-950/55">
                  {[item.kind, item.dateText, ...item.tags].filter(Boolean).join(" · ")}
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-neutral-950/60">
                {published ? "Live" : "Hidden"}
                <Toggle
                  checked={published}
                  disabled={rows.pending}
                  label={`Show ${item.title} on the website`}
                  onChange={(next) => rows.setFlag(item.id, "published", next)}
                />
              </label>
              <div className="flex flex-col gap-1.5 sm:flex-row">
                <Link href={`/admin/research/${item.id}`} aria-label={`Edit ${item.title}`} className={buttonIcon}>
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
