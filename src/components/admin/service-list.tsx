"use client";

import Link from "next/link";

import type { CmsService, PageText } from "@/lib/cms/types";

import { PageTextForm } from "./page-text-form";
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

export function ServiceList({ items, heading }: { items: CmsService[]; heading: PageText }) {
  const rows = useRowActions("services");

  return (
    <>
      <PageHeader
        title="Services"
        description="Shown in this order on the home page, the Services page and the About page, and as choices in the contact form. Each one has its own page."
        action={
          <Link href="/admin/services/new" className={buttonPrimary}>
            Add service
          </Link>
        }
      />
      <PageTextForm page="services" value={heading} />

      {items.length === 0 ? (
        <EmptyState title="No services yet">Add your first service.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li key={item.id} className={`${card} flex items-center gap-4 p-4 sm:p-5 ${item.published ? "" : "opacity-60"}`}>
              <MoveButtons index={index} count={items.length} pending={rows.pending} onMove={(direction) => rows.move(item.id, direction)} />
              <Thumb src={item.image} className="hidden aspect-[16/10] w-32 sm:block" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{item.title}</p>
                <p className="truncate text-sm text-neutral-950/55">/services/{item.slug}</p>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-neutral-950/60">
                Live
                <Toggle
                  checked={item.published}
                  disabled={rows.pending}
                  label={`Show ${item.title} on the website`}
                  onChange={(next) => rows.setFlag(item.id, "published", next)}
                />
              </label>
              <div className="flex flex-col gap-1.5 sm:flex-row">
                <Link href={`/admin/services/${item.id}`} aria-label={`Edit ${item.title}`} className={buttonIcon}>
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
